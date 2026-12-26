"""Short voice commands in German or Spanish. More open questions go to the selected teacher."""

import re

from course_reference import normalize


def has(pattern, text):
    return re.search(r"\b(?:" + pattern + r")\b", text) is not None


def command(message, language=None, practice=False):
    s = normalize(message)
    if not s:
        return ""
    # Stop and pause are handled before any language-model invocation.
    if has(
        r"machen (?:wir )?schluss|fur heute (?:genug|fertig)|(?:morgen|spater) (?:noch ?mal|weiter)|schluss machen",
        s,
    ):
        return "end"
    if s in {"pausa", "paus", "pause bitte", "tausa", "tauze", "pauze", "pausa por favor"}:
        return "pause"
    if has(
        r"stopp?|pause|pausieren|aufhoren|beenden|ende fur heute|schluss fur heute|das war s|das wars|das reicht fur heute|terminamos|paramos",
        s,
    ):
        if has(r"kein[e]? pause|nicht (?:aufhoren|beenden|pausieren)|wie (sage|sagt|heisst)|was heisst", s):
            return "ask"
        return "pause" if has("pause|pausieren", s) else "end"
    if has(
        r"falsch verstanden|(?:das )?habe ich nicht gesagt|so habe ich das nicht gesagt|ich habe etwas anderes gesagt|du hast mich falsch verstanden|du hast es falsch verstanden",
        s,
    ):
        return "undo"
    if has(
        r"was (?:genau )?das (?:heisst|bedeutet)|kannst du (?:das |es )?(?:bitte )?ubersetzen|was war das (?:noch ?mal )?auf deutsch|was hast du da gesagt|ich versteh s nicht|ich hab s nicht verstanden|das habe ich noch nicht verstanden|ich verstehe (?:den satz|die frage) nicht",
        s,
    ):
        return "translate"
    if has(
        r"wie (?:sag\w*|heiss\w*|sag ich|sagt man|wurde\w*|kann ich) (?:.+ )?auf spanisch|wie sag[e]? ich|wie sagt man|como se dice|ich (?:will|mochte|wurde gerne|wollte) (?:gern[e]? )?sagen|ubersetz[e]? .+ ins spanische",
        s,
    ):
        return "say"
    if has(
        r"warum|wieso|weshalb|unterschied|wofur|welche form|welcher artikel|erklare?n?|grammatik|por que se dice",
        s,
    ):
        return "ask"
    if has(r"ohne (?:deine )?(?:hilfe|tipps|hinweise|vorschlage)|frei versuchen|sin ayuda", s):
        return "again" if has(r"noch ?mal|erneut|von (?:vorn|vorne)|wiederholen|otra vez", s) else "solo"
    if practice and has(r"(?:ganze[nr]?|komplette[nr]?) satz|alles zusammen|frase completa", s):
        return "whole"
    if has(
        r"wie (?:gut )?war ich|wie (?:lief|war) das|wie habe ich (?:mich geschlagen|das gemacht)|was (?:muss|soll|kann) ich (?:noch )?(?:uben|wiederholen|verbessern)|feedback|zusammenfassung|meine fehler|ruckblick",
        s,
    ):
        return "summary"
    if has(r"tiefgrundiger|schwieriger|schwerer|anspruchsvoller|mas dificil", s):
        return "harder"
    if has(r"einfacher|leichter|mas facil", s):
        return "easier"
    if s in {"restaurant", "im restaurant", "noch mal restaurant", "zum restaurant"}:
        return "switch-mesa"
    if has(
        r"lass (?:uns|mal)|konnen wir|machen wir|ich (?:will|mochte)|ich wurde|wir (?:konnen|machen)|zuruck (?:zum|ins)|jetzt|uben|wechsel[n]?|spielen wir|neues (?:szenario|thema)|ubung|practicar|practicamos",
        s,
    ):
        for topic, pattern in (
            ("maleta", r"koffer|gepack|maleta|equipaje"),
            ("escala", r"flug|flughafen|anschlussflug|aeropuerto|vuelo"),
            ("panaderia", r"backerei|backer|panaderia"),
            ("tienda", r"umtausch|laden|kleidung|tienda"),
            ("bici", r"fahrrad|fahrradverleih|radverleih|bici|bicicleta"),
            ("barco", r"boot|bootsfahrt|hafen|barco|puerto"),
            ("picnic", r"picknick|picnic"),
            ("recuerdos", r"ausflug|urlaubsfotos|fotos|recuerdos"),
            ("playa", r"strand|strandbar|playa"),
            ("entradas", r"museum|eintrittskarten|museo"),
            ("cuantos", r"gruppenreservierung|gruppengrosse"),
            ("tranquila", r"zutaten|ruhigen tisch|essenswunsche"),
            ("apartamento", r"ferienwohnung|schlusselubergabe|apartamento"),
            ("mercado", r"markt|obststand|mercado"),
            ("regatear", r"flohmarkt|handeln|verhandeln|regatear"),
            ("cita", r"verabredung|treffen|cita"),
            ("charla", r"bekanntschaft|charla"),
            ("despacio", r"nachfragen|wiederholung erbitten"),
            ("final", r"finale|abend in spanien"),
            ("digits", r"zahlen|nummern|numeros|zahlenuben"),
            ("terraza", r"caf[eé]|kaffee|cafeteria"),
            ("checkin", r"hotel|rezeption|check ?in"),
            ("mesa", r"restaurant|restaurante|tisch reservieren|reservierung"),
            ("camino", r"weg|wegbeschreibung|orientierung"),
            ("tren", r"bahn|zug|bahnhof"),
            ("plaza", r"begrussung|vorstellen|kennenlernen"),
            ("libre", r"frei (?:reden|sprechen)|unterhalten|smalltalk"),
        ):
            if has(pattern, s) and not has(
                r"wie heisst|wie sagt|wie sage|was bedeutet|was heisst|auf spanisch|bestellen|haben|trinken",
                s,
            ):
                return "switch-" + topic
    if has(
        r"noch eine mini ?runde|noch eine runde|(?:lass uns|konnen wir|wir wollen) (?:das )?(?:bitte )?noch ?mal (?:das )?wiederholen",
        s,
    ):
        return "again"
    if has(
        r"noch ?mal von (?:vorn|vorne|anfang)|von (?:vorn|vorne) anfangen|von (?:neu[e]?m|vorne)|neustart|wieder von anfang|empezamos de nuevo|wiederholen wir (?:die runde|die szene)",
        s,
    ):
        return "again"
    if has(r"langsamer|langsam|mas despacio|mas lento|despacito|etwas langsamer", s):
        return "slow"
    if has(
        r"ubersetz(?:en|e|ung)?(?: (?:das|es|bitte|mir|mal|den satz|noch ?mal))*$|auf deutsch$|en aleman$|(?:und )?was (?:genau )?(?:heiss\w*|bedeutet) (?:das|es|der satz|die frage)(?: (?:genau|jetzt|auf deutsch|noch ?mal|denn|bitte|eigentlich))*$|was hast du (?:gerade )?(?:gesagt|gefragt)|que significa (?:eso|esto)$|nicht verstanden|verstehe? (?:das |ich |dich |es )?nicht|no (?:lo )?(?:entiendo|he entendido|comprendo)",
        s,
    ):
        if has(r"was (?:heiss\w*|bedeutet) (?!(?:das|es|die frage|der satz)\b)\w+", s):
            return "ask"
        return "translate"
    if has(
        r"was (?:heisst|bedeutet)|que significa|como se pronuncia|sage ich das richtig|ist das richtig|richtig gesagt|richtig ausgesprochen|war das richtig|warum ist|kann (?:man|ich) auch|kann (?:man|ich) das",
        s,
    ):
        return "ask"
    if has(
        r"(?:ich )?weiss (?:es |das )?nicht|das kenne ich (?:alles )?noch nicht|mir fallt (?:es|das) nicht ein|das ist (?:noch )?zu schwer|keine ahnung|hilfe|hilf mir|gib mir (?:einen )?(?:tipp|beispiel)|ein beispiel|vorsprechen|was (?:soll|kann|muss|konnte) ich (?:jetzt |hier |da |denn )?(?:sagen|antworten)|ich komme nicht weiter|no (?:lo )?se|ayuda(?:me)?|una pista|wie (?:soll|kann) ich (?:darauf )?antworten",
        s,
    ):
        return "hint"
    if has(
        r"noch ?mal|noch einmal|wiederhol(?:e|en)?|repeat|otra vez|repite|repetir|puede repetirlo|puedes repetirlo|como dice|perdon$",
        s,
    ):
        return "repeat"
    if has(
        r"noch eine mini ?frage|noch ein bisschen uben|noch mehr|mach mal weiter|^weiter$|uberspringen|weiter ?machen|weiter bitte|weiter geht s|nachste frage|weiter im (?:text|gesprach)|mach weiter|^bitte weiter$|seguimos|siguiente pregunta|weiter mit (?:der|dem)",
        s,
    ):
        return "skip" if practice else "continue"
    if has(
        r"deutsch|spanisch|was|ich|sagen|doch|dass|wie|wann|mag|wo|nein|wir|mochte|gern|kannst|heisst|hatte|meine|ist|welche|habe|schon|konnen|will|aber|mir|hat|oder|so etwas|machen|ein bisschen",
        s,
    ):
        return "ask" if has(r"wie|wo|wann|was|kannst|welche|oder|kann|ist", s) else "say"
    if (
        language == "de"
        and len(s.split()) >= 3
        and not has("hola|para|tengo|quiero|gracias|reserva|nombre|cuenta|como|que|por favor", s)
    ):
        return "ask"
    return ""
