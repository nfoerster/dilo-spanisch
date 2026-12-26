"""Short microphone turns for Dilo. No files, recordings or transcripts are logged."""
from array import array
import atexit
from io import BytesIO
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import threading
import wave

ROOT = Path(os.environ.get("LOCALAPPDATA", ".")) / "Dilo" / "whisper"
CLI = ROOT / "whisper-cli.exe"
GPU_CLI = ROOT.parent / "whisper-gpu-b5907" / "whisper-cli.exe"
_gpu_failed = False
MODEL = ROOT / "ggml-small-q5_1.bin"
RATE = 16000
MAX_BYTES = 15 * RATE * 2
# The hint is constant across the course. Never tell the recognizer which answer is expected.
CONTEXT = {
    "es": "Español de España. ¡Hola! Buenos días. Buenas tardes. ¿Qué tal? Bien, gracias. De nada. ¿Algo de beber? Agua sin gas. Agua con gas. Café con leche. Una cerveza. Hotel. Norman. Málaga. "
          "¿A qué hora? A las nueve y cuarto, a las seis y media, a las siete menos cuarto. El billete cuesta veinte euros."
          " Viajes. Berlín, playa, andén, ida y vuelta, vuelo, facturar, equipaje, maleta, cinta, ruedas, barco, ruta."
          " Café. Té, zumo, bocadillo, tostada, naranja, nueces, cruasanes, kilos, bolsa, talla, azul."
          " Reservar, comprar, pagar, efectivo, tarjeta, por separado, cuenta, total, euros."
          " Seis, ocho, once, quince, dieciocho. A las tres y cuarto.",
    "de": "Wie sage ich das auf Spanisch? Ich möchte im Hotel ein Zimmer mit Meerblick buchen. Reise, Café, Urlaub, Essen und Trinken."
}


# A fixed, short vocabulary helps short orders without suggesting any article
# or example answer for the current exercise. Identical for every conversation.
LIVE_VOCAB = "Café, cerveza, leche, por favor, agua sin gas, sin nueces."


class WarmRecognizer:
    """Keep weights in a private helper. Never store a user's audio or text on the object."""
    def __init__(self):
        self.lock = threading.RLock()
        self.process = None
        self.idle = None
        self.failed = False

    def enabled(self):
        return (os.name == "nt" and not self.failed and not _gpu_failed and GPU_CLI.is_file()
                and os.environ.get("DILO_WHISPER_CLI") != "1")

    def close(self, timer=None):
        with self.lock:
            if timer and self.idle is not timer:
                return
            if self.idle:
                self.idle.cancel()
                self.idle = None
            proc, self.process = self.process, None
            if proc:
                try:
                    proc.stdin.close()
                    proc.wait(timeout=1.5)
                except (OSError, subprocess.TimeoutExpired):
                    if proc.poll() is None:
                        proc.kill()
                        proc.wait(timeout=3)
                finally:
                    proc.stdout.close()

    def read(self, pcm, language, prompt):
        if not self.enabled():
            return None
        with self.lock:
            if self.idle:
                self.idle.cancel()
                self.idle = None
            try:
                if self.process is None or self.process.poll() is not None:
                    self.close()
                    exe = Path(sys.executable).with_name("python.exe")
                    script = Path(__file__).with_name("whisper_worker.py").resolve()
                    self.process = subprocess.Popen(
                        [str(exe), "-I", "-B", "-u", "-X", "utf8", str(script)],
                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                proc = self.process
                header = json.dumps([language, prompt], ensure_ascii=False).encode()
                timeout = threading.Timer(22, proc.kill)
                timeout.daemon = True
                timeout.start()
                try:
                    proc.stdin.write(struct.pack("<II", len(header), len(pcm)))
                    proc.stdin.write(header)
                    proc.stdin.write(pcm)
                    proc.stdin.flush()
                    text, detected = json.loads(proc.stdout.readline(8192))
                    if not isinstance(text, str) or not isinstance(detected, str):
                        raise ValueError("Invalid Whisper response")
                finally:
                    timeout.cancel()
                # The timer carries no reference to the current utterance.
                timer = self.idle = threading.Timer(120, self._release)
                timer.daemon = True
                timer.start()
                return clean(text), detected
            except (OSError, ValueError, TypeError, subprocess.SubprocessError):
                # An incompatible DLL or a busy GPU must not disable the CLI path.
                self.failed = True
                self.close()
                return None

    def _release(self):
        self.close(threading.current_thread())


resident = WarmRecognizer()
atexit.register(resident.close)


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



def run_whisper(pcm, language, prompt=""):
    """Whisper writes text to stdout with -otxt and stdin input. Never pass a reference answer."""
    global _gpu_failed
    result = resident.read(pcm, language, prompt)
    if result is not None:
        return result
    threads = max(1, min(8, (os.cpu_count() or 8) - 1))
    candidates = [CLI]
    if not _gpu_failed and GPU_CLI.is_file():
        candidates.insert(0, GPU_CLI)
    for exe in candidates:
        args = [str(exe), "-m", str(MODEL), "-l", language, "-nt", "-t", str(threads),
                "-nf", "-otxt", "-bo", "1", "-bs", "2", "-f", "-"]
        if prompt:
            args += ["--prompt", prompt]
        try:
            result = subprocess.run(args, cwd=exe.parent, input=wav_bytes(pcm), capture_output=True,
                                    timeout=30, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            if result.returncode:
                raise RuntimeError("Whisper nicht bereit")
        except (OSError, RuntimeError, subprocess.SubprocessError):
            if exe == CLI:
                raise
            _gpu_failed = True
            continue
        detected = re.search(rb"auto-detected language: (\w+) \(p = ([0-9.]+)\)", result.stderr)
        lang = detected[1].decode("ascii") if detected else language
        return clean(result.stdout.decode("utf-8", "replace")), lang


def control(text):
    # Short control words often have a non-German language tag. A pause must
    # never be mistaken for another Spanish order and restart the microphone.
    if re.fullmatch(r"[¡¿ ]*(?:pause|pausa|pauze|paus|tausa|tauze)[ .!?]*", text, re.I):
        return "Pause."
    if re.fullmatch(r"[¡¿ ]*(?:e?stopp?|stob)[ .!?]*", text, re.I):
        return "Stopp."
    return ""


def recognize(pcm, language="es", live=False):
    if language not in (*CONTEXT, "auto"):
        raise ValueError("language")
    if not has_signal(pcm):
        return "", language
    if not available():
        raise FileNotFoundError("Whisper fehlt")
    # Open conversation must preserve grammatical slips. A list of correct
    # phrases in the prompt made short learner replies turn into sample answers.
    text, lang = run_whisper(pcm, language, LIVE_VOCAB if (live or language == "auto") and language != "de" else CONTEXT.get(language, ""))
    if language == "auto" and (word := control(text)):
        return word, "de"
    if language == "auto" and lang not in ("es", "de"):
        if re.fullmatch(r"[¿¡ ]*(?:s[íi]|no|hola|gracias|vale)[ .!?]*", text, re.I):
            return text, "es"
        if re.fullmatch(r"(?:stopp?|pause|weiter|hilfe|noch ?mal|langsam(?:er)?)[ .!?]*", text, re.I):
            return text, "de"
        # Very short Spanish utterances can be tagged as English, Italian or Portuguese.
        text, lang = run_whisper(pcm, "es", LIVE_VOCAB)
        if word := control(text):
            return word, "de"
    # An isolated German "Pause" may come back as Spanish "causa". Keep a
    # legitimate Spanish answer unless a second, German decode confirms it.
    if language == "auto" and re.fullmatch(r"[¡¿ ]*(?:causa|cauza|fausa|bausa)[ .!?]*", text, re.I):
        alt, _ = run_whisper(pcm, "de")
        if word := control(alt):
            return word, "de"
    return text, lang


def transcribe(pcm, language="es"):
    return recognize(pcm, language)[0]
