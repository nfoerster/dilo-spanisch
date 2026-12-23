"""Outbound-only Dilo desktop relay. It never accepts inbound network connections."""
import base64
import concurrent.futures
import json
import os
import secrets
import threading
import time
import urllib.error
import urllib.request
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import access
from unsloth_engine import Engine
from spanish import Voice, answer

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
        self.voice=None
        self.demo=demo
        self.session=secrets.token_hex(16)
        self.n=0
        self.online=False
        self.pending=None
        self.last_active=time.monotonic()
        self.loop=urllib.request.build_opener(NoRedirect())
        self.keys=rsa.generate_private_key(public_exponent=65537,key_size=2048)
        self.pub=b64(self.keys.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo))
        self.base="http://127.0.0.1:49193" if demo else access.SITE
        self.ready=False

    def request(self, op, **args):
        data=json.dumps(dict(op=op,session=self.session,**args),separators=(",",":")).encode()
        headers={"Content-Type":"application/json","Accept":"application/json","X-Dilo-Relay":self.auth["relay"],
                 "User-Agent":"Dilo-Tutor/1.0"}
        if not self.demo:
            headers["OAI-Sites-Authorization"]="Bearer "+self.auth["site"]
        req=urllib.request.Request(self.base+"/api/dilo",data=data,headers=headers)
        with self.loop.open(req,timeout=4 if op=="stop" else 10) as stream:
            if "json" not in stream.headers.get("Content-Type",""):
                raise PermissionError("Anmeldung fehlgeschlagen")
            return json.loads(stream.read(64000))

    def solve(self, job, envelope):
        packet=base64.b64decode(envelope,validate=True)
        if len(packet)<=284 or len(packet)>24576:
            raise ValueError("Größe")
        secret=self.keys.decrypt(packet[:256],padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
        box=AESGCM(secret)
        plain=box.decrypt(packet[256:268],packet[268:],(job+".ask").encode())
        data=json.loads(plain)
        if self.stop.is_set():
            return None
        # A session can request only these two previously installed local models.
        # The desktop preference lives separately and is never written by a phone.
        choice=data.get("model")
        requested=choice if choice in ("schnell","gross") else self.default_choice
        if self.engine.choice!=requested:
            self.display("Wechsle Modell", "Das aktuelle Gespräch verwendet eine andere KI.")
            self.engine.close()
            self.check()
            self.engine=Engine(requested)
        if not self.engine.alive():
            self.display("Lade Modell", "Gleich geht es weiter …")
            self.engine.start(self.check)
        self.check()
        self.display("Antwort entsteht", "Unsloth formuliert die Antwort auf deinem PC.")
        result=answer(self.engine,self.voice,data)
        result["model"]=self.engine.choice
        iv=os.urandom(12)
        response=json.dumps(result,ensure_ascii=False,separators=(",",":")).encode()
        return b64(iv+box.encrypt(iv,response,(job+".answer").encode()))

    def check(self):
        if self.stop.is_set():
            raise InterruptedError()

    def cancel(self):
        self.stop.set()

    def prepare(self):
        self.display("Starte Unsloth", self.engine.label+" wird auf diesem PC geladen.")
        self.engine.start(self.check)
        self.check()
        try:
            self.voice=Voice()
        except Exception:
            self.voice=None
        self.check()
        self.display("Verbinde mit Dilo", "Dein PC meldet sich bei deiner privaten App an.")

    def show_ready(self):
        if not self.engine.alive():
            self.display("Bereit", "Das Modell ruht. Es startet bei deiner nächsten Nachricht.")
        elif self.voice:
            self.display("Bereit", "Öffne Dilo auf dem Handy und tippe auf „KI-Livechat“.")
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
                return 0.3
            if time.monotonic()-self.last_ping>12:
                self.request("poll",pub=self.pub,phase="busy")
                self.last_ping=time.monotonic()
            return .25
        row=self.request("poll",pub=self.pub,phase="ready")
        self.last_ping=time.monotonic()
        if not self.online:
            self.online=True
            self.show_ready()
        if row.get("job"):
            self.display("Antwort entsteht", "Unsloth formuliert die Antwort auf deinem PC.")
            self.pending=(row["job"],pool.submit(self.solve,row["job"],row["envelope"]))
            return .15
        idle=time.monotonic()-self.last_active
        if idle>=600 and self.engine.alive():
            self.engine.close()
            self.show_ready()
        return .72 if idle<85 else 4.5

    def run(self):
        fatal=""
        pool=concurrent.futures.ThreadPoolExecutor(max_workers=1)
        try:
            if self.demo:
                self.auth=access.read_from(access.Path(__file__).resolve().parents[1]/".qa"/"demo-geschuetzt.dat")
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
