"""Use synthetic course voices and a throwaway key. No credentials, real microphone or server."""
import base64
import json
from pathlib import Path
import os
import subprocess
import sys
import time
import unicodedata
import re
import av
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"tutor"))
import bridge,transcribe,phones
assert transcribe.available()
voices=json.loads((root/"app"/"voices.js").read_text("utf-8").split("=",1)[1].split(";",1)[0])
assert transcribe.transcribe(bytes(96000))==""
assert transcribe.transcribe(b"\xff\x07"*16000)==""
assert transcribe.clean("[Música]")==""
assert transcribe.clean("Subtítulos por la comunidad de Amara.org")==""
pc=bridge.Bridge(lambda *_:None,demo=True)
assert pc.chat({"model":"codex"})=={"error":"codex_missing"}


def sample(word,role="a"):
    with av.open(str(root/"app"/"voices"/(voices[role][word]+".mp3"))) as src:
        res=av.AudioResampler(format="s16",layout="mono",rate=16000)
        return b"".join(bytes(r.planes[0])[:r.samples*2] for f in list(src.decode(audio=0))+[None] for r in res.resample(f))


def request(audio,**options):
    secret=os.urandom(32)
    iv=os.urandom(12)
    header=json.dumps({"mode":"transcribe","language":"es",**options}).encode("utf-8")
    body=b"DILO1"+len(header).to_bytes(4,"little")+header+audio
    job=os.urandom(16).hex()
    wrapped=pc.keys.public_key().encrypt(secret,padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
    box=AESGCM(secret)
    packet=wrapped+iv+box.encrypt(iv,body,(job+".ask").encode())
    reply=base64.b64decode(pc.solve(job,base64.b64encode(packet)))
    return json.loads(box.decrypt(reply[:12],reply[12:],(job+".answer").encode()))


def norm(s):
    return re.sub("[^a-z0-9 ]","",unicodedata.normalize("NFD",s.lower())).strip()


assert request(bytes(480000))=={"error":"no_speech"}
for audio in (b"",bytes(480002),bytes(4511)):
    try:
        request(audio)
        raise AssertionError("Invalid packet accepted")
    except ValueError:
        pass
pc.caps=["whisper"]
assert request(sample("¡Hola!"),phones=True,unit=True)=={"error":"phones_missing"}
assert request(sample("¡Hola!"),phones=True).get("engine")=="whisper"
if phones.available():
    pc.caps.append("phones")
    assert request(bytes(32000),phones=True,unit=True)=={"error":"no_speech"}
    assert request(sample("¡Hola!"),phones=True,unit=True,language="de")=={"error":"phones_missing"}
    report=request(sample("¡Hola!"),phones=True,unit=True)
    assert set(report)=={"engine","sounds"} and report["engine"]=="phones"
    assert report["sounds"]["es"] and report["sounds"]["ctc"]
    version=request(sample("Un café con leche, por favor."),phones=True)
    assert version["engine"]=="whisper" and "leche" in version["text"].lower()
    assert version["sounds"]["es"] and version["sounds"]["ctc"]
    pc.voice=bridge.Voice()
    for invalid in ["", "buenos días", "ayuda!", "x"*29, 0, None]:
        assert pc.chat({"mode":"pronounce","word":invalid})=={"error":"word_missing"}
    word=pc.chat({"mode":"pronounce","word":"jirafa"})
    assert word["es"]=="jirafa" and len(base64.b64decode(word["audio"]))>2000
    print("PASS optional phonemes, recognized text and single-word playback")
matched=0
cases=["¡Hola!","Agua sin gas.","Agua con gas.","Un café con leche, por favor.",
       "Buenos días.","¡Adiós!","Bien, gracias.","De nada.","Por favor.","Me llamo Norman.",
       "¿Cómo estás?","No entiendo.","Soy de Alemania.","Tengo una reserva.","¿Cuánto es?"]
for i,phrase in enumerate(cases):
    then=time.monotonic()
    value=request(sample(phrase)).get("text","")
    ok=norm(value)==norm(phrase)
    print("ok  " if ok else "miss",phrase,"->",value,round(time.monotonic()-then,2),flush=True)
    matched+=int(ok)
    if i<4:
        assert ok
for role in ["a","b"]:
    for phrase in ["A las cinco y cuarto.","A las ocho menos cuarto."]:
        value=request(sample(phrase,role)).get("text","")
        print(role,phrase,"->",value)
        assert norm(value)==norm(phrase)
print(f"Whisper {matched}/{len(cases)} synthetic samples and four spoken times")
assert matched>=len(cases)-3

if "--course" in sys.argv:
    # Recognition runs before looking up accepted alternatives. The target text
    # is only used to fetch the recording and evaluate the returned transcript.
    course=json.loads((root/"tutor"/"course.json").read_text(encoding="utf-8"))
    answers={}
    started=time.monotonic()
    for lesson in course["lessons"]:
        for phrase in lesson["cards"]:
            value=request(sample(phrase)).get("text","")
            answers[phrase]=value
        if len(answers)%48==0:
            print("Checked",len(answers),"in",round(time.monotonic()-started,1),"s",flush=True)
    test=r"""
    for(const part of ['course','basics','ordering','travel','market','scenes','journeys','variations','extras','engine'])
      require('./app/'+part+'.js');
    const data=JSON.parse(require('node:fs').readFileSync(0,'utf-8')),d=Dilo;
    let correct=0;
    for(const c of d.cards){
      const heard=data[c.es];
      if(!(c.es in data))throw Error('Missing course voice');
      if(d.compare(heard,[c.es]).exact)correct++;
      else console.log('Miss',c.id,c.es,'->',heard);
    }
    console.log('Whisper course',correct,'of',d.cards.length,'including numbers and permitted spellings');
    """
    subprocess.run(["node","-e",test],cwd=root,input=json.dumps(answers).encode(),check=True,
                   creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
