"""Small, user-controlled Windows panel. No startup task, service or public port."""
import base64
import ctypes
import io
import os
from pathlib import Path
import queue
import subprocess
import sys
import threading
import tkinter as tk
from tkinter import messagebox, ttk
import webbrowser

import access
from bridge import Bridge
from unsloth_engine import preferred, PREFERENCE

PAPER="#f8f9f6"
INK="#172f35"
GREEN="#087866"
GRAY="#52696c"


def default_browser():
    """Keep the Windows default browser profile, including Dilo sign-in and offline storage."""
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER,
                            r"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice") as key:
            scheme=winreg.QueryValueEx(key,"ProgId")[0].lower()
    except OSError:
        return None
    if scheme.startswith("chromehtml"):
        suffix=Path("Google/Chrome/Application/chrome.exe")
    elif scheme.startswith("msedgehtm"):
        suffix=Path("Microsoft/Edge/Application/msedge.exe")
    else:
        return None
    for location in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
        folder=os.environ.get(location)
        if folder and (Path(folder)/suffix).is_file():
            return Path(folder)/suffix
    return None


def course_url():
    return access.read_from()["origin"]+"/lernen/"


def open_course():
    try:
        url=course_url()
    except Exception:
        messagebox.showerror("Dilo", "Für die Web-App fehlt der eigene Sites-Zugang. Siehe tools/ENTWICKLUNG.md. Über Dilo starten.cmd kannst du den Offlinekurs öffnen.")
        return
    browser=default_browser()
    if browser:
        try:
            subprocess.Popen([str(browser),"--app="+url])
            return
        except OSError:
            pass
    webbrowser.open_new_tab(url)


def qr_png(probe=False):
    directory = Path(os.environ["LOCALAPPDATA"]) / "Dilo" / "stimme" / "lib"
    sys.path.append(str(directory))
    import segno
    qr=segno.make(access.LOCAL+"/lernen/" if probe else course_url(),error="M",micro=False)
    buf=io.BytesIO()
    qr.save(buf,kind="png",scale=4,border=4,dark=INK,light="#ffffff")
    return buf.getvalue()


def keep_awake(enabled):
    # During an explicitly started remote session, keep the system awake, not the display.
    return ctypes.windll.kernel32.SetThreadExecutionState(0x80000001 if enabled else 0x80000000)


class Window:
    def __init__(self,root,probe=False):
        self.root=root
        self.closing=False
        self.out=queue.Queue()
        self.thread=None
        self.agent=None
        self.choice=preferred()
        self.switching=False
        root.title("Dilo · Spanisch")
        root.configure(background=PAPER)
        root.resizable(False,False)
        root.protocol("WM_DELETE_WINDOW",self.shutdown)
        root.bind("<Escape>",lambda event:self.shutdown())
        self.logo=tk.PhotoImage(file=str(Path(__file__).with_name("dilo.png")))
        root.iconphoto(True,self.logo)
        head=tk.Frame(root,bg=PAPER)
        head.pack(fill="x",padx=24,pady=(19,12))
        self.small=self.logo.subsample(2)
        tk.Label(head,image=self.small,bg=PAPER).pack(side="left")
        tk.Label(head,text="Dilo",font=("Segoe UI",19,"bold"),fg=INK,bg=PAPER).pack(side="left",padx=(6,10))
        tk.Label(head,text="KI-Tutor",font=("Segoe UI",11),fg=GRAY,bg=PAPER).pack(side="left",pady=(7,0))
        box=tk.Frame(root,bg="white",highlightthickness=1,highlightbackground="#e1e9e3")
        box.pack(fill="x",padx=23)
        self.headline=tk.Label(box,text="Verbinde …",fg=GREEN,bg="white",font=("Segoe UI",13,"bold"),anchor="w")
        self.headline.pack(fill="x",padx=15,pady=(13,1))
        self.details=tk.Label(box,text="Dein Computer lädt die KI.",bg="white",fg=INK,font=("Segoe UI",10),anchor="nw",justify="left",wraplength=365,height=3)
        self.details.pack(fill="x",padx=15,pady=(0,8))
        pick=tk.Frame(root,bg=PAPER)
        pick.pack(fill="x",padx=23,pady=(16,0))
        tk.Label(pick,text="PC-Vorgabe",bg=PAPER,fg=INK,font=("Segoe UI",10,"bold"),anchor="w").pack(side="left")
        self.combo=ttk.Combobox(pick,state="readonly",values=["Schnell · Qwen3.5 9B","Groß · Qwen4 35B"],width=27,font=("Segoe UI",10))
        self.combo.current(0 if self.choice=="schnell" else 1)
        self.combo.pack(side="right",fill="x",padx=(16,0),expand=True)
        self.combo.bind("<<ComboboxSelected>>",self.change)
        pair=tk.Frame(root,bg=PAPER)
        pair.pack(fill="x",padx=23,pady=(16,14))
        try:
            self.code=tk.PhotoImage(data=base64.b64encode(qr_png(probe)))
            tk.Label(pair,image=self.code,bg="white",bd=0).pack(side="left",padx=(0,15))
        except Exception:
            self.code=None
        side=tk.Frame(pair,bg=PAPER)
        side.pack(side="left",fill="both",expand=True)
        tk.Label(side,text="Auf dem Handy",bg=PAPER,fg=INK,font=("Segoe UI",11,"bold"),anchor="w").pack(fill="x",pady=(4,4))
        tk.Label(side,text="Scanne den Code mit der Kamera. Melde dich mit deinem ChatGPT-Konto an.",bg=PAPER,fg=GRAY,font=("Segoe UI",10),justify="left",wraplength=213,anchor="w").pack(fill="x")
        tk.Button(side,text="Dilo am PC öffnen",command=open_course,font=("Segoe UI",10,"bold"),bg=GREEN,activebackground="#006754",fg="white",activeforeground="white",cursor="hand2",relief="flat",bd=0,padx=10,pady=8).pack(fill="x",pady=(11,3))
        self.awake=tk.BooleanVar(value=True)
        tk.Checkbutton(root,variable=self.awake,text="PC während des Tutor-Betriebs wach halten",command=self.power,font=("Segoe UI",10),bg=PAPER,activebackground=PAPER,fg=INK,anchor="w",cursor="hand2").pack(padx=22,fill="x")
        self.model=tk.Label(root,text="Unsloth · Nur auf diesem PC",bg=PAPER,fg=GRAY,font=("Segoe UI",9),anchor="w")
        self.model.pack(fill="x",padx=26,pady=(3,14))
        foot=tk.Frame(root,bg=PAPER)
        foot.pack(fill="x",padx=22,pady=(0,20))
        self.retry=tk.Button(foot,text="Erneut versuchen",command=self.launch,fg=GREEN,bg=PAPER,font=("Segoe UI",10,"bold"),relief="flat",bd=0,cursor="hand2")
        self.quit=tk.Button(foot,text="Tutor beenden",command=self.shutdown,fg=INK,bg="#e4ebe7",font=("Segoe UI",10,"bold"),relief="flat",bd=0,cursor="hand2",padx=18,pady=9)
        self.quit.pack(side="right")
        if not probe:
            self.launch()
            self.consume()

    def power(self):
        keep_awake(bool(self.awake.get()) and not self.closing and self.thread is not None and self.thread.is_alive())

    def launch(self):
        if self.thread and self.thread.is_alive():
            return
        self.retry.pack_forget()
        self.agent=Bridge(lambda title,detail:self.out.put((title,detail)),choice=self.choice)
        self.thread=threading.Thread(target=self.agent.run,daemon=True)
        self.thread.start()
        self.power()

    def change(self,event=None):
        desired="schnell" if self.combo.current()==0 else "gross"
        if self.choice==desired or self.closing:
            return
        self.combo.configure(state="disabled")
        self.switching=True
        self.choice=desired
        self.headline.configure(text="Modellwechsel")
        self.details.configure(text="Dilo gibt den Grafikspeicher frei und lädt das ausgewählte Modell.")
        if self.agent:self.agent.cancel()
        self.swap()

    def swap(self):
        if self.closing:return
        if self.thread and self.thread.is_alive():
            self.root.after(200,self.swap)
            return
        while not self.out.empty():self.out.get_nowait()
        self.switching=False
        self.combo.configure(state="readonly")
        self.launch()

    def consume(self):
        try:
            while True:
                title,detail=self.out.get_nowait()
                if self.closing or self.switching:
                    continue
                self.headline.configure(text=title,fg="#aa412d" if title=="Fehler" else GREEN)
                self.details.configure(text=detail)
                if title=="Fehler":
                    keep_awake(False)
                    self.retry.pack(side="left")
                if title.startswith("Bereit"):
                    try:
                        if self.choice != preferred() or not PREFERENCE.exists():
                            PREFERENCE.write_text(self.choice,encoding="ascii")
                    except OSError:
                        pass
                self.combo.configure(state="disabled" if title in ("Antwort entsteht","Wechsle Modell","Lade Modell") else "readonly")
                count=self.agent.n
                label="Qwen3.5 9B" if self.agent.engine.choice=="schnell" else "Qwen4 35B"
                asr="Whisper + Lautprüfung" if "phones" in self.agent.caps else "Whisper" if "whisper" in self.agent.caps else "Browser-Mikrofon"
                cloud=" · Codex optional" if "codex" in self.agent.caps else ""
                self.model.configure(text=f"{asr} · {label}{cloud} · {count} Anfragen")
        except queue.Empty:
            pass
        self.root.after(200,self.consume)

    def shutdown(self):
        if not self.closing:
            self.closing=True
            if self.agent:self.agent.cancel()
            keep_awake(False)
            self.quit.configure(state="disabled",text="Wird beendet …")
            self.details.configure(text="Dilo gibt den Grafikspeicher frei und meldet den Tutor ab.")
        if self.thread and self.thread.is_alive():self.root.after(150,self.shutdown)
        else:self.root.destroy()


def run():
    learning="--lernen" in sys.argv
    try:ctypes.windll.shcore.SetProcessDpiAwareness(1)
    except OSError:pass
    root=tk.Tk()
    root.withdraw()
    if "--probe" in sys.argv:
        w=Window(root,probe=True);root.update_idletasks()
        print("Fenster",root.winfo_reqwidth(),root.winfo_reqheight(),"QR",bool(w.code),"App",default_browser() or "Standardbrowser")
        assert w.code
        root.destroy()
        return
    win=ctypes.WinDLL("kernel32",use_last_error=True)
    win.CreateMutexW.restype=ctypes.c_void_p
    win.CloseHandle.argtypes=[ctypes.c_void_p]
    mutex=win.CreateMutexW(None,False,"Local\\Dilo-Tutor-1")
    if ctypes.get_last_error()==183:
        if learning:
            open_course()
        else:
            messagebox.showinfo("Dilo","Dein Dilo-Tutor läuft schon. Du kannst jetzt auf dem Handy üben.")
        if mutex:win.CloseHandle(mutex)
        root.destroy()
        return
    try:
        Window(root)
        if learning:
            root.after(100,open_course)
        root.deiconify();root.mainloop()
    except Exception:
        if learning:open_course()
        messagebox.showerror("Dilo","Der Tutor konnte nicht starten. Prüfe, ob Unsloth Studio und die Dateien im Ordner „tutor“ vollständig sind.")
    finally:
        keep_awake(False)
        if mutex:win.CloseHandle(mutex)


if __name__=="__main__":
    run()
