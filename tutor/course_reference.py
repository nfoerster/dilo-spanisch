"""Small, read-only course reference. All counts come from the learner's side of this conversation."""
from dataclasses import dataclass
import json
from pathlib import Path
import re
import unicodedata

COURSE = json.loads(Path(__file__).with_name("course.json").read_text(encoding="utf-8"))
PRICES = COURSE["prices"]
SCENES = COURSE["scenes"]
CARDS = {es: lesson for lesson in COURSE["lessons"] for es in lesson["cards"]}


def normalize(text):
    folded = unicodedata.normalize("NFD", text.casefold())
    return " ".join(re.findall(r"[a-z0-9]+", "".join(c for c in folded if not unicodedata.combining(c))))


def glossary(words):
    """Only recognize actual course cards and rules, even if a browser sends its own strings."""
    phrases = [w for w in words[:6] if isinstance(w, str) and w in CARDS]
    return {w: CARDS[w]["cards"][w] for w in phrases}


PHRASES = {normalize(es): lesson["cards"][es] for es, lesson in CARDS.items()}
for phrase, translation in list(PHRASES.items()):
    if phrase.endswith(" por favor") and translation.endswith(", bitte."):
        PHRASES.setdefault(phrase.removesuffix(" por favor"), translation.removesuffix(", bitte.") + ".")
PHRASES.update({
    "muy bien": "Sehr gut.", "perfecto": "Perfekt.", "claro": "Klar.", "gracias": "Danke.",
    "de acuerdo": "In Ordnung.", "entendido": "Verstanden.", "muy bien gracias": "Sehr gut, danke.",
    "una tostada con tomate": PHRASES["una tostada"].rstrip(".") + " mit Tomate.",
    "una tostada con aceite de oliva": PHRASES["una tostada"].rstrip(".") + " mit Olivenöl.",
    "un te verde": "Einen grünen Tee.", "una naranja": "Eine Orange.",
    "un te verde y una naranja": "Einen grünen Tee und eine Orange.",
    "un cafe con leche": "Einen Milchkaffee.", "una botella de agua sin gas": "Eine Flasche stilles Wasser.",
    "que desea tomar": "Was möchten Sie trinken?", "que quiere tomar": "Was möchten Sie trinken?",
    "con azucar o sin azucar": "Mit oder ohne Zucker?", "aqui tiene": "Hier, bitte.",
    "de donde eres": "Woher kommst du?", "te gusta viajar": "Reist du gern?",
    "en efectivo o con tarjeta": "Bar oder mit Karte?"
})


def _translation(scene, phrase):
    if phrase in PHRASES:
        return PHRASES[phrase]
    for es, de, _ in SCENES.get(scene, {}).get("lines", []):
        if normalize(es) == phrase:
            return de
    # Compound orders are translated only when all their parts are already known.
    if scene in {"terraza","playa","mesa","tranquila"} and phrase.count(" y ") == 1:
        a, b = phrase.split(" y ")
        if a in PHRASES and b in PHRASES and all(v.startswith(("un ", "una ")) for v in (a, b)):
            second = PHRASES[b]
            return PHRASES[a].rstrip(".") + " und " + second[0].lower() + second[1:]
    return ""


def lookup(scene, line):
    """Translate complete, known course phrases without choosing the partner's turn."""
    query = normalize(line)
    if not query:
        return "", ""
    for es, de, sample in SCENES.get(scene, {}).get("lines", []):
        if normalize(es) == query:
            return de, sample
    direct = _translation(scene, query)
    if direct:
        return direct, ""
    pieces = [normalize(p) for p in re.split(r"(?<=[.!?:])\s+|,\s+(?=[¿¡])", line) if p.strip()]
    if len(pieces) > 1:
        translated = [_translation(scene, piece) for piece in pieces]
        if all(translated):
            return " ".join(translated), ""
    return "", ""


NUMBERS = COURSE["numbers"]
VALUES = {normalize(word): n for n, word in enumerate(NUMBERS)}
VALUES.update(un=1, una=1, veintiun=21, veintiuna=21)
for n in range(31, 100, 10):
    VALUES[normalize(NUMBERS[n]).removesuffix("uno") + "una"] = n
    VALUES[normalize(NUMBERS[n]).removesuffix("uno") + "un"] = n
HUNDREDS = ("", "ciento", "doscientos", "trescientos", "cuatrocientos",
            "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos")


def cardinal(n):
    if n < 0 or n >= 10000:
        raise ValueError("Número fuera del curso")
    if n <= 100:
        return NUMBERS[n]
    divisor = 100 if n < 1000 else 1000
    q, r = divmod(n, divisor)
    prefix = HUNDREDS[q] if divisor == 100 else ("mil" if q == 1 else NUMBERS[q] + " mil")
    return prefix + (" " + cardinal(r) if r else "")


def euros(n):
    amount = cardinal(n)
    if amount.endswith("uno"):
        amount = amount[:-3] + ("ún" if amount.endswith("veintiuno") else "un")
    return amount + (" euro" if n == 1 else " euros")


def _counts(text, subject):
    """Recognize e.g. 'para treinta y dos'. Money, ages, dates and times are not head counts."""
    words = normalize(text).split()
    i = 0
    while i < len(words):
        start = i
        for width in (3, 1):
            if i + width > len(words):
                continue
            word = " ".join(words[i:i+width])
            n = int(word) if word.isdigit() and len(word) <= 3 else VALUES.get(word)
            if n is None:
                continue
            i += width
            following = words[i] if i < len(words) else ""
            previous = words[start-1] if start else ""
            if following in {"euro", "euros", "anos", "meses", "dias", "horas", "minutos", "noches", "de"}:
                break
            if previous in {"las", "el", "la", "hora", "dia", "mesa", "cuesta", "cuestan"}:
                break
            if n == 1 and word in ("un", "una") and following not in subject and following not in ("sola", "solo", "", "por", "gracias", "mas", "menos"):
                break
            if following in subject or following in ("mas","menos") or previous in {"para","somos","seremos","quiero","mejor","ahora","son","necesito","solo","eramos","quisiera","deme","final","perdon"} or \
               (not start and following in {"", "por", "gracias", "en", "cuanto", "cuantos", "y", "al", "porfavor"}):
                yield n
            break
        if start == i:
            i += 1


def count_people(scene, history):
    nouns = {"personas", "persona", "adulto", "adultos", "nino", "nina", "ninos", "ninas"}
    nouns |= {"entrada", "entradas", "billete", "billetes"} if scene == "entradas" else {"comensales", "menus"}
    count = None
    for utterance in history[1::2]:
        counts = list(_counts(utterance, nouns))
        if not counts:
            continue
        words = normalize(utterance)
        delta = re.search(r"\b(mas|menos)(?: por favor| gracias)?$", words)
        if delta and len(counts) == 1:
            if count is not None:
                updated = count + counts[0] * (1 if delta[1] == "mas" else -1)
                count = updated if 1 <= updated <= 100 else None
            continue
        if re.search(r"\b(mas|menos|otras|otros|cancelo|adicionales|faltan|extra)\b", words):
            # Leave arithmetic ambiguous without an explicit final count.
            if not re.search(r"\b(ahora|total|somos|seremos)\b", words):
                count = None
                continue
        if len(counts) > 1 and not re.search(r"\b(ahora|mejor|final|somos|seremos|total)\b", words):
            count = None
            continue
        count = counts[-1] if 1 <= counts[-1] <= 100 else None
    return count


@dataclass(frozen=True)
class Quote:
    unit: int
    count: int | None
    requested: bool
    per_person: bool

    @property
    def total(self):
        return self.unit * self.count if self.count else None

    @property
    def fact(self):
        if self.per_person or not self.total:
            return f"Son {euros(self.unit)} por persona.", f"Das sind {self.unit} Euro pro Person."
        return f"En total son {euros(self.total)}.", f"Das macht insgesamt {self.total} Euro."

    def note(self):
        given = f"El precio es {euros(self.unit)} por persona."
        if self.count:
            given += f" Son {self.count} personas. El importe total es {euros(self.total)} ({self.total} €)."
        else:
            given += " Falta confirmar la cantidad. No inventes un total."
        return given


def quote(scene, history):
    if scene not in ("entradas", "cuantos"):
        return None
    text = normalize(history[-1]) if history else ""
    price_question = bool(re.search(r"\b(cuanto(?! tiempo)|precio|importe|en total|cuesta|cuestan|kostet|kosten|insgesamt|wie viel|wieviel)\b", text))
    each = bool(re.search(r"\b(cada|por persona|por entrada|individual|una sola|pro person|pro karte|einzeln)\b", text))
    return Quote(PRICES[scene], count_people(scene, history), price_question, each)
