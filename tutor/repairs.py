"""Conservative corrections for spontaneous Spanish, independent of punctuation and word stress."""

from __future__ import annotations

import difflib
import re
import unicodedata
from dataclasses import dataclass
from os.path import commonprefix

from course_reference import NUMBERS, VALUES


def spoken(value):
    # Keep ñ distinct and accept spoken numbers that Whisper writes as digits.
    s = unicodedata.normalize("NFC", value).casefold().replace("ñ", "~")
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if not unicodedata.combining(c)).replace("~", "ñ")
    return " ".join(
        spoken(NUMBERS[int(w)]) if w.isdecimal() and len(w) <= 3 and int(w) < len(NUMBERS) else w
        for w in re.findall("[a-zñ0-9]+", s)
    )


def strip_fillers(value):
    s = re.sub(r"\b(?:ähm?|eh+|mmm+|um+|eem+)\b[,.… ]*", "", value, flags=re.IGNORECASE)
    # A fresh start after a hesitation, e.g. "una cerve… cerveza".
    s = re.sub(r"\b([a-záéíóúüñ]{2,})[-…]+\s*(?=\1)", "", s, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", s).strip(" .…!?,¿¡")


def canonical(value):
    return re.sub(
        r"^(?:si |bueno |vale )?(.*?)(?: por favor| gracias)?$", r"\1", spoken(strip_fillers(value))
    )


def equivalent(a, b):
    # Recognizer punctuation, courtesy and hesitation are not pronunciation grades.
    x, y = canonical(a), canonical(b)
    if not x or not y:
        return bool(spoken(a)) and spoken(a) == spoken(b)
    if x == y:
        return True
    # Avoid accepting a near miss on the target word by edit distance alone.
    return bool(len(x.split()) >= 2 and y in {x + " " + x, x.split()[0] + " " + x})


@dataclass(frozen=True)
class Repair:
    full: str
    piece: str
    why: str
    skill: str
    kind: str = "fix"

    def state(self):
        # A long response is practised in two stages. The full answer is always valid, even on step 1.
        cut = (
            bool(self.piece)
            and len(spoken(self.full).split()) >= 4
            and spoken(self.piece) != spoken(self.full)
            and self.kind != "example"
        )
        return {
            "full": self.full,
            "piece": self.piece or self.full,
            "why": self.why,
            "skill": self.skill,
            "kind": self.kind,
            "stage": "part" if cut else "whole",
            "tries": 0,
        }


def highlight_part(original, improved):
    a, b = spoken(original).split(), spoken(improved).split()
    raw = re.findall(r"[\wáéíóúüñ]+", improved)
    if len(raw) != len(b):
        return improved
    spans = [(i, j) for op, _, _, i, j in difflib.SequenceMatcher(None, a, b).get_opcodes() if op != "equal"]
    if not spans:
        return improved
    i, j = spans[0]
    return " ".join(raw[max(0, min(i, len(b) - 2) - int(i > 0 and i == j)) : min(len(b), max(j + 1, i + 2))])


def corrected(text, match, replacement, part, why, skill):
    s = text[: match.start()] + replacement + text[match.end() :]
    s = s.strip()
    if s:
        i = 1 if s[0] in "¿¡" else 0
        s = s[:i] + s[i : i + 1].upper() + s[i + 1 :]
    return Repair(s, part or replacement, why, skill)


# Only apply local shortcuts when the construction is unambiguous in this exercise.
# Confirmation of an actual order always keeps the learner's choice and quantity.
FEM = {
    "reserva",
    "cerveza",
    "habitación",
    "tostada",
    "cuenta",
    "botella",
    "mesa",
    "entrada",
    "llave",
    "naranja",
    "calle",
    "paella",
    "estación",
    "tapa",
    "copa",
    "playa",
    "noche",
    "persona",
    "manzana",
    "terraza",
    "ensalada",
    "leche",
    "bollería",
    "carta",
    "tarjeta",
    "puerta",
    "dirección",
    "comida",
    "tarde",
    "salida",
    "casa",
    "pregunta",
    "plaza",
}
MASC = {
    "café",
    "té",
    "vaso",
    "billete",
    "zumo",
    "hotel",
    "desayuno",
    "bocadillo",
    "precio",
    "mercado",
    "centro",
    "baño",
    "tren",
    "autobús",
    "restaurante",
    "taxi",
    "menú",
    "aeropuerto",
    "día",
    "museo",
    "coche",
    "vino",
    "pan",
    "nombre",
    "dinero",
    "puente",
    "queso",
    "agua",
    "apartamento",
    "kilómetro",
    "postre",
    "pasaporte",
}
NOUN = {spoken(w): w for w in FEM | MASC}


def article(text):
    for m in re.finditer(r"\b(un|una|el|la|los|las|unos|unas)\s+([a-záéíóúüñ]+)\b", text, re.IGNORECASE):
        actual = spoken(m[1])
        noun = spoken(m[2])
        plural = actual in {"los", "las", "unos", "unas"}
        if plural:
            if noun.endswith("es") and noun[:-2] in {
                "autobus",
                "direccion",
                "estacion",
                "pan",
                "tren",
                "puente",
            }:
                noun = noun[:-2]
            elif noun.endswith("s"):
                noun = noun[:-1]
            else:
                continue
        if noun not in NOUN:
            continue
        label = NOUN[noun]
        if label == "agua":
            # "agua" is feminine with stressed initial a. "Una agua" is also attested.
            if not plural and actual != "la":
                continue
            correct = "el" if not plural else {"los": "las", "unos": "unas"}.get(actual)
            why = (
                "Bei agua ist das erste A betont. In der Einzahl heißt es el agua."
                if not plural
                else "Agua ist weiblich. Im Plural heißt es las aguas."
            )
        else:
            f = label in FEM
            correct = (
                {"un": "una", "el": "la", "los": "las", "unos": "unas"}
                if f
                else {"una": "un", "la": "el", "las": "los", "unas": "unos"}
            ).get(actual)
            if not correct:
                continue
            why = f"„{label}“ ist {'weiblich' if f else 'männlich'}. Hier passt „{correct}“."
        if correct:
            part = correct + " " + (m[2] if plural else label)
            return corrected(text, m, part, part, why, "article")
    return None


def local_fix(text, scene, previous=""):
    """Detect high-value repeat offenders, including those in questions and sentence fragments."""
    s = spoken(text)
    reservation = scene in {"mesa", "checkin", "cuantos", "apartamento"} or any(
        term in spoken(text + " " + previous) for term in ("reserva", "a nombre", "habitacion", "reservado")
    )
    if reservation and not re.search(r"\b(hablo|vengo|escribo|represento|actuo|llamo) en nombre\b", s):
        m = re.search(r"\b(?:en|el|al|a)\s+nombre\b(?:\s+de\b)?", text, re.IGNORECASE)
        if m and spoken(m[0]) != "a nombre de" and not spoken(m[0]).startswith("el nombre"):
            tail = text[m.end() :].strip(" .,!?¿¡")
            if spoken(tail) and spoken(tail).split()[0] in {"es", "era", "esta", "de", "del", "tiene"}:
                return None
            name = re.match(r"[\wáéíóúüñ]+", tail)
            piece = "a nombre de" + (" " + name[0] if name else "")
            fix = corrected(
                text,
                m,
                "a nombre de",
                piece,
                "Bei einer Reservierung beginnt die Wendung mit a. Danach kommt der Name.",
                "booking",
            )
            other = article(fix.full)
            if other:
                fix = Repair(other.full, piece, fix.why, "booking")
            return fix
        m = re.search(r"\b(reserva)\s+(?P<name>[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{1,23})[.?! ]*$", text)
        if m and m[2].casefold() not in (
            "hoy",
            "mañana",
            "aquí",
            "sí",
            "no",
            "gracias",
            "por",
            "para",
            "doble",
            "individual",
        ):
            part = "a nombre de " + m[2]
            return corrected(
                text, m, "reserva " + part + ".", part, "Verbinde die Reservierung mit dem Namen.", "booking"
            )
    fix = article(text)
    if fix:
        return fix
    fixes = [
        (r"\b(?:a\s+m[ií]\s+)?yo\s+gust(?:o|a)\b", "me gusta", "Sprich über Vorlieben mit me gusta.", "verb"),
        (
            r"\bme\s+gustan\s+(?=\w{2,}(?:ar|er|ir)\b)",
            "me gusta ",
            "Vor einer Tätigkeit steht gusta in der Einzahl.",
            "verb",
        ),
        (r"\byo\s+vivir\b", "yo vivo", "Für dich selbst nimmst du die Ich-Form vivo.", "verb"),
        (
            r"\b(mesa|habitaci[oó]n)\s+tranquilo\b",
            r"\1 tranquila",
            "Das Adjektiv endet hier wie das weibliche Wort auf a.",
            "form",
        ),
        (
            r"\b(una|la)\s+habitaci[oó]n\s+peque[nñ]o\b",
            r"\1 habitación pequeña",
            "Bei habitación passt die weibliche Form pequeña.",
            "form",
        ),
        (
            r"\b(dos|tres|cuatro|cinco|seis|[2-9])\s+cervezas\s+fr[ií]a\b",
            r"\1 cervezas frías",
            "Auch das Adjektiv steht hier in der Mehrzahl.",
            "quantity",
        ),
        (
            r"\b(voy|vamos|llegar|ir)\s+a\s+el\s+(centro|hotel|restaurante|mercado|museo|aeropuerto|ba[nñ]o)\b",
            r"\1 al \2",
            "A und el werden hier zu al.",
            "place",
        ),
        (
            r"\b(vengo|soy)\s+del\s+alemania\b",
            r"\1 de Alemania",
            "Bei Deutschland genügt de vor dem Ländernamen.",
            "intro",
        ),
        (r"\bmi\s+(?:llamo|jamo|yamo)\b", "me llamo", "Für deinen Namen beginnt der Satz mit me.", "intro"),
        (
            r"\bcaf[eé]\s+(?:au\s+lait|con\s+milch)\b",
            "café con leche",
            "Für den Milchkaffee sagst du café con leche.",
            "form",
        ),
        (
            r"\b(?:(?:la|el)\s+)?(?:centrum|zentrum)\b",
            "el centro",
            "Auf Spanisch heißt das Stadtzentrum el centro.",
            "place",
        ),
        (r"\byo\s+es\b", "yo soy", "Zu yo gehört die Form soy.", "verb"),
        (r"\byo\s+tiene\b", "yo tengo", "Mit yo brauchst du die Ich-Form von tener.", "verb"),
        (r"\byo\s+quiere\b", "yo quiero", "Mit yo brauchst du die Ich-Form von querer.", "verb"),
        (
            r"\bestoy\s+de\s+(?=Alemania\b|España\b|Madrid\b|Berlín\b)",
            "soy de ",
            "Für die Herkunft benutzt du ser.",
            "intro",
        ),
        (
            r"\bsoy\s+en\s+(?=Madrid\b|el hotel\b|España\b|casa\b)",
            "estoy en ",
            "Für deinen Standort benutzt du estar.",
            "place",
        ),
        (
            r"\b(d[oó]nde)\s+es\s+(el centro|el hotel|el ba[ñn]o|la estaci[oó]n)\b",
            r"dónde está \2",
            "Für den Standort von Orten nimmst du estar.",
            "place",
        ),
        (
            r"\bd[oó]nde\s+est[aá]\s+centro\b",
            "dónde está el centro",
            "Vor centro fehlt der Artikel el.",
            "place",
        ),
        (r"\bpara\s+llevo\b", "para llevar", "Nach para verwendest du hier die Grundform.", "takeaway"),
        (
            r"\b(?:un|una)\s+mesa\s+por\s+(?=dos|tres|cuatro|cinco|\d)",
            "una mesa para ",
            "Für die Zahl der Gäste sagst du para.",
            "quantity",
        ),
        (
            r"\bayer\s+(?:yo\s+)?voy\s+a(l?)\b",
            r"ayer fui a\1",
            "Gestern ist schon vorbei. Verwende hier die Vergangenheitsform fui.",
            "verb",
        ),
        (r"\bme\s+gusta\s+(los|las)\b", r"me gustan \1", "Bei mehreren Dingen heißt es gustan.", "verb"),
        (
            r"\bme\s+gustan\s+(el|la|viajar|comer|bailar)\b",
            r"me gusta \1",
            "Hier passt die Einzahl gusta.",
            "verb",
        ),
        (
            r"\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|[2-9])\s+(persona|noche|cerveza|entrada|billete|mesa|euro|habitaci[oó]n|caf[eé])\b",
            None,
            "Bei mehreren brauchst du die Mehrzahl.",
            "quantity",
        ),
    ]
    for pattern, repl, why, skill in fixes:
        m = re.search(pattern, text, re.IGNORECASE)
        if not m:
            continue
        if repl is None:
            word = {"habitacion": "habitaciones", "cafe": "cafés"}.get(spoken(m[2]), m[2] + "s")
            value = m[1] + " " + word
        else:
            value = m.expand(repl)
        return corrected(text, m, value, value.strip(), why, skill)
    return None


GRAMMAR = frozenset(
    [
        "el",
        "la",
        "los",
        "las",
        "uno",
        "un",
        "unos",
        "una",
        "unas",
        "y",
        "a",
        "al",
        "de",
        "del",
        "para",
        "por",
        "en",
        "mi",
        "ma",
        "me",
        "mis",
        "tu",
        "tus",
        "le",
        "se",
        "es",
        "esta",
        "soy",
        "estoy",
        "son",
        "estan",
        "hay",
        "tengo",
        "tienes",
        "tiene",
        "queremos",
        "quiero",
        "quisiera",
        "gusta",
        "gustan",
        "te",
        "usted",
        "que",
        "yo",
        "nos",
    ]
)


def safe_revision(source, suggestion, explanation):
    """The model may suggest a minimal oral repair. It may not replace an intention or invent context."""
    if not all(isinstance(s, str) for s in (source, suggestion, explanation)):
        return None
    fixed = " ".join(suggestion.split())
    a, b = spoken(source).split(), spoken(fixed).split()
    if len(a) < 2 or not b or len(fixed) > 176 or a == b or abs(len(a) - len(b)) > 2:
        return None
    if not re.fullmatch(r"[a-záéíóúüñ0-9¿?¡!,.' -]+", fixed, re.IGNORECASE) or "..." in fixed:
        return None
    if canonical(source) == canonical(fixed):
        return None
    protected = {
        "no",
        "ni",
        "nunca",
        "sin",
        "con",
        "mas",
        "menos",
        "izquierda",
        "derecha",
        "aqui",
        "alli",
        "hoy",
        "mañana",
        "ahora",
        "ayer",
        "antes",
        "despues",
        "cafe",
        "leche",
        "agua",
        "cerveza",
        "te",
        "vino",
        "si",
        "alergia",
    }

    def facts(words):
        return [s for s in words if s in protected or s.isnumeric() or VALUES.get(s, 0) > 1]

    if facts(a) != facts(b):
        return None
    seq = difflib.SequenceMatcher(None, a, b, autojunk=False)
    if seq.ratio() < 0.54:
        return None
    edits = [(a[i:j], b[k:l]) for op, i, j, k, l in seq.get_opcodes() if op != "equal"]
    if len(edits) > 2:
        return None
    if (
        len(edits) == 1
        and (not edits[0][0] or not edits[0][1])
        and (edits[0][0] or edits[0][1]) in (["yo"], ["usted"], ["tu"])
    ):
        return None  # optional pronouns
    if any((w in a) != (w in b) for w in ("mi", "mis", "tu", "tus", "su", "sus", "nuestro", "vuestro")):
        return None
    # Suggesting a different level of politeness or replacing one valid verb with
    # another can change an order, even if the two sentences look very similar.
    for words in (
        {"quiero", "quisiera", "tengo", "necesito", "deseo", "pido", "puedo", "busco"},
        {"queremos", "quisieramos", "tenemos", "pedimos", "podemos", "necesitamos"},
    ):
        if words.intersection(a) and words.intersection(b) and words.intersection(a) != words.intersection(b):
            return None
    for old, new in edits:
        if len(old) > 2 or len(new) > 2:
            return None
        if all(w in GRAMMAR for w in old + new):
            continue
        if len(old) != 1 or len(new) != 1:
            return None
        if min(len(old[0]), len(new[0])) < 3 or old[0][:3] != new[0][:3]:
            return None
        if not re.fullmatch(
            r"(?:s|es|[ao]s?|amos|[ie]n|[ea]n|[aei]r)?", new[0][len(commonprefix((old[0], new[0]))) :]
        ):
            return None
        if any(spoken(w) == old[0] and w[:1].isupper() for w in source.split()[1:]):
            return None
    if local_fix(fixed, "libre") or re.search(r"\byo gusto\b", spoken(fixed)):
        return None
    reason = explanation.strip()
    if len(reason) > 135 or not re.search(
        r"\b(ist|hier|du|das|der|die|dem|den|mit|nach|bei|für|vor|wir|passt|zum|auf|wenn|braucht|im|dein|es)\b",
        reason,
        re.IGNORECASE,
    ):
        reason = "Achte auf die markierte Stelle. Hör dir die Form noch einmal an."
    if re.search(
        r"(akzent|schreib|satzzeichen|betonung|aussprache|ausgesprochen|rechtschreibung|klang|https?:|[<>])",
        reason,
        re.IGNORECASE,
    ):
        return None
    return Repair(fixed, highlight_part(source, fixed), reason, "form")
