/* Chapters 9–12 follow the first travel story. Append-only IDs keep existing courses portable. */
(function(D){
'use strict';
const {chapter,lesson,scene}=D;
chapter('Am Flughafen','Beschreibe dein Gepäck und finde bei einer Verspätung einen anderen Flug.','Plane','Málaga',18,22);

lesson('vuelo','Vor dem Abflug','Finde den richtigen Schalter und wähle deinen Platz.',
`¿Dónde está el mostrador?|Wo ist der Schalter?|Mostrador endet auf ein betontes dor.
Quiero facturar esta maleta.|Ich möchte diesen Koffer aufgeben.|Facturar bedeutet am Flughafen Gepäck aufgeben.
Solo llevo equipaje de mano.|Ich habe nur Handgepäck dabei.|Equipaje de mano ist das Handgepäck.
Un asiento de pasillo, por favor.|Einen Gangplatz, bitte.|Pasillo heißt Gang. Das ll klingt oft wie ein j.
Prefiero la ventanilla.|Ich sitze lieber am Fenster.|Die kleine Scheibe im Flugzeug heißt ventanilla.
¿A qué hora empieza el embarque?|Wann beginnt das Einsteigen?|Embarque ist das Boarding. Betone bar.`,
['Vorlieben mit preferir','Bei preferir wird das e in der betonten Silbe zu ie. Du sagst prefiero für dich und prefiere zu einem Gast, den du siezt.','¿Prefiere pasillo o ventanilla?','Sitzen Sie lieber am Gang oder am Fenster?','Yo ___ la ventanilla.','prefiero','prefiere','preferimos','Yo braucht die Form prefiero.'],
['El vuelo sale a las diez. El embarque empieza a las nueve y media.','Der Flug geht um zehn. Das Einsteigen beginnt um halb zehn.','Wann beginnt das Einsteigen?','Um halb zehn','Um zehn','Um halb elf'],
`¿Qué equipaje lleva?|Welches Gepäck haben Sie dabei?|3|Sag, dass du nur Handgepäck hast.|Llevo solo equipaje de mano.
¿Dónde prefiere sentarse?|Wo sitzen Sie lieber?|4|Bitte um einen Gangplatz.|En el pasillo, por favor.`);

lesson('equipaje','Wo ist der Koffer?','Melde am Schalter, dass dein Koffer fehlt.',
`No encuentro mi maleta.|Ich finde meinen Koffer nicht.|In encuentro hörst du ein ue wie in puedo.
Vengo de Berlín.|Ich komme aus Berlin.|Mit vengo de nennst du hier den Abflugort.
La cinta está vacía.|Das Gepäckband ist leer.|Vacía hat drei Silben. Betone das i.
Mi equipaje no ha llegado.|Mein Gepäck ist nicht angekommen.|Das h in ha bleibt stumm. Sprich ha llegado als Einheit.
Aquí está el resguardo.|Hier ist der Gepäckbeleg.|Mit resguardo meinst du den Beleg, den du beim Aufgeben bekommst.
¿Cuándo llega la maleta?|Wann kommt der Koffer an?|Mit cuándo fragst du nach dem Zeitpunkt.`,
['Was eben passiert ist','Mit ha und der Form auf -ado sagst du, was mit einem Gegenstand passiert ist. Vor ha steht die Verneinung no.','Mi maleta no ha llegado.','Mein Koffer ist nicht angekommen.','El equipaje no ___ llegado.','ha','he','han','El equipaje ist Einzahl. Darum passt ha.'],
['Las maletas de Berlín salen por la cinta cinco. Las de Roma, por la dos.','Die Koffer aus Berlin kommen auf Band fünf, die aus Rom auf Band zwei.','Du kommst aus Berlin. Zu welchem Band gehst du?','Band fünf','Band zwei','Band zwölf'],
`Buenas tardes. ¿Qué ha pasado?|Guten Tag. Was ist passiert?|1|Du findest deinen Koffer nicht.|No puedo encontrar mi maleta.
¿De dónde viene?|Woher kommen Sie?|2|Nenne Berlin als Abflugort.|De Berlín.`);

lesson('color','Den Koffer beschreiben','Erkläre, woran man dein Gepäck erkennt.',
`Es de color naranja.|Er ist orange.|De color plus Farbe funktioniert bei ganz verschiedenen Gegenständen.
Es una maleta pequeña.|Es ist ein kleiner Koffer.|Pequeña passt sich an das weibliche maleta an.
Tiene cuatro ruedas.|Er hat vier Rollen.|Das r am Anfang von ruedas wird gerollt.
Lleva una cinta azul.|Er hat ein blaues Band.|Cinta kann ein kleines Band oder das Gepäckband sein.
Es de mi hermana.|Er gehört meiner Schwester.|De zeigt hier, wem der Gegenstand gehört.
Sí, esa es la mía.|Ja, das ist meiner.|La mía bezieht sich auf die weibliche maleta. Betone das i.`,
['Meine, deine, unsere','Hast du maleta schon genannt, kannst du la mía sagen. Bei einem Rucksack, la mochila, passt ebenfalls la mía. Bei el bolso heißt es el mío.','La maleta azul es la mía.','Der blaue Koffer gehört mir.','Esa maleta es ___ mía.','la','el','los','Maleta ist weiblich und steht in der Einzahl.'],
['Hay dos maletas pequeñas. La naranja tiene cuatro ruedas. La roja tiene dos.','Es gibt zwei kleine Koffer. Der orange hat vier Rollen. Der rote hat zwei.','Welcher Koffer hat zwei Rollen?','Der rote','Der orange','Beide'],
`¿De qué color es su maleta?|Welche Farbe hat Ihr Koffer?|1|Beschreibe ihn als orange.|Es naranja.
¿Tiene alguna marca especial?|Hat er ein besonderes Merkmal?|4|Er hat ein blaues Band.|Tiene una cinta azul.`);

lesson('retraso','Der Flug hat Verspätung','Frag nach einer Alternative und der neuen Abflugzeit.',
`Mi vuelo lleva retraso.|Mein Flug hat Verspätung.|Llevar retraso ist ein fester Ausdruck für Verspätung.
He perdido la conexión.|Ich habe den Anschluss verpasst.|Perdido kommt von perder, verlieren oder verpassen.
¿Hay otro vuelo hoy?|Gibt es heute noch einen Flug?|Vor otro steht hier kein un.
¿Puedo cambiar el billete?|Kann ich das Ticket umbuchen?|Hinter puedo bleibt cambiar in der Grundform.
Mañana por la mañana.|Morgen früh.|Das erste mañana meint morgen, das zweite den Morgen.
¿De qué puerta sale?|An welchem Gate geht er ab?|Puerta steht hier für das Gate am Flughafen.`,
['Ich habe etwas verpasst','He zusammen mit der Form auf -ido beschreibt hier ein Ereignis, das für dich jetzt wichtig ist. Sprich he wie ein kurzes e.','Hoy he perdido el vuelo.','Heute habe ich den Flug verpasst.','Yo ___ perdido la conexión.','he','ha','hemos','Mit yo verwendest du he.'],
['El vuelo de las seis sale ahora a las ocho por la puerta doce.','Der Flug von sechs Uhr geht jetzt um acht an Gate zwölf.','Wie groß ist die Verspätung?','Zwei Stunden','Eine Stunde','Sechs Stunden'],
`¿Qué problema tiene con el viaje?|Welches Problem haben Sie auf der Reise?|2|Du hast den Anschluss verpasst.|He perdido mi conexión.
Podemos buscar una alternativa.|Wir können eine Alternative suchen.|3|Frag nach einem anderen Flug heute.|¿Hay algún otro vuelo hoy?`);

scene(9,'maleta','Der fehlende Koffer','Am Gepäckschalter in Málaga beschreibst du deinen Koffer. Er hat ein blaues Band.','Raquel',
`Buenas tardes. ¿En qué puedo ayudarle?|Guten Tag. Wie kann ich Ihnen helfen?|Dein Koffer fehlt.|No encuentro mi maleta.|Mi equipaje no ha llegado.~No veo mi maleta.|No encuentro…
¿De dónde viene?|Woher kommen Sie?|Du bist aus Berlin angekommen.|Vengo de Berlín.|De Berlín.~He venido de Berlín.|Vengo…
¿Me enseña el resguardo?|Zeigen Sie mir den Gepäckbeleg?|Reiche ihr den Beleg.|Aquí está el resguardo.|Aquí tiene.~Sí, aquí está.|Aquí está…
¿De qué color es la maleta?|Welche Farbe hat der Koffer?|Er ist orange.|Es de color naranja.|Es naranja.~Naranja.|Es de…
¿Y cómo podemos reconocerla?|Und woran können wir ihn erkennen?|Er hat ein blaues Band.|Lleva una cinta azul.|Tiene una cinta azul.~Con una cinta azul.|Lleva una…
¿Es esta de aquí?|Ist es dieser hier?|Ja, genau der gehört dir.|Sí, esa es la mía.|Sí, es la mía.~Sí, es mi maleta.|Sí, esa…`,
['¡Qué bien! Aquí tiene su maleta.','Wie gut! Hier ist Ihr Koffer.']);

scene(9,'escala','Den Anschluss verpasst','Am Schalter möchtest du heute noch nach Sevilla. Wenn das nicht geht, fliegst du morgen früh.','Inés',
`Hola. ¿Qué ha pasado?|Hallo. Was ist passiert?|Du hast deinen Anschluss verpasst.|He perdido la conexión.|He perdido mi conexión.~He perdido el vuelo de conexión.|He perdido…
¿A dónde iba?|Wohin wollten Sie fliegen?|Dein Ziel ist Sevilla.|A Sevilla.|Iba a Sevilla.~Quiero ir a Sevilla.|A Se…
El avión ya ha salido.|Das Flugzeug ist schon weg.|Frag nach einem anderen Flug heute.|¿Hay otro vuelo hoy?|¿Sale otro vuelo hoy?~¿Hay algún vuelo más hoy?|¿Hay otro…
Hoy no queda sitio.|Heute ist kein Platz mehr frei.|Frag, ob du das Ticket umbuchen kannst.|¿Puedo cambiar el billete?|¿Se puede cambiar el billete?~¿Puedo cambiar mi billete?|¿Puedo…
Claro. ¿Cuándo quiere volar?|Klar. Wann möchten Sie fliegen?|Wähle morgen früh.|Mañana por la mañana.|Mañana por la mañana, por favor.~Mañana temprano.|Mañana…
Hay un vuelo a las nueve.|Es gibt einen Flug um neun.|Frag nach dem Gate.|¿De qué puerta sale?|¿Por qué puerta sale?~¿Cuál es la puerta de embarque?|¿De qué…`,
['Sale por la puerta ocho. ¡Buen viaje!','Er geht an Gate acht ab. Gute Reise!']);

chapter('Im Viertel','Bestell in der Bäckerei, lies den Kassenbon und tausche etwas um.','Wallet','Granada',19,23);

lesson('pan','Brot und Gebäck','Wähle die Sorte und bestelle für mehrere Personen.',
`Una barra de pan, por favor.|Ein Stangenbrot, bitte.|Una barra bezeichnet hier einen länglichen Laib Brot.
¿Le queda pan integral?|Haben Sie noch Vollkornbrot?|Queda fragt danach, was noch da ist.
Dos cruasanes.|Zwei Croissants.|In Spanien hörst du für die Mehrzahl oft cruasanes.
¿Me lo puede cortar?|Können Sie es mir schneiden?|Lo steht für el pan.
Una empanada de atún.|Eine Teigtasche mit Thunfisch.|Mit de atún nennst du die Füllung.
Todo en la misma bolsa.|Alles in dieselbe Tüte.|Misma steht direkt vor der Sache, die gleich bleibt.`,
['Ist noch etwas da?','Bei einer Sache fragst du mit queda. Für mehrere Dinge verwendest du quedan.','¿Le quedan dos barras?','Haben Sie noch zwei Stangenbrote?','¿Le ___ pan integral?','queda','quedan','quedo','Pan steht hier in der Einzahl.'],
['Hoy tenemos pan integral y empanadas de atún. Ya no quedan cruasanes.','Heute haben wir Vollkornbrot und Teigtaschen mit Thunfisch. Croissants sind ausverkauft.','Was ist schon ausverkauft?','Croissants','Vollkornbrot','Teigtaschen'],
`¡Buenos días! ¿Qué le doy?|Guten Morgen! Was darf es sein?|1|Bitte um ein Stangenbrot.|Quería una barra de pan.
¿Y algo dulce?|Und etwas Süßes?|3|Bestelle zwei Croissants.|Dos cruasanes, por favor.`);

lesson('encargo','Etwas vorbestellen','Vereinbare einen Abholtermin für einen Kuchen.',
`Quería encargar una tarta.|Ich möchte eine Torte vorbestellen.|Encargar heißt, etwas in Auftrag zu geben.
Es para un cumpleaños.|Sie ist für einen Geburtstag.|Cumpleaños bleibt auch bei einem Geburtstag mit s.
Para seis personas.|Für sechs Personen.|Personas steht nach seis in der Mehrzahl.
De chocolate, por favor.|Mit Schokolade, bitte.|De chocolate beschreibt die Sorte.
Paso a recogerla a las cinco.|Ich hole sie um fünf ab.|Das la am Ende von recogerla steht für die Torte.
¿Tengo que pagar ahora?|Muss ich jetzt bezahlen?|Tengo que drückt aus, dass du etwas tun musst.`,
['Etwas abholen','Bei recogerla steht la für einen weiblichen Gegenstand. Ein Brot holst du mit recogerlo ab.','Voy a recogerla mañana.','Ich werde sie morgen abholen.','La tarta está lista. Voy a ___.','recogerla','recogerlo','recogerlas','Eine Torte ist weiblich und steht in der Einzahl.'],
['Recogida de tartas de cuatro a siete. Se paga al hacer el pedido.','Abholung der Torten von vier bis sieben. Bezahlt wird bei der Bestellung.','Wann bezahlst du?','Beim Bestellen','Beim Abholen','Erst am nächsten Tag'],
`¿Qué necesita para la fiesta?|Was brauchen Sie für das Fest?|1|Du möchtest eine Torte vorbestellen.|Quiero encargar una tarta.
¿A qué hora viene a por la tarta?|Wann kommen Sie die Torte holen?|5|Du holst sie um fünf ab.|La recojo a las cinco.`);

lesson('ticket','Auf dem Kassenbon','Frag freundlich nach, wenn auf der Rechnung etwas nicht stimmt.',
`¿Me da el recibo?|Geben Sie mir den Beleg?|Recibo bedeutet hier Kassenbeleg.
Creo que hay un error.|Ich glaube, da ist ein Fehler.|Mit creo que formulierst du deine Vermutung vorsichtig.
Solo he comprado uno.|Ich habe nur einen gekauft.|Uno ersetzt hier eine männliche Sache wie un bolso.
Me ha cobrado dos veces.|Sie haben mir das zweimal berechnet.|Cobrar bedeutet Geld für etwas verlangen oder kassieren.
¿Lo podemos comprobar?|Können wir das nachprüfen?|Das lo bezieht sich auf den fraglichen Vorgang.
Ahora sí, gracias.|Jetzt stimmt es, danke.|Das betonte sí bestätigt, dass nun alles passt.`,
['Einmal und mehrmals','Für einmal sagst du una vez. Ab zwei verwendest du die Mehrzahl veces. Dabei wird das z zu c.','He pagado dos veces.','Ich habe zweimal bezahlt.','Me ha cobrado tres ___.','veces','vez','doble','Tres verlangt die Mehrzahl veces.'],
['En la bolsa hay un bolso. En el recibo aparecen dos bolsos y una camiseta.','In der Tüte ist eine Handtasche. Auf dem Beleg stehen zwei Handtaschen und ein T-Shirt.','Wie viele Handtaschen stehen auf dem Beleg?','Zwei','Eine','Drei'],
`¿Necesita algo más?|Brauchen Sie sonst noch etwas?|1|Bitte um den Beleg.|¿Me da el recibo, por favor?
¿Está todo bien?|Stimmt alles?|2|Du vermutest einen Fehler.|Me parece que hay un error.`);

lesson('cambio','Ein Hemd umtauschen','Erkläre, was am Hemd nicht passt, und schlage eine Lösung vor.',
`Quiero cambiar esta camisa.|Ich möchte dieses Hemd umtauschen.|Camisa ist ein Hemd oder eine Bluse. Camiseta ist ein T-Shirt.
Me queda pequeña.|Es ist mir zu klein.|Pequeña richtet sich hier nach la camisa.
La compré ayer.|Ich habe es gestern gekauft.|Das betonte é am Ende von compré verweist auf einen abgeschlossenen Kauf.
Tengo el recibo.|Ich habe den Kassenbeleg.|Mit el recibo meinst du den konkreten Beleg für deinen Kauf.
¿La hay en verde?|Gibt es sie in Grün?|La nimmt das Wort camisa wieder auf.
Prefiero que me devuelvan el dinero.|Ich hätte lieber mein Geld zurück.|Lerne prefiero que me devuelvan als höflichen Wunsch am Stück.`,
['Wie sitzt es?','Me queda beschreibt, wie dir ein Kleidungsstück passt. Für mehrere Sachen sagst du me quedan.','Estas camisas me quedan grandes.','Diese Hemden sind mir zu groß.','Esta camisa me ___ pequeña.','queda','quedan','quedar','Esta camisa steht in der Einzahl.'],
['Cambios con recibo durante treinta días. No se devuelve el dinero.','Umtausch mit Beleg innerhalb von dreißig Tagen. Es gibt kein Geld zurück.','Was brauchst du für einen Umtausch?','Den Kassenbeleg','Eine Kundenkarte','Bargeld'],
`Hola. ¿Qué quería hacer?|Hallo. Was möchten Sie tun?|1|Du möchtest dieses Hemd umtauschen.|Quería cambiar esta camisa.
¿Qué le pasa a la camisa?|Was ist mit dem Hemd?|2|Es ist dir zu klein.|Me queda demasiado pequeña.`);

scene(10,'panaderia','Frühstück aus der Bäckerei','Hol Brot für das Frühstück. Nimm noch etwas Süßes mit und entscheide, wie es verpackt wird.','Lola',
`Buenos días. ¿Qué le pongo?|Guten Morgen. Was darf es sein?|Frag, ob noch Vollkornbrot da ist.|¿Le queda pan integral?|¿Tiene pan integral?~¿Queda pan integral?|¿Le queda…
Sí, acaba de salir del horno.|Ja, es kommt gerade aus dem Ofen.|Bitte um ein Stangenbrot.|Una barra de pan, por favor.|Una barra, por favor.~Quería una barra de pan.|Una barra…
¿Se lo dejo entero?|Soll ich es ganz lassen?|Bitte sie, das Brot zu schneiden.|¿Me lo puede cortar?|¿Puede cortarlo?~Cortado, por favor.|¿Me lo…
¿Algo dulce para acompañar?|Etwas Süßes dazu?|Du möchtest zwei Croissants.|Dos cruasanes.|Dos cruasanes, por favor.~Quería dos cruasanes.|Dos…
¿Se lo pongo por separado?|Soll ich es getrennt einpacken?|Alles in eine Tüte.|Todo en la misma bolsa.|Todo junto, por favor.~En una sola bolsa.|Todo en…
Son cinco euros. ¿Cómo paga?|Das macht fünf Euro. Wie bezahlen Sie?|Zahle mit Karte.|Con tarjeta, por favor.|Con tarjeta.~Pago con tarjeta.|Con…`,
['Aquí tiene su compra. ¡Que aproveche!','Hier ist Ihr Einkauf. Guten Appetit!']);

scene(10,'tienda','Umtausch im Laden','Das Hemd von gestern ist zu klein. Tausche es gegen ein größeres in einer anderen Farbe.','Vera',
`Buenas tardes. ¿En qué puedo ayudarle?|Guten Tag. Wie kann ich Ihnen helfen?|Erkläre, dass du das Hemd umtauschen möchtest.|Quiero cambiar esta camisa.|Quería cambiar esta camisa.~¿Puedo cambiar esta camisa?|Quiero…
¿Qué problema tiene?|Was ist das Problem?|Das Hemd ist zu klein.|Me queda pequeña.|Es demasiado pequeña.~Me queda muy pequeña.|Me queda…
¿Cuándo la compró?|Wann haben Sie es gekauft?|Du hast es gestern gekauft.|La compré ayer.|Ayer.~Ayer la compré.|La compré…
¿Tiene el recibo?|Haben Sie den Beleg?|Ja, du hast den Beleg.|Tengo el recibo.|Sí, aquí está.~Sí, lo tengo.|Tengo…
¿Qué talla quiere?|Welche Größe möchten Sie?|Eine Nummer größer.|Una talla más grande.|Una talla más, por favor.~Una más grande.|Una talla…
De esa talla tengo una azul.|In der Größe habe ich ein blaues.|Frag, ob es das Hemd in Grün gibt.|¿La hay en verde?|¿La tiene en verde?~¿Hay alguna en verde?|¿La hay…`,
['En verde nos llega mañana. Le guardo una.','In Grün bekommen wir es morgen. Ich lege Ihnen eins zurück.']);

chapter('Ein Tag am Meer','Leih ein Rad, erkunde die Küste und ändere deine Pläne, wenn der Wind dreht.','Waves','Valencia',20,24);

lesson('alquiler','Ein Rad ausleihen','Wähle ein Fahrrad und vereinbare die Mietdauer.',
`Quiero alquilar una bici.|Ich möchte ein Fahrrad mieten.|Bici ist die kurze Form von bicicleta und bleibt weiblich.
¿Tienen bicis eléctricas?|Haben Sie E-Bikes?|Eléctricas richtet sich nach der Mehrzahl bicis.
Solo para hoy.|Nur für heute.|Mit solo begrenzt du die Mietzeit.
Durante dos horas.|Für zwei Stunden.|Durante gibt an, wie lange etwas dauert.
¿Cuánto cuesta por hora?|Wie viel kostet es pro Stunde?|Por hora bedeutet je Stunde.
¿Está incluido el casco?|Ist der Helm inbegriffen?|Casco bezeichnet hier einen Fahrradhelm.`,
['Wie lange?','Durante dos horas beschreibt eine Dauer. Mit hasta nennst du den Zeitpunkt, an dem etwas endet.','Alquilo una bici durante tres horas.','Ich miete für drei Stunden ein Fahrrad.','Quiero la bici ___ dos horas.','durante','hasta','desde','Dos horas ist hier eine Zeitspanne. Hasta las dos hieße bis zwei Uhr.'],
['Bicicletas de paseo a cuatro euros por hora. Casco incluido. Las eléctricas cuestan ocho euros por hora.','Stadträder für vier Euro pro Stunde. Helm inklusive. E-Bikes kosten acht Euro pro Stunde.','Wie viel kosten zwei Stunden mit einem Stadtrad?','Acht Euro','Vier Euro','Sechzehn Euro'],
`Hola, ¿qué busca?|Hallo, was suchen Sie?|1|Du möchtest ein Rad mieten.|Quería alquilar una bicicleta.
¿Para cuánto tiempo?|Für wie lange?|4|Du brauchst es für zwei Stunden.|Para dos horas.`);

lesson('ruta','Unterwegs mit dem Rad','Frag nach dem Radweg, einer Pause und der Rückgabe.',
`¿Dónde empieza el carril bici?|Wo beginnt der Radweg?|Carril bici steht für eine eigene Fahrradspur.
¿Se puede ir por el parque?|Kann man durch den Park fahren?|Se puede heißt hier man kann.
Prefiero una ruta corta.|Ich bevorzuge eine kurze Strecke.|Corta bezieht sich auf la ruta.
¿Hay una fuente cerca?|Gibt es hier in der Nähe einen Brunnen?|Mit hay fragst du, ob es etwas gibt.
¿Dónde devuelvo la bici?|Wo gebe ich das Rad zurück?|Devuelvo ist die Ich-Form von devolver.
Antes de las seis.|Vor sechs Uhr.|Antes de heißt vor einem Zeitpunkt.`,
['Unpersönliche Fragen mit se','Se puede und die Grundform eines Verbs sind praktisch, wenn du nach allgemeinen Möglichkeiten fragst.','¿Se puede volver por la playa?','Kann man am Strand entlang zurückfahren?','¿Se puede ___ por aquí?','pasar','paso','pasa','Nach se puede folgt die Grundform pasar.'],
['La ruta corta pasa por el parque. La ruta larga llega hasta el faro.','Die kurze Route führt durch den Park. Die lange Route geht bis zum Leuchtturm.','Welche Strecke führt zum Leuchtturm?','Die lange','Die kurze','Beide'],
`Hay dos rutas. ¿Cuál prefiere?|Es gibt zwei Routen. Welche bevorzugen Sie?|3|Entscheide dich für eine kurze Strecke.|La ruta corta, por favor.
Al final hay que devolver la bici.|Am Ende muss das Rad zurückgegeben werden.|5|Frag nach dem Rückgabeort.|¿Dónde tengo que devolver la bici?`);

lesson('puerto','Am Hafen','Finde heraus, wann die nächste Rundfahrt ablegt.',
`¿Quedan plazas para el paseo en barco?|Sind noch Plätze für die Bootsfahrt frei?|Plazas sind hier freie Plätze.
Dos adultos y un niño.|Zwei Erwachsene und ein Kind.|Bei der Aufzählung verbindest du die letzten beiden Teile mit y.
¿Cuánto dura el paseo?|Wie lange dauert die Fahrt?|Dura kommt von durar, dauern.
¿A qué hora volvemos?|Um wie viel Uhr sind wir zurück?|Volvemos schließt dich und deine Mitreisenden ein.
¿De dónde sale el barco?|Wo legt das Boot ab?|Mit de dónde fragst du nach dem Ausgangspunkt.
¿Podemos sentarnos fuera?|Können wir draußen sitzen?|Bei sentarnos bezieht sich nos auf euch als Gruppe.`,
['Fragen zur Dauer','Mit cuánto dura fragst du nach der Dauer. A qué hora fragt nach einer Uhrzeit.','¿Cuánto dura la excursión?','Wie lange dauert der Ausflug?','¿___ dura el viaje?','Cuánto','Cuántos','Cuál','Cuánto bezieht sich hier auf die Dauer des Verbs durar.'],
['El barco sale a las once y vuelve a las doce y media. Hay sitio dentro y fuera.','Das Boot legt um elf ab und kommt um halb eins zurück. Es gibt drinnen und draußen Plätze.','Wie lange bist du unterwegs?','Anderthalb Stunden','Eine halbe Stunde','Zwei Stunden'],
`¿Qué excursión le interesa?|Welcher Ausflug interessiert Sie?|1|Frag nach freien Plätzen für die Bootsfahrt.|¿Hay plazas para el paseo en barco?
Hay sitio. ¿Cuántos son?|Es ist Platz. Wie viele sind Sie?|2|Ihr seid zwei Erwachsene und ein Kind.|Somos dos adultos y un niño.`);

lesson('viento','Wenn das Wetter umschlägt','Finde bei schlechtem Wetter einen Ersatztermin.',
`Hace mucho viento.|Es ist sehr windig.|Hace wird für viele Wetterangaben verwendet.
Está lloviendo.|Es regnet gerade.|Lloviendo bedeutet, dass es im Moment regnet.
¿Se ha cancelado la excursión?|Ist der Ausflug abgesagt worden?|Mit se ha cancelado fragst du nach der Absage.
¿Y si vamos mañana?|Wie wäre es, wenn wir morgen fahren?|Mit y si schlägst du eine Alternative vor.
Me viene mejor por la tarde.|Nachmittags passt es mir besser.|Me viene mejor hilft dir, einen anderen Zeitpunkt auszuhandeln.
Entonces nos quedamos aquí.|Dann bleiben wir hier.|Quedarse heißt bleiben. Nos quedamos ist die Wir-Form.`,
['Ein Vorschlag mit y si','Mit ¿Y si…? und der Gegenwartsform kannst du einen neuen Plan vorschlagen.','¿Y si salimos más tarde?','Wie wäre es, wenn wir später losfahren?','¿Y si ___ mañana?','vamos','ir','yendo','Nach y si steht hier die gebeugte Form vamos.'],
['Por el viento no hay salidas esta tarde. Mañana hay barcos a las diez y a las cuatro.','Wegen des Windes finden heute Nachmittag keine Fahrten statt. Morgen fahren Boote um zehn und um vier.','Wann ist die nächste Fahrt möglich?','Morgen um zehn','Heute um vier','Morgen um acht'],
`Hoy no podemos salir al mar.|Heute können wir nicht aufs Meer hinausfahren.|4|Schlage morgen vor.|¿Vamos mañana?
Hay sitio por la mañana o por la tarde.|Es gibt vormittags und nachmittags Platz.|5|Nachmittags passt es dir besser.|Por la tarde me viene mejor.`);

scene(11,'bici','Räder am Strand','Du leihst am Strand ein Rad für zwei Stunden. Frag nach Helm, Route und Rückgabe.','Nuria',
`Hola, ¿qué necesita?|Hallo, was brauchen Sie?|Sag, was du mieten möchtest.|Quiero alquilar una bici.|Quería alquilar una bicicleta.~Una bici, por favor.|Quiero…
¿Cuánto tiempo la necesita?|Wie lange brauchen Sie es?|Du brauchst es für zwei Stunden.|Durante dos horas.|Dos horas.~Para dos horas.|Durante…
Son ocho euros en total.|Insgesamt macht das acht Euro.|Frag, ob ein Helm dabei ist.|¿Está incluido el casco?|¿El casco está incluido?~¿Incluye el casco?|¿Está incluido…
Sí. ¿Quiere hacer una ruta larga o corta?|Ja. Möchten Sie eine lange oder eine kurze Tour machen?|Entscheide dich für eine kurze Strecke.|Prefiero una ruta corta.|La corta, por favor.~Una ruta corta.|Prefiero…
Hay una muy bonita junto al mar.|Es gibt eine sehr schöne direkt am Meer.|Frag, wo der Radweg beginnt.|¿Dónde empieza el carril bici?|¿Dónde comienza el carril bici?~¿Dónde está el carril bici?|¿Dónde empieza…
Empieza aquí, al lado de la tienda.|Er beginnt hier neben dem Laden.|Frag, wo du das Rad zurückgibst.|¿Dónde devuelvo la bici?|¿Dónde tengo que devolver la bici?~¿Dónde la devuelvo?|¿Dónde devuelvo…`,
['Aquí mismo, en dos horas. ¡Buen paseo!','Genau hier, in zwei Stunden. Viel Spaß!']);

scene(11,'barco','Ein neuer Termin am Hafen','Die heutige Bootsfahrt fällt aus. Finde für drei Personen einen Termin am nächsten Nachmittag.','Marina',
`Buenos días. ¿En qué puedo ayudarle?|Guten Morgen. Wie kann ich Ihnen helfen?|Erkundige dich nach der Absage des Ausflugs.|¿Se ha cancelado la excursión?|¿Han cancelado la excursión?~¿Se ha cancelado el paseo?|¿Se ha…
Sí, hoy hace demasiado viento.|Ja, heute ist es zu windig.|Schlage morgen vor.|¿Y si vamos mañana?|¿Podemos ir mañana?~¿Y mañana?|¿Y si…
Hay dos salidas, una por la mañana y otra por la tarde.|Es gibt zwei Fahrten, eine vormittags und eine nachmittags.|Nachmittags passt es dir besser.|Me viene mejor por la tarde.|Por la tarde, por favor.~Prefiero por la tarde.|Me viene…
La de la tarde sale a las cuatro. ¿Cuántos son?|Die Nachmittagsfahrt geht um vier. Wie viele sind Sie?|Ihr seid zwei Erwachsene und ein Kind.|Dos adultos y un niño.|Somos dos adultos y un niño.~Dos adultos y un menor.|Dos adultos…
Muy bien. Tengo tres plazas libres.|Sehr gut. Ich habe drei freie Plätze.|Frag, wie lange die Fahrt dauert.|¿Cuánto dura el paseo?|¿Cuánto dura?~¿Cuánto dura la excursión?|¿Cuánto…
Una hora y media.|Anderthalb Stunden.|Frag, wo das Boot ablegt.|¿De dónde sale el barco?|¿De dónde sale?~¿Dónde sale el barco?|¿De dónde…`,
['Del muelle dos. ¡Hasta mañana!','Von Steg zwei. Bis morgen!']);

chapter('Unter Freunden','Plane ein Picknick, erzähle von gestern und stelle eigene Rückfragen.','SunMedium','Ronda',21,25);

lesson('invitar','Eine Einladung','Lade eine Freundin ein und verabrede einen Treffpunkt.',
`¿Te apetece hacer un pícnic?|Hast du Lust auf ein Picknick?|Mit te apetece fragst du, worauf jemand Lust hat.
¿Estás libre el sábado?|Hast du am Samstag Zeit?|Vor dem Wochentag steht hier el.
Podemos ir al parque.|Wir können in den Park gehen.|Al verbindet a und el.
¿A qué hora quedamos?|Um wie viel Uhr treffen wir uns?|Quedamos ist eine übliche Form, um sich zu verabreden.
A la entrada del parque.|Am Parkeingang.|Del verbindet de und el.
Voy a avisar a Marta.|Ich gebe Marta Bescheid.|Vor dem Namen der Person steht hier a.`,
['Lust auf etwas','Mit ¿Te apetece…? und der Grundform eines Verbs machst du einen Vorschlag. Bei mehreren Dingen heißt es apetecen.','¿Te apetece venir conmigo?','Hast du Lust, mit mir mitzukommen?','¿Te ___ salir el sábado?','apetece','apetecen','apeteces','Der Vorschlag salir steht als Ganzes in der Einzahl.'],
['El sábado tengo tiempo hasta las cinco. El domingo trabajo todo el día.','Am Samstag habe ich bis fünf Zeit. Am Sonntag arbeite ich den ganzen Tag.','Welcher Termin passt?','Samstag um drei','Samstag um sechs','Sonntag um vier'],
`No tengo planes para el fin de semana.|Ich habe fürs Wochenende noch nichts vor.|1|Lade zu einem Picknick ein.|¿Hacemos un pícnic?
¡Buena idea! ¿Dónde quedamos?|Gute Idee! Wo treffen wir uns?|5|Schlage den Parkeingang vor.|En la entrada del parque.`);

lesson('compartir','Wer bringt was mit?','Teile Aufgaben auf und überlege, was noch fehlt.',
`Yo llevo el pan.|Ich bringe das Brot mit.|Das ausdrückliche yo betont, welchen Teil du übernimmst.
¿Puedes traer algo de beber?|Kannst du etwas zu trinken mitbringen?|Mit algo de beber lässt du die Wahl des Getränks offen.
Nos falta una manta.|Uns fehlt eine Decke.|Nos sagt hier, wem die Decke fehlt.
Ya tengo los vasos.|Ich habe die Becher schon.|Ya heißt hier schon.
¿Hace falta algo más?|Brauchen wir noch etwas?|Hacer falta bedeutet nötig sein.
Si llueve, comemos en casa.|Wenn es regnet, essen wir zu Hause.|Nach si steht hier die Gegenwart llueve.`,
['Fehlt eine Sache oder fehlen mehrere?','Das Verb richtet sich nach dem, was fehlt. Nos falta una cosa, aber nos faltan dos cosas.','Nos faltan los vasos.','Uns fehlen die Becher.','Nos ___ una manta.','falta','faltan','falto','Eine einzige Decke fehlt. Deshalb passt falta.'],
['Alba trae agua y fruta. Yo llevo el pan y los vasos. Todavía falta una manta.','Alba bringt Wasser und Obst mit. Ich bringe Brot und Becher mit. Eine Decke fehlt noch.','Worum muss sich noch jemand kümmern?','Eine Decke','Die Becher','Das Wasser'],
`¿Quién lleva el pan?|Wer bringt das Brot mit?|1|Übernimm das Brot.|Lo llevo yo.
¿Y si hace mal tiempo?|Und wenn das Wetter schlecht ist?|6|Bei Regen esst ihr zu Hause.|Si llueve, vamos a comer en casa.`);

lesson('ayer','Von gestern erzählen','Erzähle in kurzen Sätzen von einem Ausflug.',
`Ayer fui a la playa.|Gestern bin ich an den Strand gegangen.|Fui ist hier die Vergangenheitsform von ir.
Salimos temprano.|Wir sind früh losgegangen.|Salimos klingt in der Gegenwart und der einfachen Vergangenheit gleich.
Primero visitamos el centro.|Zuerst haben wir das Zentrum besichtigt.|Mit primero beginnst du eine kleine Erzählung.
Luego comimos en el puerto.|Danach haben wir am Hafen gegessen.|Das i in comimos ist betont.
Hice muchas fotos.|Ich habe viele Fotos gemacht.|Hice ist die Ich-Form von hacer in der einfachen Vergangenheit.
Volvimos muy tarde.|Wir sind sehr spät zurückgekommen.|Mit volvimos erzählst du von eurer Rückkehr.`,
['Von einem abgeschlossenen Tag erzählen','Ayer verweist auf gestern. Für ich ging oder ich fuhr verwendest du fui, für wir gingen oder wir fuhren fuimos.','Ayer fuimos al mercado.','Gestern sind wir auf den Markt gegangen.','Ayer yo ___ a la playa.','fui','fuimos','fuiste','Yo braucht fui. Fuiste gehört zu tú.'],
['Ayer salimos a las ocho. Primero visitamos el centro y luego comimos en el puerto.','Gestern sind wir um acht losgegangen. Zuerst haben wir das Zentrum besichtigt und danach am Hafen gegessen.','Was habt ihr vor dem Essen gemacht?','Das Zentrum besichtigt','Am Strand gebadet','Den Zug genommen'],
`¿Adónde fuiste ayer?|Wohin bist du gestern gegangen?|1|Gestern warst du am Strand.|Fui a la playa.
¿Y qué hiciste allí?|Und was hast du dort gemacht?|5|Du hast viele Fotos gemacht.|Saqué muchas fotos.`);

lesson('opinar','Deine Meinung sagen','Begründe eine Vorliebe und frag nach der Meinung deines Gegenübers.',
`Lo pasé muy bien.|Ich hatte viel Spaß.|Pasarlo bien ist eine feste Wendung.
Lo que más me gustó fue el paisaje.|Am besten hat mir die Landschaft gefallen.|Lerne lo que más me gustó als zusammengehörigen Satzanfang.
Había mucha gente.|Es waren viele Leute da.|Gente ist im Spanischen grammatisch Einzahl.
Prefiero el campo porque es más tranquilo.|Ich bevorzuge das Land, weil es ruhiger ist.|Porque leitet eine Begründung ein.
¿Y a ti qué te pareció?|Und wie fandest du es?|A ti hebt die andere Person hervor.
Me gustaría volver.|Ich würde gern wiederkommen.|Mit me gustaría und der Grundform äußerst du einen Wunsch.`,
['Nach dem Grund fragen','Por qué sind in einer Frage zwei Wörter. In der Antwort verbindest du deine Begründung mit porque.','Me gustó porque era tranquilo.','Es hat mir gefallen, weil es ruhig war.','Quiero volver ___ me gustó mucho.','porque','por qué','por dónde','Du gibst einen Grund an. Dafür schreibst du porque zusammen.'],
['Me gustó mucho el pueblo, pero había mucha gente. La próxima vez quiero ir en invierno.','Das Dorf hat mir sehr gefallen, aber es waren viele Leute da. Das nächste Mal möchte ich im Winter hinfahren.','Was war der Nachteil?','Es war sehr voll','Es war zu kalt','Die Fahrt war lang'],
`¿Qué fue lo mejor del viaje?|Was war das Beste an der Reise?|2|Am besten hat dir die Landschaft gefallen.|El paisaje fue lo que más me gustó.
A mí también me encantó.|Mir hat sie auch sehr gefallen.|6|Äußere den Wunsch, wiederzukommen.|Quisiera volver.`);

scene(12,'picnic','Picknick mit Alba','Plane mit Alba den Samstag. Vereinbart einen Treffpunkt, teilt die Einkäufe auf und findet eine Lösung für Regen.','Alba',
`¡Hola! ¿Tienes algún plan para el sábado?|Hallo! Hast du schon etwas für Samstag vor?|Schlage ein Picknick vor.|¿Te apetece hacer un pícnic?|¿Hacemos un pícnic?~¿Qué tal un pícnic?|¿Te apetece…
¡Sí! ¿Adónde vamos?|Ja! Wohin gehen wir?|Schlage den Park vor.|Podemos ir al parque.|Al parque.~¿Vamos al parque?|Podemos ir…
Vale, a las dos. ¿Dónde quedamos exactamente?|Gut, um zwei. Wo genau treffen wir uns?|Am Parkeingang.|A la entrada del parque.|En la entrada del parque.~En la puerta del parque.|A la entrada…
Yo llevo fruta. ¿Y tú?|Ich bringe Obst mit. Und du?|Übernimm das Brot.|Yo llevo el pan.|Llevo el pan.~El pan lo llevo yo.|Yo llevo…
¡Perfecto! ¿Qué más puedo llevar?|Perfekt! Was kann ich noch mitbringen?|Bitte Alba, etwas zu trinken mitzubringen.|¿Puedes traer algo de beber?|¿Traes algo de beber?~¿Puedes traer bebidas?|¿Puedes traer…
Claro. ¿Y si llueve?|Klar. Und wenn es regnet?|Bei Regen esst ihr zu Hause.|Si llueve, comemos en casa.|Comemos en casa.~Si llueve, vamos a comer en casa.|Si llueve…`,
['¡Hecho! Nos vemos el sábado a las dos.','Abgemacht! Wir sehen uns am Samstag um zwei.']);

scene(12,'recuerdos','Fotos von gestern','Zeig Alba deine Fotos und erzähle, wie der Ausflug war. Frag am Ende nach ihrer Meinung.','Alba',
`¿Qué tal la excursión de ayer?|Wie war der Ausflug gestern?|Erzähle, dass du viel Spaß hattest.|Lo pasé muy bien.|Me lo pasé muy bien.~Lo pasé genial.|Lo pasé…
¿Qué hicisteis primero?|Was habt ihr zuerst gemacht?|Zuerst habt ihr das Zentrum besichtigt.|Primero visitamos el centro.|Visitamos el centro.~Primero vimos el centro.|Primero…
¿Y después?|Und danach?|Danach habt ihr am Hafen gegessen.|Luego comimos en el puerto.|Después comimos en el puerto.~Comimos en el puerto.|Luego…
¡Qué bien! ¿Sacaste alguna foto?|Wie schön! Hast du ein Foto gemacht?|Du hast viele Fotos gemacht.|Hice muchas fotos.|Sí, hice muchas fotos.~Saqué muchas fotos.|Hice…
¿Qué te gustó más de la excursión?|Was hat dir an dem Ausflug am besten gefallen?|Die Landschaft hat dir am besten gefallen.|Lo que más me gustó fue el paisaje.|El paisaje.~Me gustó más el paisaje.|Lo que más…
Yo hice la misma excursión en mayo.|Ich habe denselben Ausflug im Mai gemacht.|Frag, wie sie den Ausflug fand.|¿Y a ti qué te pareció?|¿Qué te pareció?~¿Y a ti qué tal te pareció?|¿Y a ti…`,
['A mí también me encantó el paisaje. ¡Tenemos que volver!','Mir hat die Landschaft auch sehr gefallen. Wir müssen wieder hin!']);
})(Dilo);
