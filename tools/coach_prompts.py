"""Build the fixed German cues used between local word playback and a hands-free retry."""
import base64
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT / "tutor"))
from spanish import Voice

PROMPTS = {
    "listen": "Hör auf die Aussprache. Sag nur dieses Wort.",
    "again": "Fast. Hör noch einmal genau hin.",
    "uncertain": "Ich bin mir noch nicht sicher. Versuch es noch einmal.",
    "ok": "Das klingt gut.",
    "later": "Wir üben das Wort später weiter.",
}

if __name__ == "__main__":
    voice = Voice()
    target = ROOT / "mobile" / "prompts"
    target.mkdir(exist_ok=True)
    for name,text in PROMPTS.items():
        data = base64.b64decode(voice.speak_de(text), validate=True)
        if not 2000 < len(data) < 40000:
            raise RuntimeError("Deutsche Stimme prüfen")
        (target / f"{name}.mp3").write_bytes(data)
        print(name,len(data))
