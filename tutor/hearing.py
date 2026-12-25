"""Reconcile a few acoustically confusable words in spontaneous speech.

Both independent audio-to-phone decoders must support the same alternative. No lesson
answer, model correction, previous turn or learner profile is an input to this module.
"""

import re
import unicodedata

VOWELS = {
    "ɐ": "a",
    "ɑ": "a",
    "æ": "a",
    "ɛ": "e",
    "e̞": "e",
    "ɔ": "o",
    "ʊ": "u",
    "β": "b",
    "v": "b",
    "ɾ": "r",
    "ŋ": "n",
    "ɡ": "g",
    "ð": "d",
}


def track(tokens):
    chars = []
    confidences = []
    for symbol, prob, *_ in tokens:
        key = re.sub("[ːʲˈˌ]", "", symbol)
        letter = VOWELS.get(key, key)
        chars.append(letter if len(letter) == 1 else "_")
        confidences.append(prob)
    return "".join(chars), confidences


def booking(tokens, limit):
    """Match vowels before nombre, including the usual coalesced a in 'reserva a'."""
    sounds, p = track(tokens)
    match = re.search(r"(?P<vowel>[ae])[ln]?nomb[rɹ]", sounds)
    if not match or len(re.findall(r"nomb", sounds)) != 1:
        return None
    i, j = match.span()
    if p[i] < limit or min(p[j - 5 : j - 2]) < limit:
        return None
    if i and not re.search(r"(?:reserba?|ba|^a)$", sounds[:i]):
        return None
    return "a" if match["vowel"] == "a" else "en"


def indefinite(tokens, limit):
    sounds, p = track(tokens)
    matches = list(re.finditer(r"un(?P<a>a?)r+[d]?es", sounds))
    if len(matches) != 1:
        return None
    m = matches[0]
    i = m.start()
    if min(p[i : i + 3]) < limit:
        return None
    return "una" if m["a"] else "un"


def verb_before_article(tokens, limit):
    # Whisper occasionally confuses these verbs at the very start of an utterance.
    # Require the onset and the following article. Keep singular and plural distinct.
    sounds, p = track(tokens)
    m = re.match(r"(tengo?|tenemos|metimos)(?=un)", sounds)
    if not m or min(p[:m.end() + 1]) < limit:
        return None
    return "tengo" if m[1] == "teng" else m[1]


def reconcile(text, report):
    if not report or not report.get("es") or not report.get("ctc"):
        return text
    value = unicodedata.normalize("NFC", text)
    for pattern, decoder in (
        (r"^(?:[¿¡])?(?P<word>tengo|tenemos|metimos)\s+(?=una?\b)", verb_before_article),
        (r"(?:(?<=\breserva\s)|^|(?<=^¿))(?P<word>en|a)\s*(?=nombre\b)", booking),
        (r"\b(?P<word>una?)\s+(?=reserva\b)", indefinite),
    ):
        m = re.search(pattern, value, re.IGNORECASE)
        if not m:
            continue
        one = decoder(report["es"], 66)
        two = decoder(report["ctc"], 48)
        if not one or one != two:
            continue
        word = one.capitalize() if m["word"][0].isupper() else one
        value = value[: m.start("word")] + word + " " + value[m.end() :]
    return value
