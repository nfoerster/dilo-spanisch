"""Headless-window integration test. Only synthetic utterances enter a local test DB."""
import os
from pathlib import Path
import sys
import time
import subprocess
import tkinter as tk
root_dir=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root_dir/"tutor"))
import fenster, bridge

os.chdir(root_dir)
fenster.PREFERENCE=root_dir/".qa"/"test-selection.txt"
fenster.Bridge=lambda display,choice:bridge.Bridge(display,demo=True,choice=choice)
root=tk.Tk();root.withdraw()
panel=fenster.Window(root,probe=True)
panel.awake.set(False)
panel.consume()
panel.choice="schnell"
panel.combo.current(0)
panel.launch()

def wait(check,timeout):
    limit=time.monotonic()+timeout
    while time.monotonic()<limit:
        if panel.headline.cget("text")=="Fehler":raise RuntimeError(panel.details.cget("text"))
        if check():return
        root.update()
        time.sleep(.045)
    raise TimeoutError("Testfenster ist nicht bereit")

def test(name,mobile_choice="pc"):
    when=time.monotonic()
    wait(lambda:panel.agent.engine.choice==name and panel.headline.cget("text").startswith("Bereit"),150)
    assert panel.code and panel.agent.engine.alive()
    print("READY",name,round(time.monotonic()-when,1),"sec","process cleanup",bool(panel.agent.engine.job),flush=True)
    try:
        # Even the local inference endpoint must deny a request with no key.
        import urllib.request,urllib.error
        with urllib.request.urlopen("http://127.0.0.1:"+str(panel.agent.engine.port)+"/v1/models",timeout=3):
            raise AssertionError("Anonymous model access")
    except urllib.error.HTTPError as error:
        assert error.code in (401,403),error.code
    old_count=panel.agent.n
    print("Handy",mobile_choice,flush=True)
    proc=subprocess.Popen(["node","checks/live.cjs",mobile_choice],cwd=root_dir,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        wait(lambda:proc.poll() is not None,210)
        print(proc.stdout.read().decode("utf-8","replace")[:1040],flush=True)
        assert proc.returncode==0
        wait(lambda:panel.agent.n>=old_count+3,5)
    finally:
        if proc.poll() is None:proc.terminate()
    return panel.agent.engine.process

try:
    first=test("schnell")
    panel.combo.current(1);panel.change()
    second=test("gross")
    assert first.poll() is not None
    assert fenster.PREFERENCE.read_text(encoding="ascii")=="gross"
    third=test("gross","schnell")
    assert second.poll() is not None
    assert panel.agent.engine.choice=="schnell"
    assert panel.choice=="gross" and fenster.PREFERENCE.read_text(encoding="ascii")=="gross"
    panel.shutdown()
    started=time.monotonic()
    while panel.thread.is_alive() and time.monotonic()-started<18:
        root.update();time.sleep(.05)
    assert third.poll() is not None
    print("PASS model selection, cleanup, loopback protections and audio on both models")
finally:
    panel.agent.cancel()
    panel.thread.join(20)
    try:root.destroy()
    except Exception:pass
