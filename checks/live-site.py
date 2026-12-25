"""Verify the private production relay without sending a conversation or writing learner data."""
import argparse
import sys
import urllib.error
import urllib.request
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tutor"))
import access
from bridge import Bridge

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--production",action="store_true",required=True,
    help="Opt into a brief poll/stop on the real private site. Close the Windows tutor first.")
parser.add_argument("--assets-only",action="store_true",help="Check access and files without touching an active PC connection.")
args=parser.parse_args()
t=Bridge(lambda *args:None)
t.auth=access.read_from()
t.caps=["whisper","phones","codex","coach"]
expected_assets={
    "/lernen/":b'microphone.js',
    "/lernen/microphone.js":b'Mikrofon testen',
    "/lernen/live.js":b'Das Mikro startet automatisch.',
    "/lernen/mobile.css":b'.live-pick>[data-act=live-start]{position:static}',
    "/lernen/coach.js":b'word-interlude',
    "/lernen/talk.js":b'DILO2',
    "/lernen/merge.js":b'updatedRounds',
    "/lernen/practice.js":b'grade-auto',
    "/lernen/pronunciation.js":b'Wort sprechen',
    "/lernen/sounds.js":b'function inspect',
    "/lernen/word-index.js":b'"leche":',
    "/lernen/preview.js":b'Mitsprechen',
}
cue_root=Path(__file__).resolve().parents[1]/"mobile"/"prompts"
for cue in ("listen","again","uncertain","ok","later"):
    expected_assets["/lernen/prompts/"+cue+".mp3"]=(cue_root/(cue+".mp3")).read_bytes()
def check(path,authorized):
    headers={"OAI-Sites-Authorization":"Bearer "+t.auth["site"]} if authorized else {}
    req=urllib.request.Request(access.SITE+path,headers=headers)
    try:
        with t.loop.open(req,timeout=22) as r:
            data=r.read(80000)
            print("service" if authorized else "visitor",path,r.status,r.headers.get("Content-Type"),len(data),
              'course' if b'id="dilo-credits"' in data else '',
              'worker' if b'dilo-shell-' in data else '')
            if authorized and path in expected_assets and expected_assets[path] not in data:
                raise SystemExit("Sprachupdate fehlt auf "+path)
            if authorized and path in ["/lernen/","/sw.js"]:
                print("cache inspection", {k:r.headers.get(k) for k in ["Vary","Content-Encoding","Cache-Control","Service-Worker-Allowed"]})
            if path=="/api/dilo" and authorized and r.status==200:
                raise SystemExit("Unexpected learner identity, check roles before use")
            return r.status
    except urllib.error.HTTPError as ex:
        print("service" if authorized else "visitor",path,ex.code,ex.headers.get("Content-Type"))
        return ex.code
for path in ["/","/lernen/","/api/dilo","/sw.js"]:
    if check(path,False) not in (301,302,303,307,308,401,403):
        raise SystemExit("Private page did not request sign-in")
for path in [*expected_assets,"/sw.js","/api/dilo","/lernen/app.webmanifest","/lernen/packs/es-0.bin","/lernen/offline/vosk.js","/lernen/offline/palabras.bin","/lernen/offline/despacio.bin"]:
    if check(path,True)!=(401 if path=="/api/dilo" else 200):
        raise SystemExit("Unexpected site response")
if args.assets_only:
    print("PASS private files and access, no PC relay changes")
    sys.exit(0)
try:
    result=t.request("poll",phase="start",pub=t.pub)
    print("PC poll",result.get("ok",False))
    if not result.get("ok") or not t.request("stop").get("ok"):
        raise SystemExit("Tutor check failed")
    print("PC stop",True)
except urllib.error.HTTPError as exc:
    print("PC dispatch HTTP",exc.code,exc.headers.get("Content-Type"))
    raise SystemExit(1)
