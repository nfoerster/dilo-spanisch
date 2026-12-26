"""Only Windows DPAPI ciphertext may be written outside the user's browser."""
import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import sys
import win32crypt

ACCESS = Path(os.environ["LOCALAPPDATA"]) / "Dilo" / "zugang.dat"
DEMO = Path(__file__).resolve().parents[1] / ".qa" / "demo-geschuetzt.dat"
LOCAL = "http://127.0.0.1:49193"


def site_origin(value):
    """Accept an exact HTTPS Sites origin. Never take a redirect or an arbitrary API path."""
    if not isinstance(value, str) or len(value) > 261 or not re.fullmatch(
            r"https://(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+chatgpt\.site", value):
        raise ValueError("Bitte nur die eigene HTTPS-Adresse unter chatgpt.site ohne Pfad angeben.")
    return value


def read_from(path=ACCESS):
    _, data = win32crypt.CryptUnprotectData(path.read_bytes(), None, None, None, 1)
    value = json.loads(data)
    # Keep the destination inside the same DPAPI record as its credentials.
    # Do not let a shortcut or project configuration override a saved origin.
    if path != DEMO or value["origin"] != LOCAL:
        site_origin(value["origin"])
    if not re.fullmatch(r"[a-f0-9]{64}",value["relay"]):
        raise ValueError("Unbekannte Dilo-Einrichtung")
    return value


def provision(path):
    if path.exists():
        raise FileExistsError("Dilo ist unter diesem Windows-Konto bereits eingerichtet.")
    if not sys.stdin.isatty():
        raise OSError("Die Einrichtung braucht eine geschützte Konsoleneingabe.")
    path.parent.mkdir(parents=True, exist_ok=True)
    origin = LOCAL if path==DEMO else site_origin(input("Eigene Dilo-Site (https://...chatgpt.site): ").strip().rstrip("/"))
    token = getpass.getpass("Zugang zur Site (verdeckt): ").strip()
    if not (16 < len(token) < 4000) or not token.isprintable():
        raise ValueError("Kein gültiger Zugang.")
    relay = secrets.token_hex(32)
    payload = json.dumps(dict(origin=origin, site=token, relay=relay)).encode()
    encrypted = win32crypt.CryptProtectData(payload, "Dilo Spanisch", None, None, None, 1)
    with path.open("xb") as f:
        f.write(encrypted)
    saved = read_from(path)
    if saved["site"] != token or saved["relay"] != relay or saved["origin"] != origin:
        raise OSError("Windows-Schutz konnte nicht bestätigt werden.")


if __name__ == "__main__":
    path = ACCESS
    if "--probe" in sys.argv:
        path = DEMO
    if "--public-digest" not in sys.argv:
        provision(path)
    print("RELAY_DIGEST=" + hashlib.sha256(read_from(path)["relay"].encode()).hexdigest(), flush=True)
