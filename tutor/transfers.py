"""One new application for each lesson, after unaided recall on the higher level.
Each entry contains a German task, partner line, translation and optional model reply.
The current practice record supplies IDs only. Examples never depend on private identity.
"""

import re
from course_reference import CARDS, NUMBERS, glossary, normalize


# Keep the challenge brief enough to play after a correct answer.
APPLICATIONS = {
    # Meeting people
    "hola": ("Es wird spät. Verabschiede dich bis morgen.",
             "Me voy a casa. ¿Nos vemos mañana?", "Ich gehe nach Hause. Sehen wir uns morgen?",
             "Sí, ¡hasta mañana! Buenas noches."),
    "nombre": ("Stell dich einer Mitreisenden mit einem erfundenen Namen vor.",
               "Soy Eva, de Sevilla. ¿Y tú?", "Ich bin Eva aus Sevilla. Und du?",
               "Me llamo Alex y soy de Alemania."),
    "bien": ("Erkläre, warum du heute etwas müde bist.",
             "¡Vaya día! ¿Qué tal el viaje?", "Was für ein Tag! Wie war die Reise?",
             "Bien, pero el vuelo fue muy largo."),
    "repite": ("Du hast die Hausnummer verpasst. Bitte nur um die Nummer.",
               "Es la calle Mayor, número quince. ¿Lo tienes?", "Es ist die Calle Mayor, Nummer fünfzehn. Hast du es?",
               "¿Puedes repetir el número, por favor?"),
    # At a café
    "cafe": ("Es gibt keine Milch mehr. Ändere deine Bestellung.",
             "No queda leche. ¿Qué le pongo entonces?", "Es ist keine Milch mehr da. Was darf es dann sein?",
             "Entonces, un café solo, por favor."),
    "agua": ("Ihr seid zu zweit und habt nur ein Glas. Frag nach einem zweiten.",
             "Aquí tiene el agua. ¿Le falta algo?", "Hier ist Ihr Wasser. Fehlt Ihnen etwas?",
             "Sí, otro vaso, por favor."),
    "tostada": ("Es gibt keine Tomaten. Wähle einen anderen Belag.",
                "Hoy no tenemos tomate. ¿Qué le pongo a la tostada?", "Heute haben wir keine Tomaten. Was soll auf den Toast?",
                "Con aceite de oliva, por favor."),
    "cuenta": ("Trink den Kaffee hier und nimm den Rest mit.",
               "¿Es todo para llevar?", "Ist alles zum Mitnehmen?",
               "El café para aquí y el bocadillo para llevar."),
    # Quantities and prices
    "cinco": ("Du brauchst fünf Stühle. Es fehlen zwei.",
              "Ya hay tres sillas. ¿Cuántas más necesita?", "Es sind schon drei Stühle da. Wie viele brauchen Sie noch?",
              "Dos más, por favor."),
    "diez": ("Du zahlst für zwei Personen. Nenne den Gesamtpreis.",
             "Son cinco euros por persona. ¿Cuánto es para dos?", "Es sind fünf Euro pro Person. Wie viel ist es für zwei?",
             "Son diez euros en total."),
    "quince": ("Dein Budget liegt bei zwölf Euro. Mach ein Gegenangebot.",
               "Cuesta quince euros. ¿Cuánto me ofrece?", "Es kostet fünfzehn Euro. Wie viel bieten Sie mir?",
               "¿Me lo deja en doce euros?"),
    "veinte": ("Du hast zwanzig Euro dabei. Frage nach dem Wechselgeld.",
               "Son diecisiete euros. ¿Cómo quiere pagar?", "Das sind siebzehn Euro. Wie wollen Sie bezahlen?",
               "Con veinte euros. ¿Tiene cambio?"),
    # Restaurant
    "reserva": ("Eine Freundin kommt mit. Erweitere die Reservierung von drei auf vier.",
                "Tengo una mesa para tres. ¿Es correcto?", "Ich habe einen Tisch für drei. Stimmt das?",
                "Ahora somos cuatro. ¿Puede cambiar la reserva?"),
    "carta": ("Die Paella ist aus. Frag nach einer anderen Spezialität.",
              "Ya no queda paella. ¿Le apetece otra cosa?", "Es gibt keine Paella mehr. Möchten Sie etwas anderes?",
              "¿Qué otro plato de la casa me recomienda?"),
    "nueces": ("Du möchtest eine fleischlose Alternative. Frag nach dem Tagesgericht.",
               "Hoy el menú lleva pollo. ¿Desea cambiarlo?", "Heute gibt es Hähnchen im Menü. Möchten Sie es ändern?",
               "Sí, ¿hay algún plato del día sin carne?"),
    "pagar": ("Zahlt getrennt. Nur du möchtest mit Karte zahlen.",
              "¿Les traigo una sola cuenta?", "Soll ich Ihnen eine einzige Rechnung bringen?",
              "Por separado. Yo pago con tarjeta."),
    # Around town
    "centro": ("Du möchtest zum Bahnhof. Frage nach dem schnellsten Weg.",
               "Puede ir a pie o en autobús. ¿Qué prefiere?", "Sie können laufen oder den Bus nehmen. Was ist Ihnen lieber?",
               "¿Qué es más rápido para llegar a la estación?"),
    "derecha": ("Korrigiere die Richtung. Der Eingang ist links neben dem Hotel.",
                "¿Es la puerta a la derecha del hotel?", "Ist es die Tür rechts vom Hotel?",
                "No, está a la izquierda del hotel."),
    "billete": ("Für die Rückfahrt brauchst du einen späteren Zug.",
                "La vuelta es a las cinco. ¿Le va bien?", "Die Rückfahrt ist um fünf. Passt Ihnen das?",
                "¿Hay un tren más tarde?"),
    "hora": ("Der Zug fährt um acht. Verabrede dich eine Viertelstunde vorher.",
             "El tren sale a las ocho. ¿A qué hora quedamos?", "Der Zug fährt um acht. Wann treffen wir uns?",
             "A las ocho menos cuarto, en la estación."),
    # Accommodation
    "hotel": ("Du reist früh ab. Frag nach einem Frühstück zum Mitnehmen.",
              "El desayuno empieza a las ocho. ¿Le viene bien?", "Das Frühstück beginnt um acht. Passt Ihnen das?",
              "Salgo antes. ¿Hay desayuno para llevar?"),
    "llave": ("Ihr seid zu zweit. Bitte um einen zweiten Schlüssel.",
              "Aquí tiene la llave. ¿Necesita algo más?", "Hier ist Ihr Schlüssel. Brauchen Sie noch etwas?",
              "Sí, ¿me puede dar otra llave?"),
    "piso": ("Du bist nachmittags unterwegs. Bitte um einen früheren Termin.",
             "Puedo arreglar la ducha esta tarde. ¿Está en casa?", "Ich kann heute Nachmittag die Dusche reparieren. Sind Sie zu Hause?",
             "Por la tarde no. ¿Puede venir esta mañana?"),
    "salida": ("Das Zimmer wird geräumt, der Flug geht erst abends.",
               "Tiene que salir antes de las doce. ¿A qué hora se va?", "Sie müssen vor zwölf auschecken. Wann reisen Sie ab?",
               "Vuelo por la noche. ¿Puedo dejar aquí la maleta?"),
    # Shopping
    "fruta": ("Du brauchst weniger als ein Kilo. Frag nach dem Preis für die Hälfte.",
              "Un kilo cuesta cuatro euros. ¿Cuánto le pongo?", "Ein Kilo kostet vier Euro. Wie viel darf es sein?",
              "¿Cuánto cuesta medio kilo?"),
    "talla": ("Deine Größe gibt es nur in Rot. Frag nach einem anderen Modell.",
              "En azul no tengo su talla. ¿Le gusta en rojo?", "In Blau habe ich Ihre Größe nicht. Gefällt es Ihnen in Rot?",
              "Prefiero el azul. ¿Tiene otro modelo?"),
    "precio": ("Du kaufst zwei Stück, wenn du einen besseren Preis bekommst.",
               "Cada uno cuesta seis euros. ¿Se lleva los dos?", "Eines kostet sechs Euro. Nehmen Sie beide?",
               "¿Me deja los dos en diez euros?"),
    "llevo": ("Lehne höflich ab und sag, dass du morgen wiederkommst.",
              "Es la última chaqueta. ¿Se la lleva?", "Es ist die letzte Jacke. Nehmen Sie sie?",
              "Me lo voy a pensar. Vuelvo mañana."),
    # Getting to know someone
    "viaje": ("Erzähle, wie lange du mit deinen Freunden bleibst.",
              "¿Has venido de vacaciones con alguien?", "Bist du mit jemandem im Urlaub hier?",
              "Sí, con amigos. Nos quedamos una semana."),
    "gusta": ("Vergleiche Stadt und Strand und begründe deine Wahl.",
              "¿Dónde prefieres pasar la tarde?", "Wo verbringst du den Nachmittag lieber?",
              "En la playa porque es más tranquila."),
    "planes": ("Die Plaza ist gesperrt. Schlage einen anderen Treffpunkt vor.",
               "Hoy no se puede entrar en la plaza. ¿Dónde quedamos?", "Heute kommt man nicht auf den Platz. Wo treffen wir uns?",
               "Delante del museo, a las seis."),
    "despedida": ("Heute passt es dir nicht. Finde einen neuen Termin.",
                  "Solo tengo tiempo esta noche o mañana. ¿Cuándo nos vemos?", "Ich habe nur heute Abend oder morgen Zeit. Wann sehen wir uns?",
                  "Hoy no puedo. ¿Mañana a las siete?"),
    # Flying
    "vuelo": ("Du möchtest am Fenster sitzen, aber nur ein Gangplatz ist frei.",
              "Solo queda un asiento de pasillo. ¿Le parece bien?", "Es ist nur noch ein Gangplatz frei. Ist das in Ordnung?",
              "Prefiero la ventanilla, pero está bien."),
    "equipaje": ("Dein Koffer fehlt. Nenne den Abflugort und beschreibe den Koffer.",
                 "¿Qué maleta está buscando?", "Welchen Koffer suchen Sie?",
                 "Vengo de Berlín. Mi maleta es pequeña y naranja."),
    "color": ("Der Koffer sieht ähnlich aus. Sag, woran du deinen erkennst.",
              "Esta maleta también es naranja. ¿Es la suya?", "Dieser Koffer ist auch orange. Ist das Ihrer?",
              "No, la mía lleva una cinta azul."),
    "retraso": ("Du hast den Anschluss verpasst. Frage nach einem früheren Flug.",
                "Puedo ofrecerle un vuelo mañana por la tarde. ¿Le sirve?", "Ich kann Ihnen morgen Nachmittag einen Flug anbieten. Passt das?",
                "¿Hay otro vuelo mañana por la mañana?"),
    # Bakery and exchanges
    "pan": ("Das Brot reicht nicht für alle. Bitte um eine zweite Stange und lass sie schneiden.",
            "Aquí tiene una barra. ¿Le basta con una?", "Hier haben Sie ein Stangenbrot. Reicht Ihnen eines?",
            "Otra más, por favor. ¿Me la puede cortar?"),
    "encargo": ("Die Torte ist erst um sechs fertig. Vereinbare eine neue Abholzeit.",
                "A las cinco todavía no estará lista. ¿Puede venir más tarde?", "Um fünf wird sie noch nicht fertig sein. Können Sie später kommen?",
                "Sí, paso a recogerla a las seis y media."),
    "ticket": ("Auf dem Bon stehen zwei Brote. Du hast nur eines gekauft.",
               "Veo dos barras en el recibo. ¿Qué ha pasado?", "Ich sehe zwei Stangenbrote auf dem Kassenbon. Was ist passiert?",
               "Solo he comprado una. ¿Lo podemos comprobar?"),
    "cambio": ("Deine Größe ist ausverkauft. Du möchtest dein Geld zurück.",
               "No queda su talla. ¿Le doy un vale?", "Ihre Größe ist ausverkauft. Soll ich Ihnen einen Gutschein geben?",
               "Prefiero que me devuelvan el dinero."),
    # Outdoors
    "alquiler": ("Der Helm kostet extra. Frag nach dem Gesamtpreis für zwei Stunden.",
                 "El casco cuesta tres euros más. ¿Lo quiere?", "Der Helm kostet drei Euro extra. Möchten Sie ihn?",
                 "Sí. ¿Cuánto es en total por dos horas?"),
    "ruta": ("Du hast nur wenig Zeit. Frage nach einer kurzen Strecke durch den Park.",
             "La ruta larga dura tres horas. ¿Cuál prefiere?", "Die lange Strecke dauert drei Stunden. Welche bevorzugen Sie?",
             "¿Hay una ruta corta por el parque?"),
    "puerto": ("Ihr seid zu dritt. Kläre, ob ihr zusammen sitzen könnt.",
               "Solo quedan dos plazas fuera. ¿Qué prefieren?", "Draußen sind nur zwei Plätze frei. Was möchten Sie lieber?",
               "¿Podemos sentarnos los tres dentro?"),
    "viento": ("Der Ausflug fällt aus. Vereinbare einen anderen Nachmittag.",
               "Hoy no salimos por el viento. ¿Quiere cambiar la reserva?", "Wegen des Windes fahren wir heute nicht. Möchten Sie umbuchen?",
               "Sí, ¿podemos ir mañana por la tarde?"),
    # Plans and stories
    "invitar": ("Deine Freundin arbeitet bis drei. Schlage Zeit und Treffpunkt vor.",
                "El sábado trabajo hasta las tres. ¿Cuándo quedamos?", "Am Samstag arbeite ich bis drei. Wann treffen wir uns?",
                "A las cuatro, a la entrada del parque."),
    "compartir": ("Ihr habt schon Brot. Teile die übrigen Aufgaben auf.",
                   "Yo llevo el pan. ¿Qué nos falta?", "Ich bringe das Brot mit. Was fehlt uns?",
                   "Yo llevo la manta. ¿Puedes traer agua?"),
    "ayer": ("Erzähle zwei Dinge von gestern in der richtigen Reihenfolge.",
             "¿Qué hicisteis después de salir del hotel?", "Was habt ihr gemacht, nachdem ihr das Hotel verlassen habt?",
             "Primero visitamos el centro y luego fuimos al puerto."),
    "opinar": ("Erkläre, wohin du noch einmal fahren würdest und warum.",
               "Si pudieras volver, ¿adónde irías?", "Wenn du zurückkehren könntest, wohin würdest du fahren?",
               "Volvería al campo porque es más tranquilo."),
}


def ticket(number, level):
    # Apply precisely the number just retrieved, including zero and the
    # shortened numeral "un" before a masculine noun.
    if number == 0:
        return ("Du brauchst keine Fahrkarten mehr. Lehne höflich ab.",
                "¿Necesita un billete de tren?", "Brauchen Sie eine Zugfahrkarte?", "No, gracias. Ya tengo uno.")
    phrase = "un billete" if number == 1 else NUMBERS[number] + " billetes"
    count = "eine Fahrkarte" if number == 1 else f"{number} Fahrkarten"
    if level == "plus":
        return (f"Kaufe {count} nach Madrid. Du möchtest heute noch zurück.",
                "¿Qué billetes de tren necesita?", "Welche Zugfahrkarten brauchen Sie?",
                phrase.capitalize() + " de ida y vuelta a Madrid, por favor.")
    if level == "normal":
        return (f"Kaufe {count} und nenne das Ziel Madrid.",
                "¿Adónde viaja en tren?", "Wohin reisen Sie mit dem Zug?", phrase.capitalize() + " a Madrid, por favor.")
    return (f"Am Bahnhof. Bitte um {count}.", "¿Cuántos billetes de tren quiere?",
            "Wie viele Zugfahrkarten möchten Sie?", phrase.capitalize() + ", por favor.")


def exact_answer(text, target):
    heard = normalize(text)
    if target in NUMBERS[:21] and heard.isascii() and heard.isdecimal() and len(heard) <= 2:
        return int(heard) == NUMBERS.index(target)
    return bool(target and heard == normalize(target))


def followup(job, plan, target):
    """Continue with a concrete situation. Avoid asking for the same answer twice."""
    lesson = CARDS[target]
    level = "basic" if plan["assisted"] or plan["simplify"] else job.get("level")
    if target in NUMBERS[:21] and not (level == "plus" and target == "cinco"):
        task = ticket(NUMBERS.index(target), level)
    elif level == "plus":
        task = APPLICATIONS[lesson["id"]]
    else:
        turns = lesson["practice"]
        # Prioritize the other phrase and prefer familiar scaffolding for beginners.
        candidates = [turn for turn in turns if normalize(turn[3]) != normalize(target)]
        preferred = [turn for turn in candidates if turn[3] in plan["known"]]
        choices = (preferred if level == "basic" else []) or candidates or turns
        task = choices[(plan["index"] + int(level == "normal")) % len(choices)]
    cue, es, de, example = task
    return dict(es=es, de=de, lead="Richtig. " + cue, tip="", example=example)


def active_situation(job, history):
    """The speaker is now in the practical exercise. The learner can always go off script."""
    if job["scene"] != "profe" or len(history) < 4 or history[0] != "¿Cómo se dice en español?":
        return False
    target = next(iter(glossary(job.get("words", []))), "")
    return exact_answer(history[1], target)


def train_counter(job, history):
    return active_situation(job,history) and "tren" in normalize(history[2]).split()


def train_clarification(job, history, proposed):
    """Some small models read 'billetes' as banknotes. Keep the trip and quantity intact."""
    if not train_counter(job,history) or "?" in history[-1]:
        return None
    words = normalize(proposed)
    if "?" in proposed and re.search(r"\ba que hora (?:sale|llega) el tren\b", words):
        return "¿A qué hora quiere salir?", "Um wie viel Uhr möchten Sie abfahren?", "A las nueve."
    if not re.search(r"\b(?:billetes? de \d+|monedas?|banco|cajero|dolares|denominacion|euros? o de|"
                     r"billetes? de (?:cincuenta|cien)|cuantos billetes|cuantas personas)\b", words):
        return None
    guest = normalize(" ".join(history[3::2]))
    if re.search(r"\b(?:no gracias|ya tengo uno)\b", guest):
        return "¡Buen viaje!", "Gute Reise!", "Gracias."
    if not re.search(r"\b(?:a|para|hasta) (?!las?\b|los\b|el\b)\w+", guest):
        return "¿Adónde viaja?", "Wohin reisen Sie?", "A Madrid, por favor."
    if "ida" not in guest and "vuelta" not in guest:
        return "¿Solo ida o ida y vuelta?", "Nur hin oder hin und zurück?", "Ida y vuelta, por favor."
    if not re.search(r"\b(?:hoy|manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b",guest):
        return "¿Para qué día?", "Für welchen Tag?", "Para mañana."
    return "¿Cómo desea pagar?", "Wie möchten Sie bezahlen?", "Con tarjeta, por favor."
