"""Deterministic PC coaching checks. No model, network, GPU or site credentials."""
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tutor"))
from course_reference import CARDS, NUMBERS, PRICES, SCENES, cardinal, count_people, euros, glossary, lookup, quote
from spanish import ROLES, answer, messages_for, revision


class CourseReferenceTests(unittest.TestCase):
    def test_reference(self):
        self.assertEqual(len(CARDS), 288)
        self.assertEqual(set(SCENES), set(ROLES) - {"libre", "profe"})
        for key, scene in SCENES.items():
            if key != "final":
                self.assertIn(scene["role"], ROLES[key])
        self.assertEqual(lookup("terraza", "para aquí o para llevar")[0], "Für hier oder zum Mitnehmen?")
        self.assertEqual(lookup("terraza", "Muy bien. Un café con leche y una tostada con tomate.")[0],
                         "Sehr gut. Einen Milchkaffee und einen Toast mit Tomate.")
        self.assertEqual(lookup("terraza", "Un café con leche, ¿para aquí o para llevar?")[0],
                         "Einen Milchkaffee. Für hier oder zum Mitnehmen?")
        self.assertEqual(lookup("terraza", "Un café con leche y un regalo especial.")[0], "")
        self.assertEqual(glossary(["¡Hola!", "Not a course card"]), {"¡Hola!":"Hallo!"})
        role, _, _ = messages_for({"scene":"profe", "words":["Buenos días.", "Not a course card"]})
        self.assertIn("Guten Morgen", role)
        self.assertIn(CARDS["Buenos días."]["rule"], role)
        self.assertNotIn("Not a course card", role)

    def test_tickets(self):
        self.assertEqual(PRICES["entradas"], 4)
        for i in range(1,101):
            for value in (str(i), NUMBERS[i]):
                with self.subTest(quantity=value):
                    q=quote("entradas", ["¿Cuántas?", value+" entradas, por favor. ¿Cuánto es?"])
                    self.assertTrue(q.requested)
                    self.assertEqual(q.total, i*4)
                    self.assertIn(euros(i*4), q.fact[0])
                    self.assertIn(str(i*4)+" Euro", q.fact[1])
        self.assertEqual(euros(1), "un euro")
        self.assertEqual(euros(21), "veintiún euros")
        self.assertEqual(euros(31), "treinta y un euros")
        self.assertEqual(cardinal(100), "cien")
        self.assertEqual(cardinal(144), "ciento cuarenta y cuatro")
        self.assertEqual(cardinal(1800), "mil ochocientos")

    def test_changes(self):
        turns = ["¿Cuántas?", "Tres, por favor.", "¿Algo más?", "Mejor cuatro.",
                 "¿De acuerdo?", "¿Cuánto es en total?"]
        q = quote("entradas", turns)
        self.assertEqual(q.fact, ("En total son dieciséis euros.", "Das macht insgesamt 16 Euro."))
        diners = ["¿Para cuántos?", "Para seis.", "¿Y ahora?", "Ahora somos ocho.",
                  "¿A las siete?", "Sí, a las siete. ¿Cuánto es en total?"]
        self.assertEqual(quote("cuantos", diners).total, 144)
        diners.extend(["Son ciento cuarenta y cuatro euros.", "¿Cuánto cuesta por persona?"])
        self.assertEqual(quote("cuantos", diners).fact[0], "Son dieciocho euros por persona.")
        self.assertIsNone(quote("libre", turns))
        self.assertFalse(quote("entradas", ["Hola", "¿Cuánto tiempo hay que esperar?"]).requested)

    def test_boundaries(self):
        for text, expected in (("Una entrada", 1), ("Una, por favor.",1), ("para veintiuna personas",21),
                               ("para treinta y dos personas", 32), ("dos entradas para las siete", 2),
                               ("Para el 8 de julio",None), ("Son doce euros", None),
                               ("Tengo una reserva",None), ("Dos adultos y tres niños", None),
                               ("101 entradas",None), ("Cero entradas",None)):
            with self.subTest(text=text):
                self.assertEqual(count_people("entradas", ["¿Cuántas?",text]), expected)
        self.assertEqual(count_people("entradas", ["dos", "tres entradas", "vale", "dos más"]), 5)
        self.assertEqual(count_people("cuantos", ["¿Cuántos?", "Somos seis", "vale", "uno menos, por favor"]), 5)
        self.assertIsNone(count_people("entradas", ["¿Cuántas?", "dos más"]))
        self.assertIsNone(count_people("entradas", ["¿Cuatro?", "No sé"]))
        self.assertEqual(quote("entradas", ["Hola","¿Cuánto cuesta?"]).fact[0], "Son cuatro euros por persona.")

    def test_prices_do_not_depend_on_the_model(self):
        class Miscalculates:
            choice = "gross"
            calls = 0
            def respond(self, messages, schema, temperature):
                self.calls += 1
                return dict(es="Son diez euros.", de="Das macht zehn Euro.", example="Diez euros.", tip="")
        model=Miscalculates()
        fields=answer(model,None,{"scene":"entradas","messages":["¿Cuántas entradas?", "Tres. ¿Cuánto es?"]})
        self.assertEqual(model.calls, 1)
        self.assertEqual(fields, dict(es="En total son doce euros.", de="Das macht insgesamt 12 Euro.", example="", tip=""))
        self.assertEqual(revision("un cafe por favor","Un café, por favor."), "")
        self.assertEqual(revision("tengo un reserva","Tengo una reserva."), "Tengo una reserva.")
        self.assertEqual(revision("somos 8","Somos 6."), "")
        self.assertEqual(revision("ahora somos ocho personas","Ahora somos seis personas."), "")

    def test_spoken_correction(self):
        class Model:
            choice="codex"
            def respond(self,messages,schema,temperature):
                return dict(es="¿Para cuántas noches?",de="Für wie viele Nächte?",example="",tip="")
        class Voice:
            def speak(self,text,level):
                return text
        request=dict(scene="libre",messages=["¡Hola!", "Tengo un reserva."])
        fields=answer(Model(),Voice(),request)
        self.assertIn("Tengo una reserva.",fields["tipAudio"])
        self.assertIn("weiblich",fields["why"])
        request["messages"][-1]="Tengo una reserva."
        self.assertNotIn("tipAudio",answer(Model(),Voice(),request))
        self.assertNotIn("tipAudio",answer(Model(),Voice(),dict(request, voice=False)))
        self.assertEqual(revision("agua sin gas por favor", "Agua con gas, por favor."),"")

    def test_invalid_requests(self):
        for data in ({"scene":"unknown"}, {"scene":"tren","messages":["odd"]},
                     {"scene":"plaza","messages":["too","long"]*8}, {"scene":"profe","words":{}}):
            with self.assertRaises(ValueError):
                messages_for(data)


if __name__ == "__main__":
    unittest.main()
