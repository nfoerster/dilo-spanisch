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

if __name__=="__main__":
    codex="--codex" in sys.argv
    choice="gross" if "--gross" in sys.argv else "schnell"
    tutor=Bridge(lambda a,b:print(a, b if a=="Fehler" else "",flush=True),demo=True,choice=choice)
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
