/* Only course content goes into the generated tutor reference. The client sends a
   scene ID and a case number. Here and on the PC the same prompt has the same meaning. */
(function(D){
'use strict';
const missions={};
function topic(id,extra,lines){
 const cases=lines.trim().split('\n').map(line=>{
   const [card,goal,es,de,answer,challenge]=line.trim().split('|');
   return {card,goal,es,de,example:answer||D.byCard[card].es,challenge};
 });
 const cards=[...new Set([...cases.map(v=>v.card),...extra.split(' '),...(D.byScene[id]?.turns||[]).map(t=>t.card)].filter(k=>k&&k!=='hotel-4'))];
 missions[id]={cards,cases};
}
topic('plaza','bien-1 nombre-3 nombre-5 nombre-6 viaje-6',
`nombre-1|Stell dich auf der Plaza vor.|¡Hola! Soy Ana. ¿Cómo te llamas?|Hallo! Ich bin Ana. Wie heißt du?||Pregunta cómo se escribe el nombre de pila, sin pedir el apellido.
nombre-4|Erzähl Ana, woher du kommst.|¡Buenas! ¿De dónde eres?|Hallo! Woher kommst du?||Pregunta qué le gusta de su ciudad.
viaje-6|Erzähl Ana, welche Sprache du lernst.|¡Hola! ¿Estudias español?|Hallo! Lernst du Spanisch?|Sí, estoy aprendiendo español.|Pregunta por qué quiere aprender español.`);
topic('despacio','repite-1 repite-2 nombre-1 nombre-4',
`repite-6|Bitte Lucía, die Frage zu wiederholen.|¿Cómo te llamas?|Wie heißt du?||Pregunta si prefiere que deletrees tu nombre.
repite-5|Bitte um ein langsameres Tempo.|El mercado está junto a la plaza.|Der Markt ist neben dem Platz.||Al repetir la indicación, añade un punto de referencia.
repite-3|Sag, dass du die Richtung nicht verstehst.|Gira en la segunda esquina. ¿Vale?|Bieg an der zweiten Ecke ab. In Ordnung?||Ofrece explicar otra ruta más corta.`);
topic('terraza','cafe-1 cafe-2 cafe-4 cafe-5 agua-1 agua-4 tostada-1 cuenta-2 cuenta-5 pagar-4 pan-3',
`cafe-3|Bestell einen Milchkaffee im Straßencafé.|Buenos días. ¿Qué desea tomar?|Guten Morgen. Was möchten Sie trinken?||Solo queda leche de avena. Ofrece otra bebida.
cuenta-2|Du hast es eilig. Bestell etwas zum Mitnehmen.|¡Hola! ¿Para aquí o para llevar?|Hallo! Für hier oder zum Mitnehmen?||El pedido tarda diez minutos. Pregunta si puede esperar.
tostada-1|Bestell ein kleines Frühstück auf der Terrasse.|¿Qué le apetece desayunar?|Was möchten Sie frühstücken?||No queda pan blanco. Ofrece pan integral.`);
topic('playa','agua-1 agua-3 agua-4 cuenta-1 cuenta-6 cafe-3 tostada-6 pan-5',
`agua-5|Kauf Wasser für den Weg zum Strand.|Hace calor. ¿Qué quiere beber?|Es ist heiß. Was möchten Sie trinken?||Solo quedan botellas grandes. Ofrece un vaso como alternativa.
tostada-4|Hol einen Imbiss für den Strand.|¿Qué le pongo para comer?|Was darf es zu essen sein?||Solo hay dos rellenos. Pide que elija entre atún y queso.
cuenta-2|Nimm deine Bestellung mit ans Meer.|El pedido está listo. ¿Para llevar?|Die Bestellung ist fertig. Zum Mitnehmen?|Sí, para llevar, por favor.|No hay bolsas. Propón dos paquetes pequeños.`);
topic('entradas','quince-6 veinte-6 cinco-3 cinco-4 diez-1 pagar-4 cuenta-6 puerto-2',
`cinco-3|Kauf zwei Eintrittskarten fürs Museum.|¿Cuántas entradas quiere?|Wie viele Eintrittskarten möchten Sie?|Dos entradas, por favor.|La próxima visita está completa. Ofrece la de la tarde.
veinte-6|Erfrage den Gesamtpreis für drei Karten.|Son cuatro euros por persona.|Das macht vier Euro pro Person.|Tres entradas. ¿Cuánto es en total?|La visita guiada es en español. Pregunta si prefiere entrar sin guía.
pagar-4|Bezahle die Museumskarten mit Karte.|¿Cómo quiere pagar las entradas?|Wie möchten Sie die Eintrittskarten bezahlen?||El lector de tarjetas está en la otra taquilla. Ofrece efectivo aquí.`);
topic('cuantos','reserva-3 reserva-4 encargo-3 hora-4 quince-6 veinte-6 reserva-5',
`reserva-3|Reserviere für drei Personen.|¿Para cuántas personas es la reserva?|Für wie viele Personen ist die Reservierung?||Solo hay sitio en la terraza. Ofrece una hora más tarde dentro.
reserva-4|Ändere die Reservierung auf vier Personen.|Ha cambiado la reserva. ¿Cuántos son ahora?|Die Reservierung hat sich geändert. Wie viele sind Sie jetzt?||La mesa grande está ocupada. Propón dos mesas juntas.
encargo-3|Melde sechs Gäste zum Gruppenmenü an.|¿Para cuántos preparo el menú?|Für wie viele soll ich das Menü vorbereiten?||Pregunta si algún invitado necesita un menú vegetariano.`);
topic('mesa','reserva-2 reserva-5 carta-1 carta-2 carta-5 cuenta-3 pagar-4 agua-1 agua-4 hotel-1',
`reserva-1|Melde dich mit deiner Reservierung im Restaurant.|Buenas tardes. ¿Tiene una reserva?|Guten Tag. Haben Sie reserviert?|Sí, tengo una reserva.|La mesa no está lista. Ofrece esperar o sentarse fuera.
reserva-3|Such einen Tisch für drei Personen.|Buenas noches. ¿Cuántos son?|Guten Abend. Wie viele sind Sie?||Solo queda una mesa para dos. Ofrece añadir una silla.
reserva-6|Bitte um einen Tisch auf der Terrasse.|¿Prefiere dentro o en la terraza?|Möchten Sie lieber drinnen oder auf der Terrasse sitzen?||Se ha puesto a llover. Propón una mesa junto a la ventana.`);
topic('tranquila','nueces-1 nueces-3 nueces-4 nueces-5 carta-1 carta-2 carta-5 cuenta-3 pagar-2',
`reserva-5|Bitte um einen ruhigeren Tisch.|¿Le gusta esta mesa?|Gefällt Ihnen dieser Tisch?||La zona tranquila está llena. Ofrece una mesa en el patio.
nueces-3|Bestell einen Salat ohne Zwiebeln.|¿Cómo quiere la ensalada?|Wie möchten Sie den Salat?||La ensalada ya está preparada. Ofrece otro plato.
pagar-3|Teilt am Ende die Rechnung auf.|¿Pagan juntos?|Zahlen Sie zusammen?|No, por separado, por favor.|Pregunta qué pidió cada persona para separar las cuentas.`);
topic('camino','centro-1 centro-6 derecha-2 derecha-4 derecha-5 derecha-6 repite-6',
`centro-2|Frag nach dem Weg ins Zentrum.|¡Hola! ¿Qué busca?|Hallo! Was suchen Sie?||La calle principal está cerrada. Explica un desvío corto.
centro-3|Du willst zum Bahnhof. Frag nach dem Weg.|Buenos días. ¿Adónde quiere ir?|Guten Morgen. Wohin möchten Sie?||Hay dos estaciones. Averigua si busca el tren o el autobús.
centro-4|Finde die Bushaltestelle in der Nähe.|Disculpe, ¿necesita ayuda?|Entschuldigung, brauchen Sie Hilfe?||La parada ha cambiado de sitio. Explica dónde está ahora.`);
topic('tren','billete-2 billete-4 hora-6 cuenta-5 retraso-1 retraso-4',
`billete-1|Kauf eine Fahrkarte nach Madrid.|Buenos días. ¿Adónde viaja?|Guten Morgen. Wohin reisen Sie?||El tren directo está completo. Ofrece viajar con un cambio.
billete-3|Kauf eine Fahrkarte für Hin- und Rückfahrt.|¿Solo ida o ida y vuelta?|Nur hin oder hin und zurück?||No queda sitio para la vuelta por la mañana. Propón otro horario.
billete-5|Finde den Bahnsteig für deinen Zug.|Su tren sale a las cinco. ¿Alguna duda?|Ihr Zug fährt um fünf ab. Noch Fragen?||Anuncia un cambio de andén y pide confirmación.`);
topic('checkin','reserva-1 hotel-1 reserva-3 hotel-2 hotel-6 llave-1 llave-2 salida-3',
`reserva-2|Sag, auf welchen Namen du gebucht hast.|Buenas tardes. ¿A qué nombre está la reserva?|Guten Tag. Auf welchen Namen ist die Reservierung?|A nombre de Ana.|La habitación todavía no está lista. Ofrece guardar la maleta.
hotel-3|Gib an der Rezeption die Zahl der Nächte an.|Bienvenido. ¿Cuántas noches se queda?|Willkommen. Wie viele Nächte bleiben Sie?|Dos noches.|Ofrece dos camas individuales en vez de una cama doble.
hotel-5|Frag nach dem Frühstück im Hotel.|Aquí tiene la llave. ¿Alguna pregunta?|Hier ist der Schlüssel. Noch eine Frage?||El huésped sale antes de las siete. Ofrece desayuno para llevar si tiene que salir temprano.`);
topic('apartamento','piso-1 piso-3 piso-4 piso-6 salida-1 salida-4 repite-6',
`piso-2|Frag am Telefon nach dem Schlüssel.|Hola, soy Julia. ¿Ya estás aquí?|Hallo, ich bin Julia. Bist du schon hier?|Sí. ¿Dónde recojo las llaves?|Aclara cómo distinguir dos puertas de colores diferentes.
piso-5|Melde das fehlende warme Wasser.|Hola, ¿va todo bien en el piso?|Hallo, ist in der Wohnung alles in Ordnung?|No hay agua caliente.|Propón dos horarios para la visita del técnico.
salida-3|Lass vor der Abreise deinen Koffer da.|Buenos días. ¿A qué hora te vas?|Guten Morgen. Wann gehst du?|A las diez. ¿Puedo dejar aquí la maleta?|El piso se limpia a las once. Ofrece guardar la maleta en otro lugar.`);
topic('mercado','fruta-6 fruta-3 precio-2 pagar-4 cuenta-6',
`fruta-4|Kauf zwei Äpfel am Marktstand.|Buenos días. ¿Qué fruta quiere?|Guten Morgen. Welches Obst möchten Sie?||Solo quedan manzanas grandes. Ofrece otra fruta.
fruta-2|Bestell Tomaten für einen Salat.|¿Cuántos tomates le pongo?|Wie viele Tomaten darf ich Ihnen geben?||Averigua si acepta un poco más de medio kilo.
fruta-1|Hol Orangen für einen Saft.|¡Hola! ¿Qué le apetece hoy?|Hallo! Worauf haben Sie heute Lust?||Pregunta si las quiere para zumo o para comer.`);
topic('regatear','precio-1 precio-3 precio-5 llevo-1 llevo-3 llevo-4 llevo-6',
`precio-4|Handle auf dem Flohmarkt einen Preis aus.|El bolso cuesta veinte euros.|Die Tasche kostet zwanzig Euro.||Ofrece una rebaja pequeña solo si paga en efectivo.
precio-6|Frag nach einem Rabatt für zwei Taschen.|¿Le gustan estos dos bolsos?|Gefallen Ihnen diese beiden Taschen?|Sí. ¿Hay algún descuento?|Ofrece un precio especial si se lleva ambos bolsos hoy.
llevo-5|Der Preis ist zu hoch. Lehne höflich ab.|Son veinte euros. ¿Se lo lleva?|Das sind zwanzig Euro. Nehmen Sie die Tasche?||Ofrece un modelo más pequeño y acepta una negativa.`);
topic('charla','viaje-1 viaje-2 viaje-4 viaje-6 gusta-1 gusta-3 planes-2 opinar-5',
`gusta-2|Erzähl Alba, was dir am Urlaubsort gefällt.|¿Qué te gusta de aquí?|Was gefällt dir hier?||Pregunta por una diferencia con su ciudad.
viaje-4|Erzähl, wie lange du am Meer bleibst.|¿Cuánto tiempo te quedas aquí?|Wie lange bleibst du hier?||Pregunta qué cambiaría con una semana más.
viaje-5|Erzähl, mit wem du unterwegs bist.|¿Con quién viajas?|Mit wem reist du?||Pregunta cómo deciden juntos qué hacer.`);
topic('cita','despedida-2 despedida-3 despedida-6 planes-3 planes-4 planes-6 invitar-4',
`despedida-1|Heute hast du keine Zeit. Verschieb das Treffen.|¿Tomamos algo esta tarde?|Gehen wir heute Nachmittag etwas trinken?||Mañana solo puedes quedar muy temprano.
planes-4|Schlage eine Uhrzeit für euer Treffen vor.|¿A qué hora nos vemos?|Um wie viel Uhr sehen wir uns?||Pide retrasar la cita media hora.
planes-5|Vereinbart einen Treffpunkt auf dem Platz.|¿Dónde quedamos mañana?|Wo treffen wir uns morgen?||La fuente está en obras. Busca otro punto de encuentro.`);
topic('final','hotel-1 reserva-1 reserva-3 reserva-6 cuenta-3 pagar-3 planes-4',
`centro-2|Frag an der Rezeption nach dem Zentrum.|Buenas tardes. ¿Adónde quiere ir?|Guten Tag. Wohin möchten Sie gehen?||El último autobús ya se ha ido. Ofrece otra opción.
planes-3|Lade Alba in der Stadt auf einen Kaffee ein.|¡Qué alegría verte! ¿Qué hacemos?|Schön, dich zu sehen! Was machen wir?||El café de la plaza está cerrado. Propón otra cosa.
pagar-3|Bitte nach dem Abendessen um getrennte Rechnungen.|¿Cómo quieren pagar la cena?|Wie möchten Sie das Abendessen bezahlen?||Una persona ya ha pagado su bebida. Pregunta por el resto.`);
topic('maleta','equipaje-1 equipaje-2 equipaje-4 equipaje-5 color-2 color-3 color-6 piso-6',
`equipaje-1|Melde, dass dein Koffer fehlt.|Buenas tardes. ¿Qué ha pasado?|Guten Tag. Was ist passiert?||Hay dos maletas parecidas. Pide una característica distintiva.
color-1|Beschreibe deinen Koffer am Schalter.|¿De qué color es su maleta?|Welche Farbe hat Ihr Koffer?||La maleta encontrada es de otro color. Pregunta si hay una foto.
color-4|Erkläre, woran man deinen Koffer erkennt.|¿Cómo reconozco su maleta?|Woran erkenne ich Ihren Koffer?||Averigua si podría recogerla mañana o prefiere esperar hoy.`);
topic('escala','retraso-1 retraso-3 retraso-4 retraso-5 retraso-6 vuelo-4 vuelo-5 billete-4',
`retraso-2|Erkläre, dass du den Anschluss verpasst hast.|Hola. ¿Qué ha pasado con su vuelo?|Hallo. Was ist mit Ihrem Flug passiert?||Hoy solo queda un vuelo con escala. Ofrece mañana un vuelo directo.
retraso-3|Finde für heute einen Ersatzflug.|Su vuelo se ha cancelado.|Ihr Flug wurde abgesagt.||Queda una sola plaza por la noche. Pregunta si le sirve.
vuelo-5|Wähle einen Sitzplatz für den neuen Flug.|¿Pasillo o ventanilla?|Gang oder Fenster?||El asiento elegido ya no está disponible. Ofrece otra fila.`);
topic('panaderia','pan-2 pan-3 pan-4 pan-5 pan-6 encargo-2 encargo-3 encargo-4 encargo-5 cuenta-2 pagar-4',
`pan-1|Hol Brot für das Frühstück.|¡Buenos días! ¿Qué le doy?|Guten Morgen! Was darf es sein?||El pan de siempre se ha agotado. Ofrece una alternativa.
encargo-1|Bestell eine Geburtstagstorte vor.|Hola. ¿Qué quiere encargar?|Hallo. Was möchten Sie vorbestellen?||La tarta de chocolate solo está lista mañana. Propón otro sabor.
cuenta-2|Nimm dein Gebäck mit zum Strand.|¿Los cruasanes son para aquí o para llevar?|Sind die Croissants für hier oder zum Mitnehmen?||Pregunta si separas lo dulce del pan en dos bolsas.`);
topic('tienda','cambio-2 cambio-4 cambio-5 cambio-6 talla-2 talla-3 talla-4 ticket-3 ticket-4 ticket-5',
`cambio-1|Tausche im Laden ein Hemd um.|Buenas tardes. ¿Qué necesita?|Guten Tag. Was brauchen Sie?||No queda el mismo color. Ofrece otro color o esperar.
ticket-2|Kläre einen Fehler auf dem Kassenbon.|Aquí tiene el recibo. ¿Todo bien?|Hier ist der Beleg. Alles in Ordnung?||Pide que explique qué se ha cobrado dos veces.
talla-3|Bitte um eine andere Größe beim Umtausch.|¿Qué talla necesita ahora?|Welche Größe brauchen Sie jetzt?||La talla solo está disponible en otra tienda. Ofrece reservarla.`);
topic('bici','alquiler-1 alquiler-3 alquiler-4 alquiler-5 alquiler-6 ruta-1 ruta-2 ruta-5 ruta-6 pagar-4',
`alquiler-1|Leih dir ein Rad für den Nachmittag.|¡Hola! ¿En qué puedo ayudarle?|Hallo! Wie kann ich Ihnen helfen?||Solo quedan dos bicicletas eléctricas. Pregunta si prefiere esperar.
ruta-3|Finde eine kurze Radtour am Meer.|¿Prefiere una ruta larga o corta?|Möchten Sie eine lange oder eine kurze Tour?||El carril junto al mar está cerrado. Ofrece el parque.
alquiler-5|Frag nach dem Stundenpreis für das Rad.|Tenemos bicis de paseo. ¿Alguna pregunta?|Wir haben Stadträder. Noch eine Frage?||Ofrece la tarifa de día completo si sale más barata.`);
topic('barco','puerto-1 puerto-2 puerto-3 puerto-4 puerto-5 puerto-6 viento-3 viento-4 viento-5 veinte-6 pagar-4',
`reserva-3|Sichere drei Plätze für die Bootsfahrt.|¿Para cuántas personas quiere el paseo?|Für wie viele Personen möchten Sie die Fahrt?||Solo quedan dos plazas fuera. Ofrece tres dentro.
viento-4|Die Fahrt fällt aus. Vereinbart einen Ersatztermin.|Hoy no salimos. Hace viento.|Heute fahren wir nicht raus. Es ist windig.||Mañana solo hay plazas a primera hora. Propón otro día.
puerto-3|Finde heraus, wie lange die Bootsfahrt dauert.|Hay un paseo a las once. ¿Alguna duda?|Es gibt eine Fahrt um elf. Noch eine Frage?||La ruta larga se ha cancelado. Ofrece un paseo de una hora.`);
topic('picnic','invitar-1 invitar-3 invitar-4 invitar-5 invitar-6 compartir-1 compartir-2 compartir-3 compartir-4 compartir-5 compartir-6 planes-4',
`invitar-1|Lade Alba am Wochenende zum Picknick ein.|¿Qué hacemos el sábado?|Was machen wir am Samstag?||El sábado trabajas. Busca otro día con el viajero.
compartir-1|Teilt auf, wer zum Picknick was mitbringt.|Yo llevo fruta. ¿Y tú?|Ich bringe Obst mit. Und du?||Faltan vasos. Pide que alguien los traiga.
compartir-6|Findet eine Alternative für ein Picknick bei Regen.|¿Y si llueve el domingo?|Und wenn es am Sonntag regnet?||Tu casa es muy pequeña. Propón un lugar cubierto distinto.`);
topic('recuerdos','ayer-1 ayer-2 ayer-3 ayer-4 ayer-5 ayer-6 opinar-1 opinar-2 opinar-3 opinar-4 opinar-5 opinar-6',
`ayer-1|Erzähl, wo du gestern warst.|¿Adónde fuiste ayer?|Wohin bist du gestern gegangen?||Pregunta por una cosa inesperada que pasó allí.
opinar-1|Erzähl, wie der Ausflug war.|¿Qué tal la excursión?|Wie war der Ausflug?||Pide una razón concreta y comparte una opinión diferente.
ayer-5|Erzähl Alba von deinen Urlaubsfotos.|¿Hiciste fotos en el viaje?|Hast du auf der Reise Fotos gemacht?|Sí, hice muchas fotos.|Pide que describa una foto para alguien que no la ve.`);
topic('libre','viaje-1 viaje-4 gusta-2 gusta-3 nombre-4 planes-2 opinar-1',
`bien-3|Erzähl Alba, wie es dir heute geht.|¡Hola! ¿Qué tal estás?|Hallo! Wie geht es dir?||Si habla de su día, pregunta por un detalle inesperado.
gusta-4|Erzähl, was du gern machst.|¿Qué te gusta hacer?|Was machst du gern?||Si menciona una afición, pregunta cómo empezó.
planes-2|Sprich über deine Pläne für heute.|¿Qué planes tienes para hoy?|Was hast du heute vor?||Si menciona un plan, pregunta por una alternativa si llueve.`);
D.missions=missions;
})(Dilo);
