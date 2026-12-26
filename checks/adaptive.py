"""Adaptive dialogue contracts, no server, learner history or personal speech."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root / "tutor"))
from adaptive import guide_for, plan_for
from coaching import coach
from course_reference import COURSE, CARDS, normalize
from intent import command
from roleplay import align, adapt_line
from challenges import OPTIONS, reviewed, appropriate
from spanish import ROLES
from transfers import APPLICATIONS, exact_answer, active_situation, train_clarification
import transcribe


class Model:
    choice = "codex"
    def __init__(self):
        self.prompts = []

    def respond(self, messages, schema, temperature=None):
        self.prompts.append(messages[0]["content"])
        return dict(es="¿A qué hora?", de="Um wie viel Uhr?", example="A las siete.", fix="", why="")


def job(scene="bici", variant=0, level="basic", **options):
    ref = COURSE["missions"].get(scene, [{}])
    target = ref[variant].get("target","Hola")
    return dict(scene=scene, level=level, messages=[], voice=False, words=[target],
                coaching=dict(style="repeat", plan=dict(scene=scene, variant=variant, auto=True, **options)))


class Check(unittest.TestCase):
    def test_openings(self):
        model=Model()
        self.assertEqual(set(OPTIONS), set(COURSE["missions"]))
        self.assertEqual(set(COURSE["missions"]), set(ROLES)-{"profe"})
        for scene, choices in COURSE["missions"].items():
            self.assertEqual(len(choices),3)
            for i,mission in enumerate(choices):
                proposed=reviewed(scene,i,"¿Algo más?")
                self.assertEqual(proposed["es"].count("?"),1)
                self.assertTrue(proposed["de"] and proposed["example"])
                self.assertIsNone(reviewed(scene,i,proposed["es"]),scene+str(i))
                for level in ("basic","normal","plus"):
                    j=job(scene,i,level)
                    row=coach(model,None,j)
                    self.assertTrue(row["reset"])
                    self.assertEqual(row["scene"],scene)
                    self.assertEqual(row["lead"],mission["goal"])
                    self.assertEqual(row["example"],mission["example"])
                    self.assertIn(mission["target"],CARDS)
                    self.assertEqual(row["es"],mission["es"])
                    self.assertEqual(row["de"],mission["de"])
                    self.assertNotIn("challenge",row)
                    self.assertNotIn("attempt",row)
                self.assertIn("ONE short phrase",guide_for(job(scene,i),[]))
                surprise=job(scene,i,"plus",challenge=True)
                self.assertIn(mission["challenge"],guide_for(surprise,["hola","hola"]))
                self.assertNotIn(mission["challenge"],guide_for(surprise,[],True))
        self.assertEqual(model.prompts,[])

    def test_lesson_retrieval(self):
        model = Model()
        for lesson in COURSE["lessons"]:
            for index, (spanish, german) in enumerate(lesson["cards"].items()):
                j = job("profe")
                j["coaching"]["plan"]["variant"] = index
                j["words"] = [spanish] + [k for k in lesson["cards"] if k != spanish]
                row = coach(model, None, j)
                self.assertEqual(row["es"], "¿Cómo se dice en español?")
                self.assertIn(german, row["lead"])
                self.assertEqual(row["example"], spanish)
                self.assertFalse(row.get("attempt"))
        self.assertEqual(model.prompts, [])

    def test_exact_answers_include_requests_for_help(self):
        model = Model()
        for lesson in COURSE["lessons"]:
            for index, spanish in enumerate(lesson["cards"]):
                j = job("profe")
                j["coaching"]["plan"]["variant"] = index
                j["words"] = [spanish] + [k for k in lesson["cards"] if k != spanish]
                cue = coach(model,None,j)
                j["coaching"].update(example=cue["example"],translation=cue["de"])
                j["messages"] = [cue["es"],spanish]
                row = coach(model,None,j)
                self.assertTrue(row.get("advance") and row.get("attempt"),spanish)
                self.assertFalse(row.get("support") or row.get("modelled") or row.get("tip"),spanish)
        j = job("profe")
        for target, incoming, action in [("¡Hola!","No entiendo.",""),("No entiendo.","Was heißt das?",""),
                                         ("No entiendo.","No entiendo.","translate")]:
            j["words"]=[target]
            cue=coach(model,None,j)
            j["messages"]=[cue["es"],incoming]
            j["coaching"].update(example=cue["example"],translation=cue["de"],action=action)
            self.assertTrue(coach(model,None,j)["support"])
            j["messages"]=[]

    def test_use_recalled_words_in_context(self):
        model = Model()
        self.assertEqual(set(APPLICATIONS), {lesson["id"] for lesson in COURSE["lessons"]})
        used = set()
        for lesson in COURSE["lessons"]:
            self.assertEqual(len(lesson["practice"]), 2)
            for index, target in enumerate(lesson["cards"]):
                j = job("profe")
                j["coaching"]["plan"]["variant"] = index
                j["words"] = [target] + [k for k in lesson["cards"] if k != target]
                cue = coach(model,None,j)
                j["messages"] = [cue["es"],target]
                for level in ("basic","normal","plus"):
                    j["level"] = level
                    reply = coach(model,None,j)
                    self.assertTrue(reply["lead"].startswith("Richtig."),target)
                    self.assertTrue(reply["es"] and reply["example"] and reply["de"])
                    self.assertLessEqual(len(reply["es"]),160)
                    self.assertNotRegex(reply["es"],r"pasaporte|teléfono|correo electrónico")
                    self.assertTrue(active_situation(j,[*j["messages"],reply["es"],reply["example"]]))
                    extension = APPLICATIONS[lesson["id"]]
                    if reply["es"] == extension[1]:
                        self.assertEqual(level,"plus")
                        used.add(lesson["id"])
                    elif level == "basic":
                        self.assertNotEqual(normalize(target),normalize(reply["example"]))
                    if target == "ocho":
                        self.assertIn("8 Fahrkarten",reply["lead"])
                        self.assertIn("Ocho billetes",reply["example"])
                j["coaching"]["plan"]["assisted"] = True
                self.assertNotEqual(coach(model,None,j)["es"],APPLICATIONS[lesson["id"]][1])
        self.assertEqual(used, set(APPLICATIONS))
        self.assertFalse(model.prompts)
        self.assertTrue(exact_answer("8","ocho"))
        self.assertFalse(exact_answer("7","ocho"))
        self.assertFalse(exact_answer("8","Son diez euros."))
        j = job("profe")
        j["words"] = ["ocho"]
        j["messages"] = ["¿Cómo se dice en español?", "8", "¿Cuántos billetes de tren quiere?", "Ocho billetes."]
        row = coach(model,None,j)
        self.assertIn("la persona local",model.prompts[-1])
        self.assertIn("billetes de tren",model.prompts[-1])
        self.assertNotIn("Repite:",row["es"])
        confused = "¿Ocho billetes de 50 euros o de 100?"
        self.assertIn("Adónde",train_clarification(j,j["messages"],confused)[0])
        j["messages"][-1] = "Ocho billetes a Madrid."
        self.assertIn("ida",train_clarification(j,j["messages"],confused)[0])
        self.assertIsNone(train_clarification(j,j["messages"],"¿A qué hora sale?"))
        self.assertIn("quiere salir",train_clarification(j,j["messages"],"¿A qué hora sale el tren a Madrid?")[0])

    def test_difficulty_context(self):
        model=Model()
        for level,simplify,ask in [("basic",False,False),("normal",False,False),("plus",False,True),
                                   ("plus",True,False)]:
            j=job("barco",0,level,challenge=True,simplify=simplify)
            j["messages"]=["¿Para cuántas personas?","Para tres personas."]
            row=coach(model,None,j)
            self.assertTrue(row["advance"])
            self.assertEqual(bool(row.get("challenge")),ask)
            self.assertEqual("Solo quedan dos plazas" in model.prompts[-1],ask)
            if simplify or level=="basic":
                self.assertIn("No surprise",model.prompts[-1])
        session=job("maleta",0,"normal",known=["No encuentro mi maleta."],anchor="maleta")
        msg=guide_for(session,["hola","hola"])
        self.assertIn("«maleta»",msg)
        self.assertNotIn("maleta»",guide_for(job("maleta",0,"basic",simplify=True,anchor="maleta"),[]))

    def test_legacy_and_untrusted_fields(self):
        for other in (None,{},{"plan":"verbatim"}, {"plan":{"scene":"bici","variant":True}},
                      {"plan":{"scene":"plaza","variant":1}},{"plan":{"scene":"bici","variant":-1}},
                      {"plan":{"scene":"bici","variant":3}}):
            self.assertIsNone(plan_for(dict(job(),coaching=other)))
        j=job("bici",0,"normal",anchor="Private details",known=["Private details"])
        j["words"].append("Private details")
        self.assertNotIn("Private details",guide_for(j,[]))

    def test_switch_level_and_support(self):
        model=Model()
        for scene,word in [("maleta","Gepäck"),("escala","Flughafen"),("panaderia","Bäckerei"),
                           ("tienda","Umtausch"),("bici","Fahrradverleih"),("barco","Bootsfahrt"),
                           ("picnic","Picknick"),("recuerdos","Ausflug")]:
            j=job("mesa",0,"plus")
            j["messages"]=["¿Tiene una reserva?","Lass uns "+word+" üben."]
            j["coaching"]["routes"]={scene:["basic",1]}
            row=coach(model,None,j)
            self.assertEqual(row["es"],COURSE["missions"][scene][1]["es"],word)
            self.assertEqual(row["level"],"basic")
            self.assertEqual(row["scene"],scene)
        j=job("bici",0,"normal")
        j["coaching"].update(example="Quiero alquilar una bici.",translation="Was brauchen Sie?")
        for request in ("Was heißt das?", "Hilf mir.", "Wie sage ich das auf Spanisch?"):
            j["messages"]=["¿Qué necesita?", request]
            row=coach(model,None,j)
            self.assertTrue(row["support"] and row["slow"])
            self.assertFalse(row.get("attempt"))
        j["messages"]=["¿Qué necesita?","Etwas schwerer bitte."]
        self.assertEqual(coach(model,None,j)["level"],"plus")
        j["messages"]=["¿Qué necesita?","Etwas leichter bitte."]
        self.assertEqual(coach(model,None,j)["level"],"basic")
        for text in ["¿Puedes repetirlo?","Más despacio, por favor.","No entiendo."]:
            j=job("despacio")
            j["messages"]=["¿Cómo te llamas?",text]
            self.assertTrue(coach(model,None,j)["advance"],text)
        self.assertEqual(command("No quiero comprar una bici."),"")
        self.assertEqual(command("Wie sage ich auf Spanisch, ich suche eine Bäckerei?"),"say")

    def test_context_and_pause(self):
        self.assertFalse(appropriate("barco",0,["¿Cuántos?","Para dos personas."]))
        self.assertFalse(appropriate("terraza",0,["¿Algo más?","Nada más, gracias."]))
        self.assertFalse(appropriate("libre",1,["Hola","Quiero agua."]))
        self.assertFalse(appropriate("maleta",1,["Hola","¿Dónde está mi maleta?"]))
        self.assertEqual(adapt_line("maleta",["¿De qué color es?","Es naranja."],"¿Naranja o verde?"),"¿Tiene alguna marca especial?")
        self.assertEqual(adapt_line("barco",["¿Dentro o fuera?","Dentro."],"¿Qué veis desde dentro? ¿Tenéis ventanas?"),"Muy bien. ¿Cómo desea pagar?")
        self.assertEqual(adapt_line("barco",["¿Cómo desea pagar?","De acuerdo."],"¿A las once o a las doce?",True),"¿En efectivo o con tarjeta?")
        self.assertEqual(adapt_line("barco",["¿Cómo desea pagar?","Con tarjeta."],"Aquí tiene sus billetes.",True),"Aquí tiene sus billetes.")
        self.assertEqual(adapt_line("panaderia",["Hola","Una barra."],"¿Pan blanco? ¿Integral?").count("?"),1)
        self.assertEqual(adapt_line("panaderia",["Hola","Una barra."],"¿De qué tipo, señora?"),"¿De qué tipo?")
        self.assertEqual(adapt_line("barco",["Hola","A las cinco."],"¿A las 17:00 de la tarde?"),"¿A las 17:00?")
        self.assertEqual(adapt_line("mesa",["Hola","Sí."],"¿Viene la señora García?"),"¿Viene la señora García?")
        self.assertEqual(adapt_line("maleta",["Hola","Es naranja."],"Ah, ¿naranja. ¿Tiene ruedas?").count("¿"),1)
        self.assertEqual(adapt_line("barco",["¿Prefiere dentro?","Sí."],"¿Cuál es su email?",True),"¿Le doy los billetes aquí?")
        self.assertEqual(adapt_line("barco",["¿Le doy los billetes aquí?","De acuerdo."],"¿Cuál es su correo?",True),"Aquí tiene los billetes. ¡Buen viaje!")
        self.assertEqual(adapt_line("barco",["¿Dentro o fuera?","Prefiero ir dentro."],"Dentro entonces."),"Muy bien. ¿Cómo desea pagar?")
        self.assertEqual(adapt_line("mesa",["Hola","Tengo una reserva."],"¡Perfecto! Tenemos una mesa para usted y su familia. ¿Cuántas personas son?",True),"¿Cuántas personas son?")
        order=["¿Qué desea tomar?","Cambié de idea. Mejor un té verde y una naranja."]
        for choice in ["¿Té verde o té negro?", "¡Entendido! ¿Té verde o naranja?"]:
            self.assertEqual(align("terraza",order,choice),"De acuerdo. ¿Algo más?")
        self.assertEqual(align("terraza",order,"¿Para aquí o para llevar?"),"¿Para aquí o para llevar?")
        self.assertEqual(align("mesa",["¿Qué desea tomar?","Agua sin gas."],"¿Prefiere vino o café?"),"Muy bien. ¿Algo más?")
        self.assertEqual(align("mesa",["¿Algo más?","Nada más, gracias."],"Muy bien. ¿Prefiere vino tinto o blanco?"),"Muy bien.")
        self.assertEqual(align("mesa",["¿Algo más?","Nada más, gracias."],"¿Le traigo la cuenta?"),"¿Le traigo la cuenta?")
        self.assertEqual(align("mesa",["¿Cuántos?","Para tres."],"Aquí está tu mesa."),"Aquí está su mesa.")
        for second,expected in [("Pause.","Pause."),("Klaus.","Causa.")]:
            with patch.object(transcribe,"has_signal",return_value=True), patch.object(transcribe,"available",return_value=True), \
                 patch.object(transcribe,"run_whisper",side_effect=[("Causa.","es"),(second,"de")]):
                self.assertEqual(transcribe.recognize(b"","auto",True)[0],expected)
        with patch.object(transcribe,"has_signal",return_value=True), patch.object(transcribe,"available",return_value=True), \
             patch.object(transcribe,"run_whisper",side_effect=[("La causa del retraso.","es")]):
            self.assertEqual(transcribe.recognize(b"","auto",True)[0],"La causa del retraso.")


if __name__=="__main__":
    unittest.main()
