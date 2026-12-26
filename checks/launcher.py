"""Launch contract with no browser tabs, model process or account connection."""
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"tutor"))
import fenster
import access

ORIGIN="https://dilo.prueba.chatgpt.site"


class FirstRun(unittest.TestCase):
    def test_isolated_setup(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)/"auth.dat"
            sample="test-only-"+access.secrets.token_hex(18)
            with patch.object(sys.stdin,"isatty",return_value=True), \
                 patch("builtins.input",return_value=ORIGIN+"/"), \
                 patch.object(access.getpass,"getpass",return_value=sample):
                access.provision(path)
            loaded=access.read_from(path)
            self.assertEqual(loaded["origin"],ORIGIN)
            self.assertEqual(loaded["site"],sample)
            self.assertNotIn(sample.encode(),path.read_bytes())
            with self.assertRaises(FileExistsError):
                access.provision(path)
            self.assertEqual(access.read_from(path),loaded)

    def test_invalid_origin_rejected_before_prompt(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)/"auth.dat"
            with patch.object(sys.stdin,"isatty",return_value=True), \
                 patch("builtins.input",return_value="https://example.org"), \
                 patch.object(access.getpass,"getpass") as ask:
                with self.assertRaises(ValueError):
                    access.provision(path)
                ask.assert_not_called()
                self.assertFalse(path.exists())


class Launch(unittest.TestCase):
    def setUp(self):
        stub=patch.object(access,"read_from",return_value={"origin":ORIGIN})
        self.saved=stub.start()
        self.addCleanup(stub.stop)

    def test_normal(self):
        for browser in ["chrome.exe","msedge.exe"]:
            with patch.object(fenster,"default_browser",return_value=Path(browser)), \
                 patch.object(fenster.subprocess,"Popen") as start, patch.object(fenster.webbrowser,"open_new_tab") as fallback:
                fenster.open_course()
                start.assert_called_once_with([browser,"--app="+ORIGIN+"/lernen/"])
                fallback.assert_not_called()

    def test_fallback(self):
        for browser in [None,Path("missing.exe")]:
            with patch.object(fenster,"default_browser",return_value=browser), \
                 patch.object(fenster.subprocess,"Popen",side_effect=OSError()), patch.object(fenster.webbrowser,"open_new_tab") as fallback:
                fenster.open_course()
                fallback.assert_called_once_with(ORIGIN+"/lernen/")

    def test_setup_required(self):
        self.saved.side_effect=FileNotFoundError()
        with patch.object(fenster.messagebox,"showerror") as warning, \
             patch.object(fenster.webbrowser,"open_new_tab") as fallback:
            fenster.open_course()
            warning.assert_called_once()
            fallback.assert_not_called()

    def test_allowed_site(self):
        self.assertEqual(access.site_origin(ORIGIN),ORIGIN)
        for invalid in [None,"http://prueba.chatgpt.site",ORIGIN+"/lernen/",ORIGIN+":443",
                        ORIGIN+"@example.org",ORIGIN+".example.org",access.LOCAL,
                        "https://chatgpt.site","https://prueba-.chatgpt.site",ORIGIN+"?x=1",ORIGIN+"\n"]:
            with self.assertRaises(ValueError):
                access.site_origin(invalid)

    def test_launch_once(self):
        for already in (True,False):
            kernel = Mock()
            root = Mock()
            with patch.object(fenster.sys,"argv",["fenster.py","--lernen"]), \
                 patch.object(fenster.ctypes,"WinDLL",return_value=kernel), \
                 patch.object(fenster.ctypes,"get_last_error",return_value=183 if already else 0), \
                 patch.object(fenster.tk,"Tk",return_value=root), patch.object(fenster,"Window") as view, \
                 patch.object(fenster,"keep_awake"), patch.object(fenster,"open_course") as show:
                fenster.run()
                if already:
                    view.assert_not_called()
                    show.assert_called_once_with()
                else:
                    view.assert_called_once_with(root)
                    root.after.assert_called_once_with(100,show)
                kernel.CloseHandle.assert_called_once()

    def test_icon_and_cmd(self):
        ico=(root/"tutor/dilo.ico").read_bytes()
        self.assertEqual(ico[:6],bytes([0,0,1,0,7,0]))
        cmd=(root/"Dilo starten.cmd").read_text(encoding="ascii")
        self.assertNotIn("https://",cmd)
        self.assertIn("Dilo.html",cmd)
        self.assertIn("zugang.dat",cmd)
        self.assertIn("pack.cjs",cmd)
        self.assertIn("--lernen",cmd)
        self.assertTrue((Path(os.environ["USERPROFILE"])/".unsloth/studio/unsloth_studio/Scripts/pythonw.exe").is_file())


if __name__=="__main__":
    unittest.main()
