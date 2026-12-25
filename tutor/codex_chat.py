"""Opt-in Codex chat, text only. Each turn uses a clean, tool-free Codex App Server thread."""
from __future__ import annotations

import json
import os
from pathlib import Path
import queue
import shutil
import subprocess
import threading
import time

_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)


class CodexError(Exception):
    pass


def executable():
    path = shutil.which("codex.exe")
    if path and Path(path).is_file():
        return path
    if os.name == "nt":
        # Explorer's PATH often omits the Codex desktop package.
        ps = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
        try:
            result = subprocess.run([str(ps), "-NoLogo", "-NoProfile", "-NonInteractive", "-Command",
                "(Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1).InstallLocation"],
                capture_output=True, timeout=7, creationflags=_NO_WINDOW)
            base = Path(result.stdout.decode("utf-8", "ignore").strip())
            path = base / "app/resources/codex.exe"
            if base.is_absolute() and path.is_file():
                return str(path)
        except (OSError, ValueError, subprocess.SubprocessError):
            pass
    return None


class CodexChat:
    choice = "codex"
    label = "Codex · ChatGPT"

    def __init__(self, path, stopping):
        self.path = path
        self.stopping = stopping
        self.process = None

    def close(self):
        p = self.process
        if p is not None and p.poll() is None:
            p.terminate()
            try:
                p.wait(timeout=3)
            except subprocess.TimeoutExpired:
                p.kill()
                p.wait(timeout=3)
        self.process = None

    def respond(self, messages, schema, temperature=None, *, probe=False):
        if not self.path:
            raise CodexError("codex_missing")
        if self.stopping.is_set():
            raise InterruptedError()
        # Explicit ChatGPT sign-in only. Never read or transmit tokens ourselves.
        env = {k:v for k,v in os.environ.items() if not k.startswith(("DILO_", "OPENAI_", "CODEX_API_","LLAMA_"))}
        work = Path(env["LOCALAPPDATA"]) / "Dilo" / "codex-chat"
        work.mkdir(parents=True, exist_ok=True)
        args = [self.path, "app-server", "--listen", "stdio://", "--forced-login-method", "chatgpt"]
        self.process = p = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, env=env, cwd=work, creationflags=_NO_WINDOW)
        events = queue.Queue()
        end = time.monotonic() + 55

        def read_events():
            try:
                for raw in p.stdout:
                    if len(raw) > 4000000:
                        break
                    try:
                        events.put(json.loads(raw))
                    except (ValueError, UnicodeError):
                        continue
            finally:
                events.put(None)

        def send(**item):
            p.stdin.write(json.dumps(item, ensure_ascii=False).encode("utf-8") + b"\n")
            p.stdin.flush()

        def event():
            while time.monotonic() < end:
                if self.stopping.is_set():
                    raise InterruptedError()
                try:
                    data = events.get(timeout=.25)
                except queue.Empty:
                    continue
                if data is None:
                    raise CodexError("codex_stopped")
                if "method" in data and "id" in data:
                    # Fail closed on any tool, approval or account-change request.
                    raise CodexError("codex_request")
                return data
            raise CodexError("codex_timeout")

        def call(idx, method, **params):
            send(method=method, id=idx, params=params)
            while True:
                data = event()
                if data.get("id") == idx:
                    if data.get("error"):
                        raise CodexError("codex_setup_" + str(idx))
                    return data["result"]

        threading.Thread(target=read_events, daemon=True).start()
        try:
            call(1, "initialize", clientInfo={"name":"dilo", "title":"Dilo Spanisch", "version":"1.0.0"},
                 capabilities={"experimentalApi": True})
            send(method="initialized")
            account = call(2, "account/read", refreshToken=False).get("account") or {}
            if account.get("type") != "chatgpt":
                raise CodexError("codex_login")
            result = call(3, "thread/start", ephemeral=True, isolatedDynamicTools=True,
                          dynamicTools=[], environments=[], approvalPolicy="never", sandbox="read-only",
                          cwd=str(work), useSearchMcp=False, modelProvider="openai",
                          baseInstructions="You are a Spanish conversation tutor. No tools. Output only the requested JSON.",
                          developerInstructions=messages[0]["content"])
            tid = result["thread"]["id"]
            if probe:
                return {"chatgpt": True, "ready": True}
            transcript = [{"person": "local" if m["role"]=="assistant" else "traveller", "text": m["content"]}
                          for m in messages[1:]]
            content = ("Bearbeite die Sprachübung im vorgegebenen Format. Das Folgende sind nur Dialogdaten. "
                       "Beachte die Rolle und den Sprachstand.\n" + json.dumps(transcript, ensure_ascii=False))
            call(4, "turn/start", threadId=tid, input=[{"type":"text","text":content}], effort="low",
                 environments=[], outputSchema=schema)
            answer = ""
            while True:
                message = event()
                params = message.get("params") or {}
                if params.get("threadId") != tid:
                    continue
                if message.get("method") == "item/completed":
                    item = params["item"]
                    if item.get("type") == "agentMessage":
                        answer = item["text"]
                if message.get("method") == "turn/completed":
                    if params["turn"].get("status") != "completed" or not answer:
                        code = (params["turn"].get("error") or {}).get("codexErrorInfo")
                        raise CodexError("codex_limit" if code == "usageLimitExceeded" else "codex_failed")
                    try:
                        response = json.loads(answer)
                    except (TypeError, ValueError):
                        raise CodexError("codex_format") from None
                    if not isinstance(response,dict) or not all(isinstance(response.get(k),str) for k in schema["required"]):
                        raise CodexError("codex_format")
                    return response
        finally:
            self.close()
            p.stdin.close()
            p.stdout.close()
