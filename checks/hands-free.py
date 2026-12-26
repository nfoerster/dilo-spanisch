"""Exercise the local test relay with synthetic speech. --codex sends the made-up dialogue to Codex."""
from pathlib import Path
import json
import subprocess
import sys
import threading
import time

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"tutor"))
from bridge import Bridge
from unsloth_engine import Engine


def trace_demo():
    """Timings and exception classes only. Never log conversations, URLs or model data."""
    request, solve, launch = Engine._request, Bridge.solve, Engine.start

    def started(self, *args, **kwargs):
        then = time.monotonic()
        try:
            return launch(self, *args, **kwargs)
        finally:
            print("Model start", self.choice, round(time.monotonic()-then, 2), "s", flush=True)
            for line in list(self.last):
                if any(marker in line for marker in ["buffer size =", "offloaded ", "offloading "]):
                    print(line.split(":")[-1][:120],flush=True)

    def timed(self, path, *args, **kwargs):
        if path != "v1/chat/completions":
            return request(self, path, *args, **kwargs)
        start = time.monotonic()
        try:
            data = request(self, path, *args, **kwargs)
            print("Finish", data["choices"][0].get("finish_reason"), "tokens", data.get("usage",{}).get("completion_tokens"), flush=True)
            return data
        finally:
            print(self.choice, "request", round(time.monotonic()-start, 2), "s", flush=True)

    def debug(self, *args):
        try:
            return solve(self, *args)
        except Exception as exc:
            import traceback
            print("Test only", type(exc).__name__, [(f.name,f.lineno) for f in traceback.extract_tb(exc.__traceback__)[-7:]], flush=True)
            raise

    Engine._request, Bridge.solve, Engine.start = timed, debug, started

if __name__=="__main__":
    if "--timing" in sys.argv:
        trace_demo()
    codex="--codex" in sys.argv
    choice="gross" if "--gross" in sys.argv else "schnell"
    tutor=Bridge(lambda a,b:print(a, b if a=="Fehler" else "",flush=True),demo=True,choice=choice)
    thread=threading.Thread(target=tutor.run)
    thread.start()
    try:
        until=time.monotonic()+205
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
        fixtures=None
        if "--coach" in sys.argv:
            assert "coach" in tutor.caps and tutor.voice and tutor.voice.german
            test="checks/coach.cjs"
            samples={
                "mistake":tutor.voice.speak("Tengo una reserva en nombre de Ana.","normal"),
                "ask":tutor.voice.speak_de("Was heißt das?"),
                "help":tutor.voice.speak_de("Nochmal bitte."),
                "pause":tutor.voice.speak_de("Pause."),
                "alt":tutor.voice.speak("Para tres personas.","normal"),
            }
            fixtures=json.dumps(samples).encode()
        if "--phonetic-loop" in sys.argv:
            assert "coach" in tutor.caps and "phones" in tutor.caps
            test="checks/phonetic-loop.cjs"
        if "--mini" in sys.argv:
            assert "coach" in tutor.caps
            test="checks/mini.cjs"
        if "--profile" in sys.argv:
            assert "adaptive" in tutor.caps
            test="checks/live-profile.cjs"
        if "--oral" in sys.argv:
            assert "coach" in tutor.caps and tutor.voice and tutor.voice.german
            test="checks/oral-loop.cjs"
            samples=[tutor.voice.speak_de("Was heißt das?"),tutor.voice.speak("Tengo un reserva para dos noches.","normal"),
                     tutor.voice.speak("Una reserva.","normal"),tutor.voice.speak("Tengo una reserva para dos noches.","normal"),
                     tutor.voice.speak_de("Wie war ich?"),tutor.voice.speak_de("Pause.")]
            fixtures=json.dumps(samples).encode()
        proc=subprocess.run(["node",test,"codex" if codex else choice],input=fixtures,
                       cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=320,creationflags=subprocess.CREATE_NO_WINDOW)
        print(proc.stdout.decode("utf-8","replace"), flush=True)
        proc.check_returncode()
        assert tutor.engine.choice==choice
    finally:
        tutor.cancel()
        thread.join(35)
        assert not thread.is_alive()
