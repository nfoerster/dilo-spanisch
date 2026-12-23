"""Only Windows DPAPI ciphertext may be written outside the user's browser."""
import getpass
import hashlib
import json
import os
from pathlib import Path
import secrets
import sys
import win32crypt

SITE = "https://dilo-spanisch-7mf4g.brawnydog4099.chatgpt.site"
ACCESS = Path(os.environ["LOCALAPPDATA"]) / "Dilo" / "zugang.dat"


def read_from(path=ACCESS):
    _, data = win32crypt.CryptUnprotectData(path.read_bytes(), None, None, None, 1)
    value = json.loads(data)
    if value["origin"] != SITE or len(value["relay"]) != 64:
        raise ValueError("Unbekannte Dilo-Einrichtung")
    return value


def provision(path):
    if path.exists():
        raise FileExistsError("Dilo ist unter diesem Windows-Konto bereits eingerichtet.")
    if not sys.stdin.isatty():
        raise OSError("Die Einrichtung braucht eine geschützte Konsoleneingabe.")
    path.parent.mkdir(parents=True, exist_ok=True)
    token = getpass.getpass("Dilo bereit. Geschuetzte Eingabe: ").strip()
    if not (16 < len(token) < 4000) or not token.isprintable():
        raise ValueError("Kein gültiger Zugang.")
    relay = secrets.token_hex(32)
    payload = json.dumps(dict(origin=SITE, site=token, relay=relay)).encode()
    encrypted = win32crypt.CryptProtectData(payload, "Dilo Spanisch", None, None, None, 1)
    with path.open("xb") as f:
        f.write(encrypted)
    saved = read_from(path)
    if saved["site"] != token or saved["relay"] != relay:
        raise OSError("Windows-Schutz konnte nicht bestätigt werden.")


if __name__ == "__main__":
    path = ACCESS
    if "--probe" in sys.argv:
        path = Path(__file__).resolve().parents[1] / ".qa" / "demo-geschuetzt.dat"
    if "--public-digest" not in sys.argv:
        provision(path)
    print("RELAY_DIGEST=" + hashlib.sha256(read_from(path)["relay"].encode()).hexdigest(), flush=True)
