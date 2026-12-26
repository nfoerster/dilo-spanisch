"""Outbound-only Dilo desktop relay. It never accepts inbound network connections."""
import base64
import concurrent.futures
import json
import os
import secrets
import subprocess
import threading
import time
import urllib.error
import urllib.request
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import access
import codex_chat
import transcribe
from hearing import reconcile
from intent import command
import phones
import re
from unsloth_engine import Engine
from spanish import Voice, answer
from coaching import coach

b64 = lambda data: base64.b64encode(data).decode("ascii")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kw):
        return None


class Bridge:
    def __init__(self, display, demo=False, choice=None):
        self.display=display
        self.stop=threading.Event()
        self.engine=Engine(choice)
        self.default_choice=self.engine.choice
        self.codex=codex_chat.CodexChat(None,self.stop)
        self.caps=[]
        self.voice=None
        self.analyzer=None
        self.demo=demo
        self.session=secrets.token_hex(16)
        self.n=0
        self.online=False
        self.pending=None
        self.last_active=time.monotonic()
        self.loop=urllib.request.build_opener(NoRedirect())
        self.keys=rsa.generate_private_key(public_exponent=65537,key_size=2048)
        self.pub=b64(self.keys.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo))
        self.ready=False

    def request(self, op, **args):
        if op=="poll":
            args["caps"]=self.caps
        data=json.dumps(dict(op=op,session=self.session,**args),separators=(",",":")).encode()
        headers={"Content-Type":"application/json","Accept":"application/json","X-Dilo-Relay":self.auth["relay"],
                 "User-Agent":"Dilo-Tutor/1.0"}
        if not self.demo:
            headers["OAI-Sites-Authorization"]="Bearer "+self.auth["site"]
        base=access.LOCAL if self.demo else access.site_origin(self.auth["origin"])
        req=urllib.request.Request(base+"/api/dilo",data=data,headers=headers)
        with self.loop.open(req,timeout=4 if op=="stop" else 10) as stream:
            if "json" not in stream.headers.get("Content-Type",""):
                raise PermissionError("Anmeldung fehlgeschlagen")
            return json.loads(stream.read(690000))

    def solve(self, job, envelope):
        packet=base64.b64decode(envelope,validate=True)
        if len(packet)<=284 or len(packet)>505000:
            raise ValueError("Größe")
        secret=self.keys.decrypt(packet[:256],padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
        box=AESGCM(secret)
        plain=box.decrypt(packet[256:268],packet[268:],(job+".ask").encode())
        self.check()
        if plain.startswith((b"DILO1",b"DILO2")):
            result=self.recognize(plain)
        else:
            if len(plain)>24000:
                raise ValueError("Größe")
            result=self.chat(json.loads(plain))
        self.check()
        iv=os.urandom(12)
        response=json.dumps(result,ensure_ascii=False,separators=(",",":")).encode()
        # At most 240 kB of base64 on the relay. Keep feedback and transcript even on long utterances.
        for key in ("exampleAudio","tipAudio","closingAudio","leadAudio","audio"):
            if len(response)<179900:break
            result.pop(key,None)
            response=json.dumps(result,ensure_ascii=False,separators=(",",":")).encode()
        if len(response)>=179900:raise ValueError("Antwort zu groß")
        return b64(iv+box.encrypt(iv,response,(job+".answer").encode()))

    def recognize(self, plain):
        # One short, authenticated 16 kHz, signed 16-bit mono utterance.
        size=int.from_bytes(plain[5:9],"little")
        live=plain.startswith(b"DILO2")
        if not 1<=size<=(21000 if live else 256):
            raise ValueError("Kopf")
        data=json.loads(plain[9:9+size])
        pcm=plain[9+size:]
        if data.get("mode")!=("live" if live else "transcribe") or not 0<len(pcm)<=transcribe.MAX_BYTES or len(pcm)%2:
            raise ValueError("Audio")
        language=data.get("language","es")
        unit=data.get("unit") is True and not live
        if live and (not isinstance(data.get("messages"),list) or not isinstance(data.get("coaching"),dict)
                     or not 1<=len(data["messages"])<=13 or not len(data["messages"])%2):
            raise ValueError("Gespräch")
        rehearse=data.get("rehearse") is True and not unit and not live
        if not unit:
            self.display("Whisper hört zu", "Die Aufnahme wird auf diesem PC in Text umgewandelt.")
            try:
                heard,language=transcribe.recognize(pcm,language,live=live or data.get("dialogue") is True)
            except (OSError,RuntimeError,TimeoutError,subprocess.SubprocessError):
                return {"error":"whisper_failed"}
            if not heard and not rehearse:
                return {"error":"no_speech"}
            self.check()
        detailed=(language=="es" or rehearse) and data.get("phones") is True and "phones" in self.caps
        report=None
        if detailed:
            if not transcribe.has_signal(pcm):
                return {"error":"no_speech"}
            self.display("Prüfe Aussprache", "Zwei Lautmodelle analysieren die Aufnahme auf diesem PC.")
            try:
                if self.analyzer is None:
                    self.analyzer=phones.Analyzer()
                report=self.analyzer.read(pcm,unit=unit or rehearse)
            except Exception:
                # A missing model must never break ordinary Whisper transcription.
                self.analyzer=None
                self.caps.remove("phones")
            self.check()
        if unit:
            # One-word retries need no language model. Avoid bias from the target and Whisper's context.
            return {"engine":"phones","sounds":report} if report else {"error":"phones_missing"}
        if live or data.get("dialogue") is True:
            heard=reconcile(heard,report)
        transcript={"text":heard,"language":language,"engine":"whisper",**({"sounds":report} if report else {})}
        if rehearse:
            # Individual word retries never enter conversation history or a text model.
            cmd=command(heard,language,True)
            if cmd in ("pause","end","skip","slow","repeat"):
                transcript["control"]=cmd
        if not live:
            return transcript
        if len(heard)>275 or "…" in heard:
            return {"input":transcript,"review":True}
        data["messages"].append(heard)
        data["heardLanguage"]=language
        # The model sees only the bounded dialogue fields, never PCM or phoneme features.
        try:
            row=self.chat(data)
        except (RuntimeError,ValueError,OSError,TimeoutError):
            return {"input":transcript,"review":True,"failure":"failed"}
        if row.get("error"):
            return {"input":transcript,"review":True,"failure":row["error"]}
        row["input"]=transcript
        return row

    def chat(self,data):
        respond=coach if isinstance(data.get("coaching"),dict) else answer
        if data.get("mode")=="pronounce":
            word=data.get("word")
            if not self.voice or not isinstance(word,str) or not re.fullmatch(r"[a-záéíóúüñ]{1,28}",word):
                return {"error":"word_missing"}
            self.display("Wort vorsprechen", "Dein PC liest ein spanisches Wort vor.")
            return {"es":word,"audio":self.voice.speak(word+".","basic")}
        if data.get("model")=="codex":
            if data.get("codexOK") is not True or not self.codex.path:
                return {"error":"codex_missing"}
            self.display("Codex antwortet", "Codex verarbeitet den Gesprächstext über dein ChatGPT-Konto.")
            try:
                result=respond(self.codex,self.voice,data)
                result["model"]="codex"
                return result
            except codex_chat.CodexError as exc:
                return {"error":str(exc)}
            except (OSError,ValueError,RuntimeError):
                return {"error":"codex_failed"}
        # The desktop preference lives separately and is never written by a phone.
        choice=data.get("model")
        requested=choice if choice in ("schnell","gross") else self.default_choice
        if self.engine.choice!=requested:
            self.display("Wechsle Modell", "Das aktuelle Gespräch verwendet eine andere KI.")
            transcribe.resident.close()
            self.engine.close()
            self.check()
            self.engine=Engine(requested)
        if not self.engine.alive():
            self.display("Lade Modell", "Gleich geht es weiter …")
            transcribe.resident.close()
            self.engine.start(self.check)
        self.check()
        self.display("Antwort entsteht", "Unsloth formuliert die Antwort auf deinem PC.")
        try:
            result=respond(self.engine,self.voice,data)
        except TimeoutError:
            return {"error":"local_timeout"}
        result["model"]=self.engine.choice
        return result

    def check(self):
        if self.stop.is_set():
            raise InterruptedError()

    def cancel(self):
        self.stop.set()

    def prepare(self):
        self.codex.path=codex_chat.executable()
        if transcribe.available():
            self.caps.append("whisper")
            if phones.available():
                self.caps.append("phones")
        if self.codex.path:
            self.caps.append("codex")
        self.display("Starte Unsloth", self.engine.label+" wird auf diesem PC geladen.")
        try:
            self.engine.start(self.check)
        except (RuntimeError,TimeoutError,FileNotFoundError):
            if not self.caps:
                raise
            self.engine.close()
        self.check()
        try:
            self.voice=Voice()
        except Exception:
            self.voice=None
        self.check()
        self.caps.extend(("coach","adaptive"))
        self.display("Verbinde mit Dilo", "Dein PC meldet sich bei deiner privaten App an.")

    def show_ready(self):
        if not self.engine.alive():
            self.display("Bereit", "Das Modell ruht. Es startet bei deiner nächsten Nachricht.")
        elif self.voice:
            self.display("Bereit", "Öffne Dilo auf dem Handy oder PC. Wähle im KI-Livechat dein Modell.")
        else:
            self.display("Bereit ohne PC-Stimme", "Die Stimme deines Browsers wird verwendet, falls verfügbar.")

    def loop_once(self, pool):
        if self.pending:
            job,future=self.pending
            if future.done():
                try:
                    value=future.result()
                except Exception:
                    value=None
                delivered=self.request("finish",job=job,envelope=value)
                if value and delivered.get("ok"):
                    self.n+=1
                self.pending=None
                self.last_active=time.monotonic()
                self.show_ready()
                return 0.18
            if time.monotonic()-self.last_ping>12:
                self.request("poll",pub=self.pub,phase="busy")
                self.last_ping=time.monotonic()
            return .08
        row=self.request("poll",pub=self.pub,phase="ready")
        self.last_ping=time.monotonic()
        if not self.online:
            self.online=True
            self.show_ready()
        if row.get("job"):
            self.pending=(row["job"],pool.submit(self.solve,row["job"],row["envelope"]))
            return .15
        idle=time.monotonic()-self.last_active
        if idle>=600:
            self.analyzer=None
        if idle>=600 and self.engine.alive():
            self.engine.close()
            self.show_ready()
        return .29 if idle<65 else 2.5

    def run(self):
        fatal=""
        pool=concurrent.futures.ThreadPoolExecutor(max_workers=1)
        try:
            if self.demo:
                self.auth=access.read_from(access.DEMO)
            else:
                self.auth=access.read_from()
            self.prepare()
            self.last_ping=0
            failures=0
            while not self.stop.is_set():
                try:
                    delay=self.loop_once(pool)
                    failures=0
                except (OSError,ValueError,urllib.error.URLError) as exc:
                    code=getattr(exc,"code",0)
                    if code==409:
                        fatal="Eine zweite Instanz ist aktiv. Schließe sie oder warte 45 Sekunden."
                        break
                    if code in [301,302,303,307,308,401,403] or isinstance(exc,PermissionError):
                        fatal="Dilo konnte diesen PC nicht anmelden. Prüfe den privaten Dilo-Zugang."
                        break
                    if code in [400,413] and self.pending:
                        self.pending=None
                    self.online=False
                    failures+=1
                    delay=min(30,2**min(5,failures))
                    self.display("Verbindung unterbrochen",f"Ich versuche es in {delay} Sekunden erneut.")
                self.stop.wait(delay)
        except InterruptedError:
            pass
        except FileNotFoundError:
            fatal="Der private Dilo-Zugang fehlt unter diesem Windows-Konto."
        except (RuntimeError,TimeoutError) as exc:
            fatal=str(exc)
        except Exception:
            fatal="Die Einrichtung konnte nicht geladen werden. Prüfe Unsloth und dein Windows-Profil."
        finally:
            self.stop.set()
            self.codex.close()
            if self.engine.alive() and self.pending:
                try:
                    self.engine.process.terminate()
                except OSError:
                    pass
            if getattr(self,"auth",None) and getattr(self,"last_ping",0):
                try:
                    self.request("stop")
                except Exception:
                    pass
            pool.shutdown(wait=False,cancel_futures=True)
            transcribe.resident.close()
            self.engine.close()
            self.display("Fehler" if fatal else "Beendet",fatal)

if __name__=="__main__":
    import sys
    def output(status,msg):
        print(status,msg,flush=True)
    b=Bridge(output,demo="--demo" in sys.argv)
    duration=next((float(arg.split("=")[1]) for arg in sys.argv if arg.startswith("--testdauer=")),0)
    if duration:
        timer=threading.Timer(duration,b.cancel)
        timer.daemon=True
        timer.start()
    try:
        b.run()
    except KeyboardInterrupt:
        b.cancel()
