"""One optional A2 follow-up per mission, with an example and translation.

The local model gets the first chance to adapt the new constraint. Keep a
reviewed alternative when it drops the constraint or simply asks the same
question again. No learner-provided names or other details are inserted.
"""
import re
from course_reference import normalize, count_people

# Setting, signal in a generated question, reviewed Spanish, German, possible answer.
# The order within a setting is the same as the three mission IDs in app/missions.js.
LINES = """
plaza|escribe|¿Cómo se escribe tu nombre de pila?|Wie schreibt man deinen Vornamen?|Ana se escribe A, ene, a.
plaza|ciudad|¿Qué es lo que más te gusta de tu ciudad?|Was gefällt dir an deiner Stadt am besten?|Me gustan los parques.
plaza|por que|¿Por qué quieres aprender español?|Warum möchtest du Spanisch lernen?|Porque quiero viajar por España.
despacio|deletreo|¿Te ayudo si te deletreo mi nombre?|Hilft es dir, wenn ich dir meinen Namen buchstabiere?|Sí, muy despacio, por favor.
despacio|farmacia|El mercado está junto a la plaza, frente a la farmacia. ¿Lo ves?|Der Markt ist neben dem Platz, gegenüber der Apotheke. Siehst du ihn?|Sí, ahora lo veo.
despacio|mas corta|Hay una ruta más corta. ¿Te la explico?|Es gibt einen kürzeren Weg. Soll ich ihn dir erklären?|Sí, despacio, por favor.
terraza|avena|Solo nos queda leche de avena. ¿Le va bien o prefiere otra bebida?|Wir haben nur noch Hafermilch. Passt das oder möchten Sie etwas anderes trinken?|Mejor un té, por favor.
terraza|diez minutos|El pedido tarda diez minutos. ¿Puede esperar?|Die Bestellung dauert zehn Minuten. Können Sie warten?|Tengo prisa. ¿Hay algo listo?
terraza|integral|No queda pan blanco. ¿Le preparo la tostada con pan integral?|Wir haben kein Weißbrot mehr. Soll ich den Toast mit Vollkornbrot machen?|Sí, con tomate, por favor.
playa|grandes|Solo quedan botellas grandes. ¿Prefiere un vaso de agua?|Es gibt nur noch große Flaschen. Möchten Sie lieber ein Glas Wasser?|Prefiero una botella grande.
playa|atun|Tenemos bocadillos de atún o de queso. ¿Cuál prefiere?|Wir haben belegte Brote mit Thunfisch oder Käse. Welches möchten Sie?|Uno de queso, por favor.
playa|bolsas|No tengo bolsas. ¿Le hago dos paquetes pequeños?|Ich habe keine Tüten. Soll ich Ihnen zwei kleine Päckchen machen?|Sí, así los puedo llevar.
entradas|completa|La próxima visita está completa. ¿Le viene bien la de la tarde?|Die nächste Führung ist ausgebucht. Passt Ihnen die am Nachmittag?|Sí. ¿A qué hora empieza?
entradas|guia|La visita es en español. ¿Prefiere entrar sin guía?|Die Führung ist auf Spanisch. Möchten Sie lieber ohne Führung hineingehen?|Prefiero la visita en español.
entradas|taquilla|Para pagar con tarjeta hay que ir a la otra taquilla. ¿Prefiere pagar aquí en efectivo?|Für Kartenzahlung müssen Sie zum anderen Schalter. Möchten Sie hier lieber bar bezahlen?|Voy a la otra taquilla.
cuantos|terraza|Ahora solo hay sitio en la terraza. ¿Prefieren esperar una hora para comer dentro?|Jetzt ist nur auf der Terrasse Platz. Möchten Sie eine Stunde warten, um drinnen zu essen?|La terraza está bien.
cuantos|dos mesas|La mesa grande está ocupada. ¿Juntamos dos mesas?|Der große Tisch ist besetzt. Sollen wir zwei Tische zusammenschieben?|Sí, queremos estar juntos.
cuantos|vegetarian|¿Necesita alguien del grupo un menú vegetariano?|Braucht jemand aus der Gruppe ein vegetarisches Menü?|Sí, dos personas.
mesa|esperar|Su mesa aún no está lista. ¿Prefiere esperar o sentarse fuera?|Ihr Tisch ist noch nicht fertig. Möchten Sie warten oder draußen sitzen?|Preferimos sentarnos fuera.
mesa|silla|Solo queda una mesa para dos. ¿Le añadimos una silla?|Es ist nur noch ein Zweiertisch frei. Sollen wir einen Stuhl dazustellen?|Sí, así cabemos los tres.
mesa|llover|Ha empezado a llover. ¿Le parece bien una mesa junto a la ventana?|Es hat angefangen zu regnen. Wäre Ihnen ein Tisch am Fenster recht?|Sí, junto a la ventana.
tranquila|patio|La sala pequeña está llena. ¿Prefiere una mesa en el patio?|Der kleine Raum ist voll. Möchten Sie lieber einen Tisch im Innenhof?|Sí, si es tranquilo.
tranquila|otro plato|La ensalada ya está preparada. ¿Le recomiendo otro plato sin cebolla?|Der Salat ist schon zubereitet. Soll ich Ihnen ein anderes Gericht ohne Zwiebeln empfehlen?|Sí. ¿Qué me recomienda?
tranquila|cada|Para separar la cuenta, ¿qué ha pedido cada persona?|Was hat jede Person bestellt, damit ich die Rechnung aufteilen kann?|Yo he pedido la ensalada.
camino|cerrada|La calle principal está cerrada. Gire a la derecha y siga recto. ¿Ve la plaza?|Die Hauptstraße ist gesperrt. Biegen Sie rechts ab und gehen Sie geradeaus. Sehen Sie den Platz?|No. ¿Puede repetirlo?
camino|autobus|Hay dos estaciones. ¿Busca la de tren o la de autobuses?|Es gibt zwei Bahnhöfe. Suchen Sie den Zug- oder den Busbahnhof?|La de tren, por favor.
camino|cambiado|La parada ha cambiado de sitio. Está frente al hotel. ¿Sabe dónde está?|Die Haltestelle wurde verlegt. Sie ist gegenüber dem Hotel. Wissen Sie, wo das ist?|No. ¿Por dónde voy?
tren|cambio|El tren directo está completo. ¿Le sirve uno con un cambio?|Der direkte Zug ist ausgebucht. Geht für Sie eine Verbindung mit einem Umstieg?|Sí. ¿Dónde cambio de tren?
tren|tarde|Por la mañana no quedan plazas de vuelta. ¿Le va bien volver por la tarde?|Für die Rückfahrt am Vormittag sind keine Plätze mehr frei. Passt Ihnen eine Rückfahrt am Nachmittag?|Sí, después de las cinco.
tren|cambio|Hay un cambio de andén. Ahora es el cuatro. ¿Puede repetir el número?|Es gibt einen Bahnsteigwechsel. Jetzt ist es die Vier. Können Sie die Nummer wiederholen?|Sí, el andén cuatro.
checkin|maleta|Su habitación aún no está lista. ¿Le guardo la maleta?|Ihr Zimmer ist noch nicht fertig. Soll ich Ihren Koffer aufbewahren?|Sí. ¿Cuándo puedo volver?
checkin|camas|No queda una cama doble. ¿Le sirven dos camas individuales?|Es ist kein Doppelbett mehr frei. Gehen für Sie zwei Einzelbetten?|Sí, para dos noches.
checkin|llevar|Si sale antes de las siete, ¿le preparo el desayuno para llevar?|Wenn Sie vor sieben Uhr gehen, soll ich Ihnen das Frühstück zum Mitnehmen einpacken?|Sí, salgo a las seis.
apartamento|puertas|Hay dos puertas. Las llaves están junto a la azul. ¿La ves?|Es gibt zwei Türen. Die Schlüssel sind neben der blauen. Siehst du sie?|Solo veo la puerta roja.
apartamento|tecnico|El técnico puede venir a las diez o a las cuatro. ¿Qué hora te viene mejor?|Der Techniker kann um zehn oder um vier kommen. Wann passt es dir besser?|A las cuatro, por favor.
apartamento|limpieza|A las once viene el servicio de limpieza. ¿Te guardo la maleta en recepción?|Um elf kommt der Reinigungsdienst. Soll ich deinen Koffer an der Rezeption aufbewahren?|Sí, vuelvo a la una.
mercado|grandes|Solo quedan manzanas grandes. ¿Quiere otra fruta?|Es gibt nur noch große Äpfel. Möchten Sie anderes Obst?|Entonces prefiero naranjas.
mercado|medio kilo|Pesa un poco más de medio kilo. ¿Se lo dejo así?|Es wiegt etwas mehr als ein halbes Kilo. Soll ich es so lassen?|Sí. ¿Cuánto es?
mercado|zumo|Tengo dos tipos de naranjas. ¿Las quiere para zumo o para comer?|Ich habe zwei Sorten Orangen. Möchten Sie sie für Saft oder zum Essen?|Para hacer zumo.
regatear|efectivo|Puedo bajar un poco el precio si paga en efectivo. ¿Le parece bien?|Ich kann mit dem Preis etwas runtergehen, wenn Sie bar bezahlen. Ist das in Ordnung?|Sí. ¿Cuánto cuesta entonces?
regatear|dos bolsos|Si se lleva los dos bolsos hoy, le hago un descuento. ¿Le interesa?|Wenn Sie heute beide Taschen nehmen, gebe ich Ihnen Rabatt. Haben Sie Interesse?|¿Cuánto cuestan los dos?
regatear|pequeno|Tengo un modelo más pequeño y barato. ¿Quiere verlo?|Ich habe ein kleineres und günstigeres Modell. Möchten Sie es sehen?|No, gracias. Solo estoy mirando.
charla|diferente|¿Qué te parece diferente de tu ciudad?|Was kommt dir anders vor als in deiner Stadt?|Aquí hace más calor.
charla|semana mas|Si tienes una semana más, ¿qué otros sitios quieres visitar?|Wenn du noch eine Woche hast, welche Orte möchtest du noch besuchen?|Me gustaría visitar Granada.
charla|decidi|Cuando viajáis juntos, ¿cómo decidís qué hacer?|Wie entscheidet ihr, was ihr unternehmt, wenn ihr zusammen reist?|Cada día elige una persona.
cita|temprano|Mañana solo puedo quedar muy temprano. ¿Te viene bien?|Morgen kann ich mich nur sehr früh treffen. Passt dir das?|Sí, a las ocho.
cita|media hora|Voy a llegar un poco tarde. ¿Podemos quedar media hora después?|Ich werde etwas später kommen. Können wir uns eine halbe Stunde später treffen?|Sí. ¿A las seis y media?
cita|fuente|La fuente está en obras. ¿Dónde podemos vernos en vez de allí?|Am Brunnen wird gebaut. Wo können wir uns stattdessen treffen?|Delante de la cafetería.
final|ultimo autobus|El último autobús ya se ha ido. ¿Quiere ir andando al centro?|Der letzte Bus ist schon weg. Möchten Sie zu Fuß ins Zentrum gehen?|Sí. ¿Está lejos?
final|cerrada|La cafetería de la plaza está cerrada. ¿Qué hacemos ahora?|Das Café am Platz ist geschlossen. Was machen wir jetzt?|Vamos a dar un paseo.
final|ya ha pagado|Una persona ya ha pagado su bebida. ¿Cómo pagan el resto?|Eine Person hat ihr Getränk schon bezahlt. Wie bezahlen Sie den Rest?|Lo pagamos juntos.
maleta|parecidas|Tengo dos maletas parecidas. ¿Cómo puedo reconocer la suya?|Ich habe zwei ähnliche Koffer. Woran kann ich Ihren erkennen?|Lleva una cinta azul.
maleta|foto|La que tengo es de otro color. ¿Tiene una foto de la suya?|Der Koffer hier hat eine andere Farbe. Haben Sie ein Foto von Ihrem?|Sí, aquí tiene una foto.
maleta|recoger|¿Puede recogerla mañana o prefiere esperar aquí hoy?|Können Sie ihn morgen abholen oder möchten Sie heute hier warten?|Vuelvo mañana por la mañana.
escala|escala|Hoy solo queda un vuelo con escala. ¿Prefiere volar mañana sin escalas?|Heute gibt es nur noch einen Flug mit Zwischenstopp. Möchten Sie morgen lieber direkt fliegen?|Necesito viajar hoy.
escala|noche|Solo queda una plaza esta noche. ¿Le sirve?|Es gibt nur noch einen Platz heute Abend. Geht das für Sie?|Sí. ¿A qué hora sale?
escala|otra fila|Ese asiento ya no está disponible. ¿Le va bien otra fila?|Dieser Platz ist nicht mehr frei. Passt Ihnen eine andere Reihe?|Sí, si es de ventanilla.
panaderia|agotado|Se ha agotado el pan de siempre. ¿Quiere probar el integral?|Das übliche Brot ist ausverkauft. Möchten Sie das Vollkornbrot probieren?|Sí, una barra, por favor.
panaderia|sabor|La de chocolate no estará lista hasta mañana. ¿Le sirve otro sabor?|Die Schokoladentorte wird erst morgen fertig. Geht auch eine andere Geschmacksrichtung?|Sí. ¿Tiene una de fruta?
panaderia|bolsas|¿Le separo el pan y los dulces en dos bolsas?|Soll ich Ihnen das Brot und die süßen Teilchen in zwei getrennte Tüten packen?|No, todo en la misma bolsa.
tienda|otra tienda|No queda ese color aquí. ¿Quiere ver otro o esperamos a que llegue de otra tienda?|Diese Farbe ist hier ausverkauft. Möchten Sie eine andere sehen oder auf die Lieferung aus der anderen Filiale warten?|Prefiero esperar.
tienda|dos veces|¿Qué producto le hemos cobrado dos veces?|Welches Produkt haben wir Ihnen zweimal berechnet?|La camisa azul.
tienda|reserv|Su talla solo está disponible en otra tienda. ¿Quiere que se la reserve?|Ihre Größe gibt es nur in einer anderen Filiale. Soll ich sie für Sie reservieren?|Sí. ¿Dónde está la tienda?
bici|electricas|Solo quedan bicis eléctricas. ¿Prefiere una de esas o quiere esperar?|Es gibt nur noch E-Bikes. Möchten Sie eines davon oder wollen Sie warten?|Prefiero esperar una hora.
bici|parque|El carril junto al mar está cerrado. ¿Quiere ir por el parque?|Der Radweg am Meer ist gesperrt. Möchten Sie durch den Park fahren?|Sí. ¿Cómo llego al parque?
bici|dia completo|La tarifa de día completo puede salir más barata. ¿Cuántas horas necesita la bici?|Der Tagestarif kann günstiger sein. Für wie viele Stunden brauchen Sie das Rad?|La necesito cinco horas.
barco|fuera|Solo quedan dos plazas fuera. ¿Les van bien tres dentro del barco?|Draußen sind nur noch zwei Plätze frei. Passen Ihnen drei im Inneren des Boots?|Sí, queremos ir juntos.
barco|primera hora|Mañana solo quedan plazas a primera hora. ¿Prefiere venir otro día?|Morgen gibt es nur noch früh Plätze. Möchten Sie lieber an einem anderen Tag kommen?|Sí. ¿Y el viernes?
barco|corta|Se ha cancelado la ruta larga. ¿Le interesa una más corta de una hora?|Die lange Tour fällt aus. Interessiert Sie eine kürzere von einer Stunde?|Sí, una hora está bien.
picnic|trabajo|El sábado trabajo. ¿Podemos hacer el pícnic otro día?|Am Samstag arbeite ich. Können wir das Picknick auf einen anderen Tag legen?|Sí, el domingo me viene bien.
picnic|vasos|Nos faltan vasos. ¿Quién puede traerlos?|Uns fehlen Gläser. Wer kann sie mitbringen?|Yo llevo los vasos.
picnic|pequena|Mi casa es muy pequeña. ¿Conoces otro sitio cubierto?|Meine Wohnung ist sehr klein. Kennst du einen anderen überdachten Ort?|Podemos ir al mercado.
recuerdos|inesperado|¿Pasó algo inesperado durante la excursión?|Ist auf dem Ausflug etwas Unerwartetes passiert?|Sí, empezó a llover.
recuerdos|porque|A mí no me gustó el viaje porque había mucha gente. ¿Qué opinas tú y por qué?|Mir hat die Reise wegen der vielen Leute nicht gefallen. Was meinst du und warum?|Me gustó porque vi el mar.
recuerdos|foto|¿Puedes describirme una foto sin enseñármela?|Kannst du mir ein Foto beschreiben, ohne es mir zu zeigen?|Se ve el mar y una playa.
libre|sorpresa|¿Has tenido alguna sorpresa hoy?|Hast du heute eine Überraschung erlebt?|Sí, ha venido una amiga.
libre|empezaste|¿Cómo empezaste con esa afición?|Wie hast du mit diesem Hobby angefangen?|Empecé con un amigo.
libre|llueve|Si llueve, ¿qué otros planes tienes?|Wenn es regnet, was hast du sonst noch vor?|Si llueve, voy al museo.
"""
OPTIONS = {}
for entry in LINES.strip().splitlines():
    scene, signal, es, de, example = entry.split("|")
    OPTIONS.setdefault(scene, []).append((signal, es, de, example))


def appropriate(scene, index, history):
    """Postpone the twist if the guest asks a question, leaves or changes the plan."""
    if not history:
        return True
    latest = normalize(history[-1])
    if ("?" in history[-1] or "¿" in history[-1] or re.search(
            r"\b(adios|hasta luego|nada mas|no gracias|eso es todo|cuenta|cambie|mejor|en vez|"
            r"no quiero|ya no|otra cosa|no entiendo|no puedo|que hora|como llego|cuanto|donde|cuando)\b", latest)):
        return False
    if (scene,index) in {("barco",0),("mesa",1)}:
        return count_people(scene,history)==3
    if scene=="libre":
        subject=normalize(" ".join(history[1::2]))
        return bool(re.search([r"\b(hoy|dia|bien|mal|regular|estoy)\b",
                               r"\b(gusta|encanta|aficion|practico)\b",
                               r"\b(plan|planes|voy|vamos|quiero)\b"][index],subject))
    return True


def reviewed(scene, index, text):
    """Return a reviewed question if the new constraint is missing, else allow the model's line."""
    signal, es, de, example = OPTIONS[scene][index]
    value=normalize(text)
    if (signal in value and text.count("?")==1 and len(value.split())<=23
            and not (scene=="barco" and index==0 and not all(s in value for s in ("dos","tres","dentro")))):
        return None
    return dict(es=es, de=de, example=example)
