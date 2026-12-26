"""Compare Dilo's per-turn and warm paths with identical, published synthetic examples."""
import os
import statistics
import time
from pathlib import Path
from unittest.mock import patch

from phonetics import ROOT, asset, decode
from course_reference import normalize
import transcribe
import whisper_worker as worker

phrases = ["¡Hola!", "Agua sin gas.", "Un café con leche, por favor.",
           "No encuentro mi maleta.", "A las cinco y cuarto.", "Buenos días.", "¡Hola!"]
voices = asset("voices.js")["a"]
recordings = [decode((ROOT / "app" / "voices" / (voices[phrase]+".mp3")).read_bytes()) for phrase in phrases]
assert worker.C.sizeof(worker.Context) == 48 and worker.C.sizeof(worker.Decode) == 304
session = transcribe.resident
assert session.enabled(), "This benchmark needs the installed Windows x64 b5907 CUDA package."


def measure(kind):
    times, results = [], []
    for pcm, phrase in zip(recordings, phrases):
        before = time.monotonic()
        text = transcribe.transcribe(pcm)
        times.append(round(time.monotonic()-before,3))
        results.append(normalize(text))
        assert results[-1] == normalize(phrase), (kind, phrase, text)
    print(kind, "s", times, "median", statistics.median(times),flush=True)
    return results, times


try:
    with patch.dict(os.environ, {"DILO_WHISPER_CLI":"1"}):
        reference, cli = measure("CLI")
    assert session.process is None
    observed, warm = measure("Warm")
    assert observed == reference
    assert session.process and session.process.poll() is None and not session.failed
    proc, stale = session.process, session.idle
    assert transcribe.recognize(bytes(16000),"auto") == ("","auto")
    assert normalize(transcribe.transcribe(recordings[0])) == "hola"
    session.close(stale)
    assert session.process is proc and proc.poll() is None
    assert session.idle.interval == 120
    session.close(session.idle)
    assert proc.poll() is not None and session.process is None
    print("PASS one private helper, intact replay, idle and stale timeout, median difference including first load",
          round(statistics.median(cli)-statistics.median(warm),3),"s")
    # Simulate the helper being unavailable. The regular, independently installed
    # Whisper executable must still process audio, without a network connection.
    original = transcribe.subprocess.Popen
    def dispatch(args,*a,**kw):
        if any(Path(x).name=="whisper_worker.py" for x in args):
            raise FileNotFoundError("test")
        return original(args,*a,**kw)
    with patch.object(transcribe.subprocess,"Popen",side_effect=dispatch):
        assert normalize(transcribe.transcribe(recordings[2])) == normalize(phrases[2])
    assert session.failed and session.process is None
    print("PASS CLI fallback after a missing helper")
finally:
    session.close()
