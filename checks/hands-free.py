"""Exercise the local test relay with synthetic speech. --codex sends the made-up dialogue to Codex."""
from pathlib import Path
import subprocess
import sys
import threading
import time

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"tutor"))
from bridge import Bridge

if __name__=="__main__":
    codex="--codex" in sys.argv
    tutor=Bridge(lambda a,b:print(a, b if a=="Fehler" else "",flush=True),demo=True,choice="schnell")
    thread=threading.Thread(target=tutor.run)
    thread.start()
    try:
        until=time.monotonic()+120
        while not tutor.online:
            if not thread.is_alive() or time.monotonic()>until:
                raise RuntimeError("Tutor ist nicht verbunden")
            time.sleep(.2)
        assert "whisper" in tutor.caps
        if codex:
            assert "codex" in tutor.caps
        test="checks/pronunciation.cjs" if "--words" in sys.argv else "checks/hands-free.cjs"
        if "--words" in sys.argv:
            assert "phones" in tutor.caps
        proc=subprocess.run(["node",test,"codex" if codex else "schnell"],
                       cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=320,creationflags=subprocess.CREATE_NO_WINDOW)
        print(proc.stdout.decode("utf-8","replace"), flush=True)
        proc.check_returncode()
        assert tutor.engine.choice=="schnell"
    finally:
        tutor.cancel()
        thread.join(35)
        assert not thread.is_alive()
