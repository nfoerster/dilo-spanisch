"""Deterministic oral-turn tests. No microphone, network or credentials."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tutor"))

from coaching import coach
from hearing import reconcile
from intent import command
from repairs import canonical, equivalent, local_fix, safe_revision, spoken
from roleplay import agenda, align, gloss
from transcribe import clean


class Model:
    choice = "codex"

    def __init__(self):
        self.calls = []
        self.fix = ""

    def respond(self, messages, schema, temperature=None):
        self.calls.append(messages[-1]["content"])
        if schema["required"] == ["de", "es"]:
            return {"de": "So bestellst du ein stilles Wasser.", "es": "Un agua sin gas, por favor."}
        return {
            "es": "¿Para cuántas personas?",
            "de": "Für wie viele Personen?",
            "example": "Para dos personas.",
            "fix": self.fix,
            "why": "Hier brauchst du den Plural.",
        }


class Voice:
    def speak_de(self, text):
        return "DE " + text

    def speak(self, text, level):
        return "ES " + text


class Round:
    def __init__(self, scene="mesa", style="repeat", mini=False):
        self.job = {
            "scene": scene,
            "level": "basic",
            "messages": [],
            "coaching": {"style": style, "mini": mini},
        }
        self.engine = Model()
        self.cue = {
            "es": "¿Tiene reserva?",
            "de": "Haben Sie reserviert?",
            "example": "Sí, tengo una reserva.",
        }
        self.job["messages"] = [self.cue["es"]]

    def turn(self, text, action=None):
        c = self.job["coaching"]
        c.update(translation=self.cue["de"], example=self.cue["example"], action=action)
        reply = coach(self.engine, Voice(), dict(self.job, messages=(self.job["messages"] + [text])[-14:]))
        c["practice"] = reply.get("practice")
        if reply.get("reset"):
            self.job.update(messages=[], scene=reply["scene"])
            c.update(step=0, digits=False)
        if reply.get("advance"):
            self.job["messages"].append(reply["accepted"])
            c["step"] = c.get("step", 0) + 1
        if reply.get("advance") or reply.get("reset"):
            self.cue = reply
            self.job["messages"].append(reply["es"])
        for key in ("number", "quiz", "digits"):
            if key in reply:
                c[key] = reply[key]
        return reply


class CoachingTests(unittest.TestCase):
    def test_booking(self):
        r = Round()
        x = r.turn("Tengo una reserva en nombre de Ana.")
        self.assertEqual(x["es"], "a nombre de Ana")
        self.assertEqual(x["tip"], "Tengo una reserva a nombre de Ana.")
        self.assertTrue(x["leadAudio"].startswith("DE "))
        self.assertTrue(x["audio"].startswith("ES "))
        self.assertIn("Reservierung", x["why"])
        self.assertFalse(r.engine.calls)
        x = r.turn("En nombre de Ana.")
        self.assertFalse(x.get("solved"))
        self.assertEqual(x["practice"]["tries"], 1)
        self.assertEqual(r.turn("Noch mal, ganz langsam.")["es"], "a nombre de Ana")
        self.assertIn("Auftrag", r.turn("Warum a und nicht en nombre de?")["lead"])
        x = r.turn("A nombre de Ana.")
        self.assertEqual(x["practice"]["stage"], "whole")
        self.assertFalse(r.engine.calls)
        x = r.turn("Tengo una reserva a nombre de Ana.")
        self.assertEqual(x["solved"], "booking")
        self.assertTrue(x["advance"])
        self.assertEqual(len(r.engine.calls), 1)
        self.assertIn("reserva a nombre", r.engine.calls[-1])
        self.assertNotIn("en nombre", r.engine.calls[-1])
        self.assertIn("cuántas", x["es"])

    def test_direct_repeat(self):
        r = Round()
        x = r.turn("Tengo un reserva para dos noches.")
        self.assertEqual(x["es"], "una reserva")
        self.assertIn("weiblich", x["why"])
        self.assertIn("Tengo una reserva", x["tipAudio"])
        x = r.turn("Sí, tengo una reserva para 2 noches.")
        self.assertEqual(x["solved"], "article")
        self.assertEqual(r.turn("Para tres personas.")["tip"], "")
        self.assertIn("Para tres personas", r.engine.calls[-1])
        self.assertNotIn("Para dos personas", r.engine.calls[-1])

    def test_repeat_and_rephrase(self):
        r = Round()
        r.turn("Tengo una reserva en nombre de Ana.")
        self.assertEqual(r.turn("A nombre de.")["practice"]["stage"], "whole")
        self.assertFalse(r.turn("Tengo una reserva en nombre de Ana.").get("advance"))
        self.assertEqual(r.turn("Tengo una reserva a nombre de Luis.")["solved"], "booking")
        self.assertIn("Luis", r.engine.calls[-1])
        r.turn("Una café.")
        self.assertFalse(r.turn("Weiter.")["attempt"])
        self.assertNotIn("Weiter", r.engine.calls[-1])

    def test_flow(self):
        r = Round(style="flow")
        x = r.turn("¿Dónde está la centro?")
        self.assertIn("el centro", x["tip"])
        self.assertTrue(x.get("advance"))
        self.assertNotIn("practice", x)
        self.assertIn("el centro", r.engine.calls[-1])

    def test_spoken_help(self):
        r = Round()
        self.assertTrue(r.turn("Was heißt das?")["translation"])
        self.assertTrue(r.turn("Langsamer, bitte.")["slow"])
        self.assertEqual(r.turn("Das habe ich nicht gesagt.", "undo")["es"], r.cue["es"])
        self.assertEqual(r.turn("Ein bisschen schwieriger.")["level"], "normal")
        self.assertEqual(r.turn("Ich habe das nicht verstanden.")["lead"], r.cue["de"])
        self.assertFalse(r.engine.calls)
        x = r.turn("Wie sage ich, ich möchte ein stilles Wasser?")
        self.assertEqual(x["practice"]["kind"], "example")
        x = r.turn("Quiero un agua sin gas.")
        self.assertTrue(x["advance"])
        self.assertNotIn("stilles Wasser", r.engine.calls[-1])
        self.assertEqual(r.turn("Stopp.")["stop"], "end")
        self.assertEqual(r.turn("Lass uns im Café üben.")["scene"], "terraza")
        self.assertEqual(r.turn("Noch mal ohne Hilfe.")["solo"], True)

    def test_numbers(self):
        r = Round()
        self.assertEqual(r.turn("Lass uns die Zahlen üben.")["es"], "Uno.")
        self.assertEqual(r.turn("Ocho.")["es"], "Uno.")
        for n in range(1, 11):
            x = r.turn(str(n))
            self.assertTrue(x["attempt"])
        self.assertTrue(x["hideAnswer"])
        self.assertFalse(x.get("audio"))
        self.assertEqual(x["de"], "Drei")
        self.assertFalse(r.turn("Hilfe.")["hideAnswer"])
        self.assertEqual(r.turn("Tres.")["de"], "Eins")
        self.assertFalse(r.engine.calls)

    def test_spoken_summary_and_resume(self):
        r = Round()
        r.turn("Tengo una reserva en nombre de Ana.")
        c = r.job["coaching"]
        c.update(review={"skill": "booking", "solved": False})
        x = r.turn("Wie war ich?")
        self.assertIn("Reservierung", x["leadAudio"])
        self.assertIn("noch etwas Übung", x["lead"])
        self.assertTrue(x["summary"])
        self.assertEqual(x["practice"]["stage"], "part")
        self.assertEqual(r.turn("Sag den ganzen Satz.")["practice"]["stage"], "whole")
        self.assertEqual(r.turn("Tengo una reserva a nombre de Ana.")["solved"], "booking")
        c["review"]["solved"] = True
        x = r.turn("Kann ich ein Feedback haben?")
        self.assertIn("geklappt", x["leadAudio"])
        self.assertFalse(x.get("attempt"))
        self.assertEqual(x["es"], r.cue["es"])
        self.assertTrue(r.turn("Para dos personas.")["advance"])
        r.turn("Lass uns die Zahlen üben.")
        self.assertEqual(r.turn("Weiter.")["es"], "Dos.")
        self.assertEqual(r.turn("Tres.")["es"], "Dos.")
        self.assertEqual(r.turn("Noch mal.")["practice"]["skill"], "digits")
        self.assertEqual(r.turn("Dos.")["solved"], "digits")

    def test_correct_phrases(self):
        for text in [
            "A nombre de María.",
            "¿Tiene una mesa tranquila?",
            "Un agua sin gas.",
            "Me llamo Carmen.",
            "La habitación es para tres.",
            "Me gusta el café.",
            "Hablo en nombre de la empresa.",
            "¿Cómo es el nombre del hotel?",
            "Una cerveza, por favor.",
            "Dos cafés.",
            "El agua está fría.",
            "Las aguas.",
        ]:
            with self.subTest(s=text):
                self.assertIsNone(local_fix(text, "mesa"))
                self.assertEqual(command(text), "")
        self.assertTrue(equivalent("¡Hola!", "Hola."))
        self.assertTrue(equivalent("Sí, para tres personas, por favor.", "Para 3 personas."))
        self.assertFalse(equivalent("en nombre de Eva", "a nombre de Eva"))
        self.assertNotEqual(spoken("año"), spoken("ano"))
        self.assertEqual(canonical("Una cerve… cerveza, por favor."), "una cerveza")

    def test_typical_errors(self):
        for text, part in [
            ("Mi llamo Ana.", "Me llamo"),
            ("Yo gusta bailar.", "Me gusta"),
            ("¿Dónde está la centro?", "el centro"),
            ("¿Dónde es el baño?", "Dónde está el baño"),
            ("Estoy de Alemania.", "Soy de Alemania"),
            ("Quiero una café.", "un café"),
            ("Me gustan viajar.", "Me gusta viajar"),
            ("Una mesa por tres.", "mesa para tres"),
            ("Para dos persona.", "dos personas"),
            ("Para llevo.", "Para llevar"),
        ]:
            with self.subTest(s=text):
                self.assertIn(part, local_fix(text, "libre").full)

    def test_model_cannot_rewrite_request(self):
        for a, b in [
            ("Quiero un té.", "Quiero un café."),
            ("Para tres.", "Para dos."),
            ("Quiero café con leche.", "Quiero café sin leche."),
            ("A nombre de Isa.", "A nombre de José."),
            ("A la derecha.", "A la izquierda."),
            ("¿Hablo español?", "Hablo español."),
            ("Un café.", "Un café, por favor."),
            ("Quiero una mesa.", "No quiero una mesa."),
            ("¿Cómo estás?", "¿Cómo estáis?"),
        ]:
            with self.subTest(a=a, b=b):
                self.assertIsNone(safe_revision(a, b, "Hier passt die andere Form."))
        r = Round()
        r.engine.fix = "Quiero unas manzanas."
        x = r.turn("Quiero unas manzana.")
        self.assertEqual(x["focus"], "form")
        self.assertEqual(x["practice"]["full"], r.engine.fix)

    def test_interrupt_resume_and_travel_grammar(self):
        r = Round()
        r.turn("Tengo un reserva para dos noches.")
        self.assertEqual(r.turn("Was heißt das?")["lead"], "Eine Reservierung.")
        self.assertEqual(r.turn("Pause.")["practice"]["stage"], "part")
        self.assertEqual(r.turn("Tengo una reserva para cuatro noches.")["solved"], "article")
        self.assertIn("para cuatro", r.engine.calls[-1])
        self.assertTrue(equivalent("veintitrés", "23"))
        self.assertEqual(local_fix("Voy a el centro.", "camino").full, "Voy al centro.")
        self.assertEqual(local_fix("Una mesa tranquilo.", "mesa").full, "Una mesa tranquila.")
        self.assertEqual(local_fix("Un café au lait.", "terraza").full, "Un café con leche.")
        self.assertIsNone(safe_revision("Quiero un café.", "Quisiera un café.", "Das ist höflicher."))
        self.assertIsNone(safe_revision("Tengo una reserva.", "Quiero una reserva.", "Das ist anders."))

    def test_acoustic_checks_work_both_ways(self):
        def heard(text, es, ctc=None, score=96):
            return reconcile(
                text, {"es": [[x, score] for x in es], "ctc": [[x, score, 0] for x in ctc or es]}
            )

        yes = "tengounareseɾbanombɾedeana"
        no = "tengounareseɾbaennombɾedeana"
        a = "Tengo una reserva a nombre de Ana."
        en = "Tengo una reserva en nombre de Ana."
        self.assertEqual(heard(en, yes, "teŋɡunɐreserβaanombɾeðeana"), a)
        self.assertEqual(heard(a, no), en)
        self.assertEqual(heard(en, yes, no), en)
        self.assertEqual(heard(en, yes, score=36), en)
        self.assertEqual(heard("Anombre de Alba.", "alnombɾedealba", "anombɾeðealba"), "A nombre de Alba.")
        self.assertEqual(heard("Tengo un reserva.", "tengounareserba"), "Tengo una reserva.")
        self.assertEqual(heard("Tengo una reserva.", "tengounreserba"), "Tengo un reserva.")
        self.assertEqual(heard("Hablo en nombre de Ana.", yes), "Hablo en nombre de Ana.")
        self.assertEqual(heard("Metimos una reserva.", yes, "teŋɡunareserba"), "Tengo una reserva.")
        self.assertEqual(heard("Tengo una reserva.", "tenemosunareserba"), "Tenemos una reserva.")
        self.assertEqual(heard("¿Tenemos un billete?", "metimosunbijete"), "¿Metimos un billete?")
        self.assertEqual(heard("Metimos una reserva.", yes, "metimosunareserba"), "Metimos una reserva.")
        self.assertEqual(heard("Metimos una reserva.", yes, score=40), "Metimos una reserva.")
        self.assertEqual(heard("Tengo un café.", "tangounkafe"), "Tengo un café.")

    def test_parties_and_roles(self):
        lines = [
            "¿Tiene reserva?",
            "Sí, tengo una reserva.",
            "¿A nombre de quién?",
            "A nombre de Mia.",
            "¿Para cuántas personas?",
            "Para tres personas.",
        ]
        self.assertIn("SHOW", agenda("mesa", lines))
        self.assertIn("beber", align("mesa", lines, "Bien. ¿Dónde está la mesa?"))
        self.assertIn("Tisch", gloss("¿Para cuántas personas es la mesa?"))
        self.assertIn("una bollería", align("terraza", [], "¿Quiere un bollería?"))
        self.assertEqual(align("mesa", lines, "Siganme. ¿Qué os apetece beber?"), "Síganme. ¿Qué les apetece beber?")
        self.assertEqual(align("checkin", [], "¿Desayuno?"), "¿Desea desayunar en el hotel?")
        self.assertIn("to go", agenda("terraza", ["¿Qué le pongo?", "Un café."]))

    def test_learner_can_speak_naturally(self):
        for phrase, want in [
            ("Ich versteh’s nicht.", "translate"),
            ("Kannst du mir sagen, was das heißt?", "translate"),
            ("Ich weiß es nicht mehr.", "hint"),
            ("Was kann ich jetzt sagen?", "hint"),
            ("Na gut, machen wir Schluss heute.", "end"),
            ("Können wir noch eine Mini-Runde machen?", "again"),
            ("Lass uns das nochmal wiederholen.", "again"),
            ("Ich möchte eine Rechnung.", "say"),
            ("Ein bisschen tiefgründiger.", "harder"),
            ("Lass uns nochmal das Café machen.", "switch-terraza"),
            ("Einfacher bitte", "easier"),
            ("Falsch verstanden.", "undo"),
            ("No entiendo.", "translate"),
            ("¿Otra vez, por favor?", "repeat"),
            ("¿Puede hablar más despacio?", "slow"),
            ("Was ist der Unterschied zwischen un und una?", "ask"),
        ]:
            with self.subTest(s=phrase):
                self.assertEqual(command(phrase), want)
        r = Round()
        r.turn("Lass uns die Zahlen üben.")
        self.assertEqual(r.turn("Uno, dos, tres.")["es"], "Cuatro.")
        self.assertEqual(r.turn("Cuatro, cinco, ocho.")["es"], "Seis.")
        x = Round()
        x.turn("Tengo una reserva en nombre de Pilar.")
        x.turn("En nombre de Pilar.")
        self.assertEqual(x.turn("En nombre de Pilar.")["es"], "a nombre de")

    def test_mini_and_privacy(self):
        r = Round(mini=True)
        for i in range(5):
            self.assertEqual(bool(r.turn("Sí, por favor.").get("finish")), i == 4)
        self.assertIn("ohne Hilfe", r.turn("Gracias.")["closingAudio"])
        x = coach(Model(), Voice(), {"scene": "libre", "voice": False, "messages": [], "coaching": {}})
        self.assertFalse(any("audio" in k.lower() for k in x))
        self.assertRaises(ValueError, coach, Model(), None, {"scene": "bad", "coaching": {}})
        self.assertRaises(
            ValueError, coach, Model(), None, {"scene": "libre", "messages": ["Bad"], "coaching": {}}
        )
        self.assertEqual(clean("[silencio]"), "")


if __name__ == "__main__":
    unittest.main()
