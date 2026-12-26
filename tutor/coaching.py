"""A stateless oral tutor. The browser owns one short, ephemeral conversation and the retry state."""

from __future__ import annotations

import re

from adaptive import plan_for, switch_job

from conversation import ask_teacher, clean, next_turn, suggestion, translation_of
from course_reference import NUMBERS, glossary, normalize
from intent import command
from repairs import Repair, canonical, equivalent, local_fix, spoken, strip_fillers
from spanish import ROLES, messages_for
from transfers import active_situation, exact_answer, followup

SKILLS = {"booking", "article", "verb", "quantity", "takeaway", "intro", "place", "form", "digits", "example"}
LEVELS = ("basic", "normal", "plus")
ACTIONS = {
    "hint",
    "repeat",
    "slow",
    "translate",
    "skip",
    "change",
    "again",
    "solo",
    "continue",
    "whole",
    "summary",
    "undo",
}


def bounded(n, maximum=100):
    return min(n, maximum) if type(n) == int and n >= 0 else 0


def read_practice(p):
    if not isinstance(p, dict) or not p.get("full"):
        return None
    if (
        p.get("kind") not in {"fix", "example", "number"}
        or p.get("stage") not in {"part", "whole"}
        or p.get("skill") not in SKILLS
    ):
        raise ValueError("Übungszustand")
    return {
        "full": clean(p["full"], 260),
        "piece": clean(p.get("piece"), 160),
        "why": clean(p.get("why"), 180),
        "skill": p["skill"],
        "stage": p["stage"],
        "kind": p["kind"],
        "tries": bounded(p.get("tries"), 9),
    }


def exercise(p, lead="", *, attempt=False, slow=True, first=False, original=""):
    cut = p["stage"] == "part" and p["piece"]
    target = p["piece"] if cut else p["full"]
    if not lead:
        lead = p["why"] if first else "Noch einmal in Ruhe."
        lead += " Sag erst diesen Teil." if cut else " Jetzt du."
    return {
        "kind": "practice",
        "es": target,
        "lead": lead.strip(),
        "tip": p["full"] if p["kind"] == "fix" else "",
        "why": p["why"],
        "practice": p,
        "attempt": attempt,
        "slow": slow,
        "original": original,
        "focus": p["skill"] if first and p["kind"] == "fix" else "",
    }


def aside(cue, lead="", *, es=None, **extra):
    return dict(
        kind="aside",
        es=es or cue["es"],
        de=cue["de"] if not es or es == cue["es"] else "",
        example=cue["example"],
        lead=lead,
        **extra,
    )


def digits_activity(pos=0, quiz=False):
    # A short oral warm-up. First repeat, then recall the same set unaided, one cue at a time.
    order = (1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
    if quiz:
        order = (3, 1, 5, 2, 4, 8, 6, 10, 7, 9)
    n = order[pos]
    name = ("null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn")[n]
    return {
        "kind": "number",
        "es": NUMBERS[n].capitalize() + ".",
        "de": name.capitalize(),
        "example": "",
        "number": pos,
        "quiz": quiz,
        "lead": ("Jetzt ohne Vorsagen. " if quiz and not pos else "")
        + ("Wie sagst du " + name + "?" if quiz else "Sprich die Zahl nach." if not pos else ""),
        "hideAnswer": quiz,
        "scene": "cuantos",
        "digits": True,
    }


def number_next(c, incoming, intent, p):
    pos = bounded(c.get("number"), 9)
    quiz = c.get("quiz") is True
    row = digits_activity(pos, quiz)
    expected = row["es"]
    if intent == "continue":
        intent = "skip"
    if intent == "solo":
        return digits_activity(0, True)
    if intent == "again":
        return digits_activity(0, quiz or c.get("solo") is True)
    if intent in {"hint", "repeat", "slow", "translate", "whole"}:
        row.update(lead="Sprich die Zahl nach.", hideAnswer=False, slow=True)
        if p:
            row["practice"] = p
        return row
    # Let learners say several consecutive numbers in a single breath.
    words = spoken(incoming).replace(" y ", " ").split()
    if not quiz and len(words) > 1:
        wanted = [spoken(NUMBERS[i]) for i in range(pos + 1, 11)]
        if wanted[: len(words)] == words:
            pos += len(words) - 1
            expected = incoming
        else:
            for got, want in zip(words, wanted, strict=False):
                if got != want:
                    break
                pos += 1
            pos = min(pos, 9)
            row = digits_activity(pos, quiz)
            expected = row["es"]
    if intent != "skip" and not equivalent(incoming, expected):
        row.update(
            hideAnswer=False,
            attempt=True,
            lead="Hör noch einmal hin. Jetzt du.",
            slow=True,
            practice=Repair(expected, expected, "", "digits", "number").state(),
            focus="digits",
        )
        return row
    if pos == 9 and quiz:
        row.update(
            lead="Das waren alle zehn Zahlen. Du kannst direkt wiederholen.",
            hideAnswer=True,
            finish=True,
            attempt=intent != "skip",
            digits=True,
            solved="digits" if p and not intent else "",
        )
        return row
    row = digits_activity((pos + 1) % 10, quiz or pos == 9)
    row.update(attempt=intent != "skip", solved="digits" if p and not intent else "")
    return row


def valid_alternative(p, text):
    # A learner may deliver a longer, equally valid answer or change a name or count.
    # Require the key construction. Never pass an incorrect repeat by edit distance.
    s, goal = canonical(text), canonical(p["full"])
    if not s or local_fix(text, "libre"):
        return False
    if p["skill"] == "booking":
        return "a nombre de " in s and ("reserva" in s or "reserva" not in goal)
    if p["skill"] == "quantity" and "personas" in goal:
        return bool(
            re.search(
                r"\b(?:para |somos )?(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) personas\b", s
            )
        )
    if p["kind"] == "example":
        return True
    part = canonical(p["piece"])
    if len(part.split()) > 1 and part != s and " " + part + " " in " " + s + " ":
        return True
    return len(goal.split()) >= 2 and " " + goal + " " in " " + s + " "


def retry(p, text, intent):
    """Return a displayed step, or a full phrase to continue with and whether the learner supplied it."""
    if intent == "whole":
        return exercise({**p, "stage": "whole"}, "Jetzt den ganzen Satz."), None
    if intent == "skip":
        return None, p["full"]
    if equivalent(text, p["full"]) or valid_alternative(p, text):
        return None, text
    target = p["piece"]
    if (
        target
        and target != p["full"]
        and (
            equivalent(text, target)
            or p["skill"] == "booking"
            and re.fullmatch(r"a nombre de(?: [a-zñ]+){0,3}", canonical(text))
        )
    ):
        full = p["full"]
        if p["skill"] == "booking" and len(canonical(text).split()) > 3:
            name = re.split(r"\bnombre\s+de\s+", strip_fillers(text), flags=re.IGNORECASE)[-1]
            full = re.sub(
                r"\ba nombre de \w+", lambda m: "a nombre de " + name, full, count=1, flags=re.IGNORECASE
            )
        row = exercise(
            {**p, "stage": "whole", "tries": 0, "full": full},
            "Das passt. Jetzt den ganzen Satz.",
            attempt=True,
            slow=False,
        )
        row["partial"] = True
        return row, None
    tries = min(p["tries"] + 1, 9)
    lead = "Ich habe die Stelle noch nicht klar gehört. Probier es noch einmal."
    if p["skill"] == "booking" and "en nombre" in spoken(text):
        lead = "Ich habe wieder „en“ gehört. Starte die Wendung mit „a“."
    elif p["skill"] == "article" and local_fix(text, "libre"):
        lead = p["why"] + " Versuch es noch einmal."
    if tries >= 2:
        lead = "Wir machen es langsam. Du kannst auch „weiter“ sagen."
        if p["skill"] == "booking":
            p = {**p, "stage": "part", "piece": "a nombre de"}
            lead = "Wir lassen den Namen kurz weg. Sag nur die drei Wörter."
        elif p["piece"] != p["full"]:
            p = {**p, "stage": "part"}
    return exercise({**p, "tries": tries}, lead, attempt=True, original=text), None


REVIEW_NAMES = {
    "booking": "Die Wendung für die Reservierung",
    "article": "Der Artikel",
    "verb": "Die Verbform",
    "quantity": "Die Mengenangabe",
    "takeaway": "Die Bestellung zum Mitnehmen",
    "intro": "Deine Vorstellung",
    "place": "Die Frage nach dem Weg",
    "form": "Der Satzbau",
    "sound": "Die Aussprache",
}


def review_comment(c, row):
    # Only a skill label and the outcome are needed. The browser can replay its own example.
    point = c.get("review")
    skill = point.get("skill") if isinstance(point, dict) else None
    solved = bool(skill and point.get("solved") is True)
    if row.get("solved"):
        skill, solved = row["solved"], True
    elif row.get("focus"):
        skill, solved = row["focus"], False
    if isinstance(skill, str) and skill in REVIEW_NAMES:
        ending = " hat nach dem Üben geklappt." if solved else " braucht noch etwas Übung."
        return REVIEW_NAMES[skill] + ending
    if row.get("finish"):
        return "Du hast die Runde geschafft. Probier es noch einmal ohne Hilfe."
    if not bounded(c.get("step")):
        return "Wir fangen gerade erst an. Probier eine kurze Antwort."
    return "Bisher habe ich keinen eindeutigen Fehler gehört. Wir können weiterreden."


def route_help(engine, current, cue, p, intent, incoming, history):
    if intent in ("end", "pause"):
        return aside(cue, "", stop=intent, practice=p)
    if intent in ("repeat", "slow", "translate", "hint", "change", "summary", "continue", "solo", "undo"):
        if intent == "summary":
            c = current["coaching"]
            if c.get("digits"):
                return aside(cue, "Wir üben die Zahlen. Sag einfach weiter oder frag nach einem Beispiel.",
                             summary=True, practice=p, hideAnswer=bool(c.get("quiz")))
            target = (p["piece"] if p["stage"] == "part" else p["full"]) if p else None
            return aside(cue, review_comment(c, {}), es=target, summary=True, practice=p)
        if p and intent not in ("change", "undo"):
            if intent == "translate":
                target = p["piece"] if p["stage"] == "part" else p["full"]
                de = translation_of(engine, current["scene"], target)
                return aside(cue, de, es=target, practice=p, teacher=True, slow=True)
            why = (p["why"] or "Wir üben diesen Ausdruck.") if intent == "hint" else "Noch einmal."
            return exercise(p, why + " Jetzt du.")
        if intent == "hint":
            example = cue["example"] or suggestion(current["scene"], cue["es"], history)
            if example:
                return exercise(
                    Repair(example, example, "Eine mögliche Antwort.", "example", "example").state(),
                    "Du kannst zum Beispiel so antworten. Probier es aus.",
                )
            intent = "translate"
        if intent == "translate":
            de = cue["de"] or translation_of(engine, current["scene"], cue["es"])
            if de:
                return aside(cue, de, translation=True, slow=True)
            intent = "ask"
        else:
            intro = {
                "change": "Antworte einfach mit deinen eigenen Worten.",
                "undo": "Alles klar. Sag es bitte noch einmal.",
                "solo": "Gut. Jetzt ohne Hilfe.",
                "continue": "Machen wir weiter.",
            }.get(intent, "")
            return aside(cue, intro, slow=intent == "slow", solo=intent == "solo", undo=intent == "undo")
    if intent in ("ask", "say"):
        de, es = ask_teacher(engine, current["scene"], cue, incoming, p)
        if intent == "say" and not p:
            state = Repair(es, es, "Eine mögliche Formulierung.", "example", "example").state()
            return exercise(state, "So kannst du es sagen. Probier es gleich aus.")
        return aside(cue, de, es=es, slow=True, practice=p, teacher=True)
    return None


MISSIONS = {
    "mesa": "Du hast einen Tisch reserviert. Begrüße die Kellnerin und nenne deine Reservierung.",
    "terraza": "Bestell im Café ein Getränk. Entscheide selbst, ob du es mitnimmst.",
    "camino": "Frag nach dem Weg ins Stadtzentrum.",
    "checkin": "Du bist im Hotel. Sag, dass du für zwei Nächte reserviert hast.",
    "plaza": "Stell dich vor und erzähl etwas über dich.",
    "tranquila": "Frag nach einem ruhigen Tisch und bestell etwas zu trinken.",
    "cuantos": "Ändere die Zahl der Gäste bei deiner Reservierung.",
}
REMINDERS = {
    "article": "Bestell einen Kaffee und ein Bier. Achte auf die beiden Artikel.",
    "verb": "Erzähl, was du gern machst. Denk an die Verbform.",
    "place": "Frag noch einmal nach dem Weg ins Zentrum.",
    "quantity": "Sag, für wie viele Personen du einen Tisch brauchst. Denk an die Mehrzahl.",
    "takeaway": "Bestell im Café etwas zum Mitnehmen.",
    "intro": "Üb noch einmal, dich vorzustellen.",
    "digits": "Sag, für wie viele Personen der Tisch sein soll.",
}


def opening(engine, job, mini, lead="", focus=""):
    start = dict(job, messages=[])
    plan = plan_for(start)
    if mini and focus == "booking" and job["scene"] in ("mesa", "checkin"):
        # A spaced reminder contains no name or text from a previous session.
        row = {
            "es": "Buenas tardes. ¿Tiene una reserva?",
            "de": "Guten Tag. Haben Sie reserviert?",
            "example": "Sí, a nombre de Ana.",
            "tip": "",
        }
        lead = lead or "Wiederholen wir kurz die Reservierung. Sag auch, auf welchen Namen."
    elif plan and plan["mission"]:
        # A reviewed starting line makes distinct situations reliable even on the small
        # local model. Subsequent exchanges are generated from the actual conversation.
        mission = plan["mission"]
        row = {k: mission[k] for k in ("es", "de", "example")}
        row["tip"] = ""
        lead = lead or REMINDERS.get(focus) or mission["goal"]
    elif plan and job["scene"] == "profe" and (cards := glossary(job.get("words", []))):
        # Give the learner a chance to retrieve the selected expression before
        # modelling it. The example stays behind the normal help action.
        target, meaning = next(iter(cards.items()))
        row = dict(es="¿Cómo se dice en español?", de="Wie sagt man das auf Spanisch?",
                   example=target, tip="")
        lead = (lead + " " if lead else "") + "Sag auf Spanisch „" + meaning + "“"
    else:
        row, _ = next_turn(engine, start, mini=mini)
    if mini and not lead:
        lead = REMINDERS.get(focus) or MISSIONS.get(job["scene"], "")
    return dict(row, kind="scene", reset=True, scene=job["scene"], lead=lead)


def respond(engine, job):
    _, history, _ = messages_for(job)  # validate all user-supplied course and dialogue data first
    c = job.get("coaching")
    if not isinstance(c, dict) or c.get("style", "repeat") not in ("flow", "repeat"):
        raise ValueError("Gespräch")
    scene = job["scene"]
    mini = c.get("mini") is True
    repeat = c.get("style") != "flow"
    if not history:
        if c.get("digits") is True:
            return dict(digits_activity(), reset=True)
        return opening(engine, job, mini, focus=c.get("focus"))
    incoming = history[-1]
    prior = history[-2]
    cue = {"es": prior, "de": clean(c.get("translation"), 230), "example": clean(c.get("example"), 160)}
    p = read_practice(c.get("practice"))
    intent = (
        c.get("action")
        if c.get("action") in ACTIONS
        else command(incoming, job.get("heardLanguage"), bool(p))
    )
    # A card may explicitly ask for "No entiendo" or "Más despacio, por favor".
    # Only the requested course answer overrides a spoken help command. Leave
    # German help, button actions and stop/pause available on every turn.
    plan = plan_for(job) if scene == "profe" else None
    recall = False
    if (scene == "profe" and len(history) == 2 and not p and not c.get("action")
            and prior == "¿Cómo se dice en español?" and plan):
        target = next(iter(glossary(job.get("words", []))), "")
        recall = exact_answer(incoming, target)
        if recall and intent in {"repeat","slow","translate"}:
            intent = ""
    if (plan and active_situation(job,history) and not p and not c.get("action")
            and intent in {"repeat","slow","translate"} and normalize(cue["example"]) == normalize(incoming)):
        intent = ""
    if p and not c.get("action") and intent in {"repeat","slow","translate"}:
        if normalize(incoming) == normalize(p["full"]):
            intent = ""
    # Clarifying in Spanish is itself the task here. German help stays available.
    if scene == "despacio" and not p and not c.get("action") and intent in {"repeat","slow","translate"}:
        if re.search(r"\b(despacio|repetirlo|repetir|otra vez|entiendo|repite)\b", normalize(incoming)):
            intent = ""
    if intent.startswith("switch-") or intent == "again" and not c.get("digits"):
        next_scene = intent[7:] if intent.startswith("switch-") else scene
        if next_scene == "digits":
            return dict(digits_activity(), reset=True)
        if next_scene not in ROLES:
            raise ValueError("Situation")
        solo = intent == "again" and ("ohne" in normalize(incoming) or c.get("solo") is True)
        follow = switch_job(job, next_scene) if next_scene != scene or c.get("digits") else job
        row = opening(
            engine,
            follow,
            mini,
            "Versuchen wir es ohne Hilfe."
            if solo
            else "" if plan_for(follow) else "Los geht’s."
            if next_scene != scene
            else "Noch einmal von vorn.",
        )
        return dict(row, solo=solo, level=follow.get("level", "basic"))
    if intent in {"harder", "easier"}:
        i = LEVELS.index(job["level"]) if job.get("level") in LEVELS else 0
        j = max(0, min(i + (1 if intent == "harder" else -1), len(LEVELS) - 1))
        lead = "Ich mache es etwas schwieriger." if intent == "harder" else "Wir machen es einfacher."
        if i == j:
            lead = "Wir sind schon auf der höchsten Stufe." if j else "Ich spreche den Satz ganz langsam."
        return aside(
            cue,
            lead,
            es=(p["piece"] if p["stage"] == "part" else p["full"]) if p else None,
            level=LEVELS[j],
            practice=p,
            slow=intent == "easier",
        )
    if c.get("digits") is True and intent not in {"end", "pause", "ask", "say", "summary", "undo"}:
        return number_next(c, incoming, intent, p)
    help_row = route_help(engine, job, cue, p, intent, incoming, history)
    if help_row is not None:
        if intent in {"hint", "translate", "say", "change", "ask"}:
            help_row["support"] = True
        return help_row

    accepted = incoming
    solved = ""
    guided = False
    if p:
        step, accepted = retry(p, incoming, intent)
        if step:
            return step
        guided = p["kind"] == "example"
        if intent != "skip" and not guided:
            solved = p["skill"]
    # A self-correction such as "una cerve… cerveza" is not a second order.
    cleaned = strip_fillers(accepted)
    if cleaned and spoken(accepted) != spoken(cleaned):
        accepted = cleaned
    repair = local_fix(accepted, scene, prior)
    if repair and repeat and intent != "skip":
        return exercise(repair.state(), first=True, attempt=True, original=accepted)
    if repair:
        accepted = repair.full
    # Only the learner's final, meaningful response becomes the next scene turn.
    checked = (
        not recall and not repair and not solved and intent != "skip" and (not guided or not equivalent(accepted, p["full"]))
    )
    finish = mini and bounded(c.get("step")) >= 4 and not c.get("extended")
    context = dict(job, messages=history[:-1] + [accepted])
    if (repair or p) and plan_for(job) and c["plan"].get("auto") is True:
        context["level"] = "basic"
        context["coaching"] = {**c, "plan": {**c["plan"], "assisted": True, "simplify": True, "challenge": False}}
    if recall and not finish and not repair:
        row, ai_repair = followup(job, plan, target), None
    else:
        row, ai_repair = next_turn(engine, context, check=checked, mini=mini, finish=finish)
    if ai_repair and repeat:
        return exercise(ai_repair.state(), first=True, attempt=True, original=accepted)
    repair = repair or ai_repair
    row.update(
        kind="scene", advance=True, accepted=accepted, attempt=intent != "skip", solved=solved, finish=finish
    )
    if scene == "profe" and normalize(accepted) and (" " + normalize(accepted) + " ") in (" " + normalize(prior) + " "):
        row["modelled"] = True
    if solved:
        row["lead"] = "Genau, so passt es."
    if intent == "skip":
        row["lead"] = "Wir machen weiter."
    if repair and not repeat:
        row.update(
            lead=repair.why,
            why=repair.why,
            tip=repair.full,
            original=incoming,
            focus=repair.skill,
            accepted=repair.full,
        )
    return row


def add_voice(row, voice, level):
    if not voice or row.get("stop"):
        return
    # MP3s are ephemeral. Prioritize the spoken prompt and German explanation
    # within the encrypted relay budget, then a full correction or optional example.
    fields = [
        ("audio", row["es"], "slow" if row.get("slow") else level),
        ("leadAudio", row.get("lead"), "de"),
        ("closingAudio", row.get("closing"), "de"),
        ("tipAudio", row.get("tip"), "basic"),
        ("exampleAudio", row.get("example"), "basic"),
    ]
    remaining = 146000
    for key, text, pace in fields:
        if not text or key == "audio" and row.get("hideAnswer"):
            continue
        if key == "tipAudio" and text == row["es"] and row.get("audio"):
            continue
        try:
            data = voice.speak_de(text) if pace == "de" else voice.speak(text, pace)
            if data and len(data) <= remaining:
                row[key] = data
                remaining -= len(data)
        except (ValueError, RuntimeError, TypeError, OSError, AttributeError):
            continue


def coach(engine, voice, job):
    row = respond(engine, job)
    if row.get("support") and plan_for(job) and job["coaching"]["plan"].get("auto") is True:
        row["slow"] = True
    if row.get("finish") and row["kind"] == "scene":
        row["closing"] = review_comment(job["coaching"], row)
    if job.get("voice", True):
        add_voice(row, voice, row.get("level", job.get("level", "basic")))
    return row
