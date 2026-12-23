"""Dilo's local, inference-only adapter for Unsloth Studio for Windows."""
from __future__ import annotations

import collections
import contextlib
import json
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import subprocess
import threading
import time
import urllib.error
import urllib.request

HOME = Path.home() / ".unsloth"
STUDIO = HOME / "studio"
MODEL = "Qwen4-35B-A3B-UD-Q3_K_XL-00001-of-00002.gguf"
LABEL = "Qwen4-35B-A3B"
FAST_MODEL = Path(os.environ["LOCALAPPDATA"]) / "Dilo" / "modelle" / "Qwen3.5-9B-UD-Q5_K_XL.gguf"
CHOICES = {"schnell":"Qwen3.5-9B", "gross": LABEL}
PREFERENCE = FAST_MODEL.parents[1] / "modell.txt"
NO_PROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def fast_ready():
    return FAST_MODEL.is_file() and FAST_MODEL.stat().st_size == 6743680224


def preferred():
    try:
        choice=PREFERENCE.read_text(encoding="ascii").strip()
        if choice in CHOICES and (choice=="gross" or fast_ready()):
            return choice
    except (OSError,ValueError):
        pass
    return "schnell" if fast_ready() else "gross"


def locate(choice="gross"):
    """Only inspect the model folders registered by the owner in Studio."""
    if choice=="schnell":
        if not fast_ready():
            raise RuntimeError("Das schnelle Modell fehlt. Wähle im Fenster Qwen4 35B.")
        return FAST_MODEL
    dirs = [HOME / "models" / "Qwen4-35B-A3B-GGUF"]
    if path := os.environ.get("DILO_MODELLORDNER"):
        dirs.insert(0, Path(path))
    try:
        db = (STUDIO / "studio.db").as_uri() + "?mode=ro&immutable=1"
        with contextlib.closing(sqlite3.connect(db, uri=True)) as conn:
            dirs += [Path(row[0]) for row in conn.execute("select path from scan_folders")]
    except sqlite3.Error:
        pass
    for folder in dirs:
        first = folder / MODEL
        second = folder / MODEL.replace("-00001-", "-00002-")
        if first.is_file() and second.is_file():
            return first
    raise RuntimeError("Das Qwen4-Modell fehlt. Wähle in Unsloth Studio den Ordner mit beiden GGUF-Dateien oder setze DILO_MODELLORDNER.")


def loopback_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


class Engine:
    """Use Studio's own CUDA llama.cpp build with the installed Unsloth GGUF.
    No general agent, remote model endpoint, Studio account key or listening LAN port.
    """
    def __init__(self, choice=None):
        self.choice=choice or preferred()
        self.label=CHOICES[self.choice]
        self.process = None
        self.last = collections.deque(maxlen=32)
        self.port = None
        self.secret = None
        self.lock = threading.RLock()
        self.job = None

    def _request(self, path, body=None, timeout=1.5):
        data = json.dumps(body, ensure_ascii=False).encode() if body is not None else None
        request = urllib.request.Request(
            f"http://127.0.0.1:{self.port}/{path}",
            data=data,
            headers={"Authorization": "Bearer " + self.secret, "Content-Type": "application/json"},
        )
        with NO_PROXY.open(request, timeout=timeout) as stream:
            return json.loads(stream.read(131072))

    def alive(self):
        return self.process is not None and self.process.poll() is None

    def start(self, progress=None):
        with self.lock:
            if self.alive():
                return
            model = locate(self.choice)
            self.last.clear()
            engine = HOME / "llama.cpp" / "build" / "bin" / "Release" / "llama-server.exe"
            if not engine.is_file():
                raise RuntimeError("Die lokale CUDA-Laufzeit von Unsloth Studio fehlt.")
            self.port = loopback_port()
            self.secret = secrets.token_hex(32)
            env = {k: v for k, v in os.environ.items() if not k.startswith(("LLAMA_", "DILO_", "HF_", "OPENAI_"))}
            env["LLAMA_API_KEY"] = self.secret
            # Studio installs the CUDA runtime alongside its managed Python.
            # The bundled llama-server needs this search path in its own child process.
            libraries = STUDIO / "unsloth_studio" / "Lib" / "site-packages"
            candidates = [libraries / "nvidia" / "cu13" / "bin" / "x86_64", libraries / "torch" / "lib"]
            env["PATH"] = os.pathsep.join([str(p) for p in candidates if p.is_dir()] + [env.get("PATH","")])
            args = [str(engine), "-m", str(model), "-a", self.label, "--host", "127.0.0.1", "--port", str(self.port),
                    "--no-webui", "--no-agent", "--no-slots", "--no-mmproj", "--no-warmup", "--reasoning", "off",
                    "-c", "4096", "-np", "1", "--fit", "on", "--fit-target", "2048", "-b", "384", "-ub", "128",
                    "-t", "6", "--jinja", "--log-verbosity", "3"]
            if self.choice=="schnell":
                args+=["-fa","on"]
            proc = self.process = subprocess.Popen(
                args, env=env, cwd=engine.parent, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            # If the user closes Dilo or signs out, release this private GPU process too.
            if os.name == "nt":
                try:
                    import win32job
                    job = win32job.CreateJobObject(None, "")
                    info = win32job.QueryInformationJobObject(job, win32job.JobObjectExtendedLimitInformation)
                    info["BasicLimitInformation"]["LimitFlags"] |= win32job.JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
                    win32job.SetInformationJobObject(job, win32job.JobObjectExtendedLimitInformation, info)
                    win32job.AssignProcessToJobObject(job, int(proc._handle))
                    self.job = job
                except Exception:
                    self.job = None
            def collect():
                for raw in proc.stdout:
                    line = raw.decode("utf-8", "replace").strip()
                    if "key" not in line.lower() and self.secret and self.secret not in line:
                        self.last.append(line[:380])
            threading.Thread(target=collect, daemon=True).start()
            start = time.monotonic()
            while time.monotonic() - start < 175:
                if progress:
                    progress()
                if not self.alive():
                    raise RuntimeError("Unsloth konnte das Modell nicht laden. Prüfe Modell und freien Arbeitsspeicher.")
                try:
                    models = self._request("v1/models").get("data", [])
                    if models and models[0].get("id") == self.label:
                        return
                except (OSError, ValueError):
                    pass
                time.sleep(.6)
            self.close()
            raise TimeoutError("Der Modellstart hat zu lange gedauert.")

    def respond(self, messages, schema=None, timeout=65, temperature=.48):
        with self.lock:
            if not self.alive():
                raise RuntimeError("Unsloth ist noch nicht bereit.")
            payload = dict(model=self.label, messages=messages, max_tokens=260, stream=False, temperature=temperature,
                           top_p=.9, repeat_penalty=1.04, chat_template_kwargs={"enable_thinking": False})
            if schema:
                payload["response_format"] = {"type": "json_schema", "json_schema": {
                    "name": "dilo", "strict": True, "schema": schema}}
            data = self._request("v1/chat/completions", payload, timeout)
            result = data["choices"][0]["message"]["content"].strip()
            return json.loads(result) if schema else result

    def close(self):
        with self.lock:
            if self.alive():
                self.process.terminate()
                try:
                    self.process.wait(timeout=6)
                except subprocess.TimeoutExpired:
                    self.process.kill()
                    self.process.wait(timeout=3)
            self.process = None
            self.secret = None
            self.job = None


if __name__ == "__main__":
    with contextlib.closing(Engine()) as engine:
        then = time.monotonic()
        try:
            engine.start()
            print("Unsloth bereit", round(time.monotonic()-then, 1), flush=True)
            print("\n".join(line for line in engine.last if "buffer" in line or "offload" in line))
            for question in ["Quiero un cafe con leche sin lactosa. ¿Tienes?", "Y una tostada sin tomate. ¿Cuánto es todo?"]:
                started = time.monotonic()
                ans = engine.respond([{"role": "system", "content":"Eres camarero en un café en Málaga. Contesta en una frase corta de nivel A1."},
                                      {"role": "user", "content":question}])
                print(ans, round(time.monotonic()-started, 1), flush=True)
        except Exception:
            print("\n".join(engine.last))
            raise
