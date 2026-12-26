"""Verify the private production relay without sending a conversation or writing learner data."""
import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tutor"))
import access
from bridge import Bridge, NoRedirect

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--production",action="store_true",required=True,
    help="Opt into a brief poll/stop on the real private site. Close the Windows tutor first.")
parser.add_argument("--assets-only",action="store_true",help="Check access and files without touching an active PC connection.")
parser.add_argument("--verify-course",action="store_true",help="Compare the complete published PWA and media with the local web build.")
args=parser.parse_args()
t=Bridge(lambda *args:None)
t.auth=access.read_from()
t.caps=["whisper","phones","codex","coach","adaptive"]
expected_assets={
    "/lernen/":b'microphone.js',
    "/lernen/microphone.js":b'Mikrofon testen',
    "/lernen/live.js":b'Das Mikro startet automatisch.',
    "/lernen/mobile.css":b'.live-pick>[data-act=live-start]{position:static}',
    "/lernen/coach.js":b'word-interlude',
    "/lernen/skills.js":b'function difficulty',
    "/lernen/missions.js":b"topic('barco'",
    "/lernen/journeys.js":b'Am Flughafen',
    "/lernen/pack.js":b'async function reuse',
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
    req=urllib.request.Request(t.auth["origin"]+path,headers=headers)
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
if args.verify_course:
    from concurrent.futures import ThreadPoolExecutor
    import time
    root = Path(__file__).resolve().parents[1] / "site" / "public"
    config = json.loads((root / "sw.js").read_text(encoding="utf-8").splitlines()[0].removeprefix("const config=").removesuffix(";"))
    def exact(path):
        if path != "/sw.js" and not path.startswith("/lernen/"):
            raise ValueError("Unexpected course path")
        filename = (root / path.lstrip("/") / "index.html" if path.endswith("/") else root / path.lstrip("/")).resolve()
        if not filename.is_relative_to(root) or not filename.is_file():
            raise ValueError("Local asset missing")
        expected = filename.read_bytes()
        request = urllib.request.Request(t.auth["origin"]+path,headers={"OAI-Sites-Authorization":"Bearer "+t.auth["site"]})
        client = urllib.request.build_opener(NoRedirect())
        for attempt in range(3):
            try:
                with client.open(request,timeout=35) as response:
                    actual = response.read(len(expected)+(8192 if path=="/lernen/" else 1))
                    if path=="/lernen/" and actual!=expected:
                        # The edge adds a dynamic Cloudflare challenge immediately
                        # before </body>. All bytes of our own HTML must still match.
                        pos = expected.rindex(b"</body>")
                        end = pos+len(actual)-len(expected)
                        extra = actual[pos:end].strip().lower()
                        if (extra.startswith(b"<script") and extra.endswith(b"</script>") and
                            extra.count(b"<script")==1 and extra.count(b"</script>")==1 and
                            b"__cf$cv$params" in extra and b"/cdn-cgi/challenge-platform/" in extra):
                            print("Hosting inserts a Cloudflare script before </body>.",len(extra),"extra bytes")
                            actual = actual[:pos]+actual[end:]
                        elif actual!=expected:
                            print('HTML boundary',pos,end,'prefix match',actual[:pos]==expected[:pos],
                                  'suffix match',actual[end:]==expected[pos:],
                                  'markers',[word in extra for word in (b"<script",b"</script>",b"__cf$cv$params",b"/cdn-cgi/challenge-platform/")])
                    if response.status != 200 or actual != expected:
                        raise ValueError("Production and local bytes differ at " + path)
                return len(expected)
            except (OSError,urllib.error.URLError):
                if attempt==2:
                    raise
                time.sleep(1+attempt)
    with ThreadPoolExecutor(max_workers=3) as pool:
        counts = list(pool.map(exact, ["/sw.js", *config["core"], *config["media"]]))
    print("PASS matching service worker,",len(config["core"]),"app files,",len(config["media"]),"packs,",sum(counts),"bytes",config["version"])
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
