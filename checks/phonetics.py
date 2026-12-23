"""Replay synthetic speech against both installed models, without a server or a learner profile."""
import io
import json
from pathlib import Path
import subprocess
import sys
import time
import av

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tutor"))
import phones


def decode(mp3):
    with av.open(io.BytesIO(mp3)) as src:
        res=av.AudioResampler(format="s16",layout="mono",rate=16000)
        return b"".join(bytes(r.planes[0])[:r.samples*2] for f in list(src.decode(audio=0))+[None] for r in res.resample(f))


def asset(name):
    return json.loads((ROOT/"app"/name).read_text("utf-8").split("=",1)[1].split(";",1)[0])


def samples(complete):
    sentence="Un café con leche, por favor."
    for name,phrase,target,letters,heard in [
        ("cafe-lese",sentence,"leche","ch","s"),
        ("lese","leche","leche","ch","s"),
        ("espana","Soy de España.","españa","ñ","n"),
        ("una-misa","Una mesa para dos.","mesa","e","i"),
        ("un-bilete","Quiero un billete.","billete","ll","l"),
        ("reselva","Tengo una reserva.","reserva","r","l"),
        ("tarketa","Quiero pagar con tarjeta.","tarjeta","j","k"),
        ("el-jotel","¿Dónde está el hotel?","hotel","h","h"),
        ("jora","hora","hora","h","h"),
        ("manana","mañana","mañana","ñ","n"),
    ]:
        yield (phrase,(ROOT/"checks"/"fixtures"/(name+".mp3")).read_bytes()," " not in phrase,[target,letters,heard])
    if "--words-only" not in sys.argv and "--slow-only" not in sys.argv:
        for text,stem in asset("voices.js")["a"].items():
            if complete or text in [sentence,"¡Hola!","Buenos días.","Soy de España.","Tengo una reserva."]:
                yield (text,(ROOT/"app"/"voices"/(stem+".mp3")).read_bytes(),False,False)
    if "--phrases-only" in sys.argv:
        return
    for bank,index in [("palabras","word-index"), ("despacio","slow-index")]:
        if bank=="palabras" and "--slow-only" in sys.argv:
            continue
        data=(ROOT/"app"/"offline"/(bank+".bin")).read_bytes()
        for word,(at,n,*_) in asset(index+".js").items():
            if complete or "--slow-only" in sys.argv or word in ["leche","hola","gracias","agua","mesa"]:
                yield (word,data[at:at+n],True,False)


if __name__=="__main__":
    start=time.monotonic()
    analyzer=phones.Analyzer()
    reports=[]
    for i,(text,source,unit,altered) in enumerate(samples("--corpus" in sys.argv)):
        pcm=decode(source)
        report=analyzer.read(pcm,unit=unit)
        reports.append(dict(phrase=text,unit=unit,sounds=report,altered=altered))
        if i and i%100==0:
            print("Checked",i,round(time.monotonic()-start,1),"s",flush=True)
    subprocess.run(["node","checks/phonetics.cjs"],cwd=ROOT,input=json.dumps(reports).encode(),check=True)
