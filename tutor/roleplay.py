"""Small conversational constraints, not a script. Only the traveller can introduce their own facts."""

import re

from course_reference import normalize
from repairs import article


def has(pattern, text):
    return bool(re.search(r"\b(?:" + pattern + r")\b", text))


def agenda(scene, history, finish=False):
    """Offer the model one useful next goal without forcing anyone through a fixed sequence."""
    if finish:
        return "Close the scene warmly. No new question."
    if scene == "libre" and history:
        if has("agua", normalize(history[-1])) and not has("gas|natural|mineral", normalize(history[-1])):
            return (
                "The learner mentioned water. Respond directly. For a request, ask whether they want "
                "sparkling or still water, unless already specified. Don't introduce a takeaway order."
            )
        return (
            "This is an open conversation. Respond DIRECTLY to what the learner just said. "
            "Ask about THAT same subject. Do not suddenly switch topics or ask for an introduction."
        )
    if scene not in {"mesa", "cuantos", "terraza", "checkin", "plaza", "camino", "tranquila", "playa"}:
        return ""
    if not history:
        return {
            "mesa": "Greet and find out if there is a reservation. Do not assume a reservation exists.",
            "terraza": "Greet and ask what the customer would like. No menu yet.",
            "checkin": "Welcome the traveller. Ask if they have a reservation.",
            "camino": "Ask how you can help the traveller. Do not give directions yet.",
            "plaza": "Greet and ask their name.",
        }.get(scene, "")
    previous, final = normalize(history[-2]), normalize(history[-1])
    guests = normalize(" ".join(history[1::2]))
    local = normalize(" ".join(history[::2]))
    if has("adios|hasta luego|hasta pronto|buenas noches y gracias|muchas gracias por todo", final):
        return "The visitor is leaving. Say goodbye and end politely, no more questions."
    if has("cuenta|quiero pagar|puedo pagar|nos cobra", final) and scene in {
        "mesa",
        "terraza",
        "tranquila",
        "playa",
    }:
        return "Bring the bill and ask about payment. No new order, no new price."
    if has("en efectivo|con tarjeta", final) and has("efectivo|tarjeta|pagar", previous):
        return "Accept the payment and thank the customer, then say goodbye."
    if scene == "checkin" and has("habitacion|dormitorio|llaves|llave", final) and "?" in history[-1]:
        return (
            "Answer about the guest's hotel room or key. Stay at the reception, no restaurant or other topic."
        )
    if scene == "checkin" and "desayuno" in final and has("hora|cuando", final):
        return (
            "Breakfast is from seven to ten. Say so and ask whether they want breakfast. You assign the room."
        )
    if (
        has(
            r"cambio|prefiero|mejor|recuerdas|en vez|me llamo yo|cuanto|cuanta|donde|cuando|a que hora|tiene[n]?|pued[eo]|hay",
            final,
        )
        or "?" in history[-1]
    ):
        return "Answer the guest's question or change directly. Keep all details before asking anything else."
    if scene in {"mesa", "terraza", "tranquila", "playa"}:
        order = has(
            r"cafes?|cervezas?|aguas?|te|zumo|vinos?|comer|tostadas?|botellas?|paella|pan|menu|leche|tapas?|bocadillos?|ensalada",
            guests,
        )
        if order:
            if scene == "terraza" and not has("para aqui|para llevar|aqui|llevar", guests):
                return "The traveller ordered. Confirm their choice briefly and ask for here or to go. Do not add any items."
            if has("no|nada mas|ya esta|eso es todo", final):
                return "Serve the order. The guest wants nothing else. Do not offer more. No question needed."
            if has("algo mas|algo de comer|para comer|algo para comer|otra cosa|alguna cosa mas", local):
                return "Serve their order or acknowledge their answer briefly. Ask if they want the bill."
            return "Acknowledge their order briefly and ask if they want anything else. Do not offer a particular item."
        if scene == "mesa":
            reserved = (
                has("reserva|reservado|nombre", guests) or final.startswith("si") and "reserva" in previous
            )
            named = has(r"nombre de \w+|llamo \w+|soy \w+", guests) or has(
                r"a (?:que )?nombre|como se llama|su nombre", previous
            )
            count = has(
                r"personas|para (?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d+)|somos \w+", guests
            )
            if not count and has("cuantas personas|cuantos son|para cuantos", previous):
                count = has(r"una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d+", final)
            if has("bebida|beber|tomar|comer|sigame|siganme|mesa esta", local):
                return "You have shown them their table. Ask what they would like to order, without repeating the same question."
            if reserved and not named and not has("a nombre de quien|a que nombre|como se llama", local):
                return "They have a reservation. Ask whose name it is under. Do not invent a name."
            if count:
                return "You know the party size. As their waiter, SHOW them to their table and ask about drinks. You know where their table is."
            if named or reserved or has("sin reserva|^no", final):
                return "Ask how many people the table is for. Do not assume any number."
            return "Check whether they have a reservation."
    if scene == "checkin":
        if has("reserva|reservado", guests) and not has("noche|noches", guests + " " + local):
            return "Before assigning a room find out how many nights. Ask for the number of nights."
        if has("noche|noches", guests) and not has("desayuno", local):
            return "Offer breakfast in one short question. Just breakfast. Never ask again about the length of stay."
    if scene == "plaza":
        if has("de donde|pais", previous):
            return "You now know their country. Ask about what they like to do on holiday."
        if has("llamo|nombre", guests) and not has("de donde|pais", local):
            return "Greet them by the name they gave. Ask where they are from."
    return ""


def align(scene, history, text):
    # Prevent a few known small-model slips before using its answer as the spoken model.
    text = re.sub(r"\byo tambi[eé]n me gusta", "A mí también me gusta", text, flags=re.IGNORECASE)
    if scene in {"mesa", "cuantos", "checkin", "tranquila"}:
        # Keep a consistent polite register in service encounters.
        text = re.sub(r"\b[Ss][ií]gueme\b|\b[Ss]igame\b", "Sígame", text)
        text = re.sub(r"\b[Ss]iganme\b|\b[Ss][eé]guidme\b", "Síganme", text)
        text = re.sub(r"\b[Oo]s apetece\b", "les apetece", text)
        text = re.sub(r"\bqueréis\b", "desean", text, flags=re.IGNORECASE)
        text = re.sub(r"\b(?:tú )?quieres\b", "desea", text, flags=re.IGNORECASE)
        text = re.sub(r"\btu (?=mesa|reserva|habitación|llave|pedido)", "su ", text, flags=re.IGNORECASE)
    if scene == "camino":
        text = re.sub(r"\brecta (?=hasta |y luego |por )", "todo recto ", text, flags=re.IGNORECASE)
    if scene == "checkin":
        if normalize(text) == "desayuno":
            return "¿Desea desayunar en el hotel?"
        text = re.sub(
            r"¿Qué número de habitación (?:quiere|desea)\?", "¿Quiere la llave?", text, flags=re.IGNORECASE
        )
    fix = article(text)
    if fix:
        text = fix.full
    s = normalize(text)
    if history and scene in {"mesa", "terraza", "tranquila", "playa"}:
        last = normalize(history[-1])
        # A change stated as a conjunction is an order for both items. Do
        # not force a choice or ask for an attribute they have just supplied.
        if ("?" in text and "?" not in history[-1] and has("o",s) and not has("o|no|sin",last)
                and not has("no queda|no hay|agotad[ao]|solo queda",s)):
            named = [kind for kind in ("te verde","te negro","cafe solo","cafe con leche","zumo",
                                       "naranja","cerveza","tostada","bocadillo","ensalada","paella")
                     if has(kind,last) and has(kind,s)]
            if len(named)>=2 and has("y",last) or any(" " in kind for kind in named):
                return "De acuerdo. ¿Algo más?"
        # A specific water order resolves the drinks question. In a restaurant
        # the small model sometimes offered a different drink immediately.
        if (has("agua", last) and not has("no|o|tienen|hay|puede", last)
                and "?" not in history[-1] and "?" in text
                and has(r"vinos?|cafes?|cervezas?|refrescos?|zumo|otra bebida|que desea beber", s)
                and not has("no queda|no hay|agotad[ao]", s)):
            if not has("gas|natural|mineral", last):
                return "¿Con gas o sin gas?"
            return "Muy bien. ¿Algo más?"
        if has("nada mas|eso es todo|no gracias", last) and (
            has("algo mas|otra cosa|alguna cosa mas|mas para", s)
            or "?" in text and not has("cuenta|pagar|tarjeta|efectivo", s)
        ):
            first = text.split("¿", 1)[0].strip()
            return first if first and first.endswith((".", "!")) and "?" not in first else "Muy bien. Aquí tiene."
        if "cuenta" in last and has("comida|aproveche", s):
            return "Aquí tiene la cuenta. ¡Muchas gracias!"
    if scene == "mesa" and has(
        r"donde (?:esta|se encuentra|tiene) (?:la|su|mi) mesa|donde (?:quiere|desea) la mesa|me (?:trae|da) (?:la|una) carta",
        s,
    ):
        return "Sígame, por favor. ¿Qué desea beber?"
    if scene in {"mesa", "checkin", "cuantos"} and has(
        "se llama .+ la reserva|la reserva es para .+ (?:verdad|no)", s
    ):
        return "¿A nombre de quién está la reserva?"
    if scene == "checkin" and "number of nights" in agenda(scene, history) and "habitacion" in s:
        return "¿Para cuántas noches?"
    return text


def gloss(text):
    """Short high-frequency service expressions that the smallest model translated inconsistently."""
    s = normalize(text)
    return {
        "desea desayunar en el hotel": "Möchten Sie im Hotel frühstücken?",
        "para cuantas personas es la mesa": "Für wie viele Personen ist der Tisch?",
        "para cuantas personas es": "Für wie viele Personen ist das?",
        "cuantas personas son": "Wie viele Personen sind Sie?",
        "sigame por favor que desea beber": "Folgen Sie mir bitte. Was möchten Sie trinken?",
        "siganme por favor que desean beber": "Folgen Sie mir bitte. Was möchten Sie trinken?",
        "a nombre de quien esta la reserva": "Auf wessen Namen ist die Reservierung?",
        "a que nombre esta la reserva": "Auf welchen Namen ist die Reservierung?",
        "para cuantas noches": "Für wie viele Nächte?",
        "a nombre de quien esta": "Auf wessen Namen ist die Reservierung?",
        "a nombre de quien": "Auf wessen Namen?",
        "a que nombre": "Auf welchen Namen?",
        "algo mas": "Sonst noch etwas?",
        "muy bien algo mas": "Sehr gut. Sonst noch etwas?",
        "de acuerdo algo mas": "In Ordnung. Sonst noch etwas?",
        "con gas o sin gas": "Mit oder ohne Kohlensäure?",
        "para aqui o para llevar": "Für hier oder zum Mitnehmen?",
        "que le pongo": "Was darf es sein?",
        "que te pongo": "Was darf es für dich sein?",
    }.get(s, "")


def adapt_line(scene, history, text, brief=False, finish=False):
    """Constrain verbosity and keep volunteered facts intact on smaller models."""
    # Keep the traveller's identity open. Use the same neutral address for
    # everyone, without touching references to a third person or a name.
    text = re.sub(r",\s*señor(?:a|ita)?\s*(?=[?!.]|$)", "", text, flags=re.I)
    text = re.sub(r"\b(1[3-9]|2[0-3]):([0-5]\d) de la (?:tarde|noche)\b", r"\1:\2", text, flags=re.I)
    # Keep one question at a time. A short model sometimes starts a second
    # question before closing the first one.
    text=re.sub(r"¿([^¿?!.]*[.!])",r"\1",text)
    if text.count("?")>1:
        text=text.split("?",1)[0].strip()+"?"
    last = normalize(history[-1]) if history else ""
    words = normalize(text)
    question = normalize(text.split("¿")[-1])
    acknowledgement = last in {"si","claro","bien","de acuerdo","vale","muy bien","entiendo","ok","si por favor"}
    prior = normalize(history[-2].split("¿")[-1]) if len(history)>=2 else ""
    if scene=="barco" and acknowledgement and has("le doy los billetes aqui",prior):
        return "Aquí tiene los billetes. ¡Buen viaje!"
    if has(r"correo|email|e mail|whatsapp|telefono|direccion de casa|datos personales|"
           r"numero de (?:tarjeta|documento|pasaporte)|dni|pasaporte", words):
        if scene == "barco":
            return "Aquí tiene los billetes." if finish else "¿Le doy los billetes aquí?"
        return "De acuerdo. Muchas gracias." if finish else "De acuerdo. ¿Algo más?"
    if finish:
        if "?" in text:
            first = text.split("¿",1)[0].strip()
            if "?" not in first and first.endswith((".","!")):
                return first
            return "¡Hasta pronto!"
        return text
    # Acknowledging a translated question does not supply the missing detail.
    # Offer concrete choices before reopening an already settled part of the trip.
    if acknowledgement and prior:
        if has("como (?:desea|quiere|prefiere|va a) pagar|efectivo o (?:con )?tarjeta|tarjeta o (?:en )?efectivo",prior):
            return "¿En efectivo o con tarjeta?"
    # Ask for missing information, not something just established by the learner.
    if scene == "maleta" and history and "?" in text and "?" not in history[-1]:
        guest = normalize(" ".join(history[1::2]))
        colours = r"naranja|roja|verde|azul|morada|violeta|negra|blanca|amarilla|rosa|gris|marron"
        if brief and has("aerolinea|vueling|iberia|equipaje facturado",question):
            return "¿De dónde viene?"
        if has(colours+"|color", question) and has(colours,guest):
            if not has("cinta|ruedas|marca",guest):
                return "¿Tiene alguna marca especial?"
            if not has("vengo|vuelo|llego",guest):
                return "¿De dónde viene?"
            return "¿Es esta su maleta?"
        if has(colours,question) and not has(colours,guest) and " o " in question:
            return "¿De qué color es su maleta?"
    if scene == "barco" and len(history)>=2 and "?" not in history[-1]:
        if has("dentro|fuera|interior|cubierta",last) and has("dentro|fuera|interior|cubierta",normalize(history[-2])):
            return "Muy bien. ¿Cómo desea pagar?"
        if has("maree|mareo|sabe nadar|marean|apellidos",words):
            return "¿A qué hora les gustaría salir?"
        if has("confirmar|reservar|reservo",question) and has("confirmo|de acuerdo|si por favor",last):
            return "Muy bien. ¿Cómo desea pagar?"
        if "dentro del puerto" in words:
            text = text.replace("dentro del puerto","dentro del barco")
    # Keep one accessible thought. For a real question, give the answer priority
    # over additional information. Keep numerals, time and punctuation intact.
    if brief and len(normalize(text).split())>10 or len(normalize(text).split())>24:
        parts=re.findall(r"[^.!?]+[.!?]?",text)
        sentence=[s.strip() for s in parts if normalize(s) not in {"perfecto","genial","muy bien","vale","claro","si","de acuerdo"}]
        if sentence:
            if history and "?" in history[-1]:
                return sentence[0]
            options=[s for s in sentence if s.endswith("?") and len(normalize(s).split())<=(10 if brief else 18)]
            if options:return options[0]
            return sentence[0]
    return text
