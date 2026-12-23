"""Short microphone turns for Dilo. No files, recordings or transcripts are logged."""
from array import array
from io import BytesIO
import os
from pathlib import Path
import re
import subprocess
import sys
import wave

ROOT = Path(os.environ.get("LOCALAPPDATA", ".")) / "Dilo" / "whisper"
CLI = ROOT / "whisper-cli.exe"
MODEL = ROOT / "ggml-small-q5_1.bin"
RATE = 16000
MAX_BYTES = 15 * RATE * 2
# The hint is constant across the course. Never tell the recognizer which answer is expected.
CONTEXT = {
    "es": "Español de España. ¡Hola! Buenos días. Buenas tardes. ¿Qué tal? Bien, gracias. De nada. ¿Algo de beber? Agua sin gas. Agua con gas. Café con leche. Una cerveza. Hotel. Norman. Málaga. "
          "¿A qué hora? A las nueve y cuarto, a las seis y media, a las siete menos cuarto. El billete cuesta veinte euros.",
    "de": "Wie sage ich das auf Spanisch? Ich möchte im Hotel ein Zimmer mit Meerblick buchen. Reise, Café, Urlaub, Essen und Trinken."
}


def available():
    return CLI.is_file() and MODEL.is_file() and MODEL.stat().st_size == 190085487


def has_signal(pcm):
    if not (3200 <= len(pcm) <= MAX_BYTES) or len(pcm) % 2:
        return False
    samples = array("h", pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    # Ignore constant input, nearly empty packets and isolated clicks.
    active = 0
    for start in range(0, len(samples), 320):
        frame = samples[start:start + 320]
        if max(frame) - min(frame) > 160:
            active += 1
            if active >= 4:
                return True
    return False


def wav_bytes(pcm):
    dest = BytesIO()
    with wave.open(dest, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        # Pad clipped beginnings and short words. Keep the actual utterance intact.
        w.writeframes(bytes(4800) + pcm + bytes(14080))
    return dest.getvalue()


def clean(text):
    text = re.sub(r"\[[^]]{0,80}\]|\([^)]{0,80}\)|<\|[^|]*\|>", "", text)
    text = " ".join(text.split())
    if not any(ch.isalnum() for ch in text) or len(text) > 290:
        return ""
    if re.search(r"subt[ií]tulos|amara\.org|gracias por ver|suscr[ií]bete|untertitel|vielen dank fürs zuschauen|(\b.{2,40}\b)(?:[.,!?\s]*\1){3,}", text, re.I):
        return ""
    return text


def transcribe(pcm, language="es"):
    if language not in CONTEXT:
        raise ValueError("language")
    if not has_signal(pcm):
        return ""
    if not available():
        raise FileNotFoundError("Whisper fehlt")
    threads = max(1, min(12, (os.cpu_count() or 8) - 1))
    args = [str(CLI), "-m", str(MODEL), "-l", language, "-np", "-nt", "-t", str(threads),
            "-nf", "--prompt", CONTEXT[language], "-otxt", "-bo", "1", "-bs", "2",
            "-ac", "0", "-f", "-"]
    result = subprocess.run(args, cwd=ROOT, input=wav_bytes(pcm), capture_output=True,
                            timeout=30, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    if result.returncode:
        raise RuntimeError("Whisper nicht bereit")
    return clean(result.stdout.decode("utf-8", "replace"))
