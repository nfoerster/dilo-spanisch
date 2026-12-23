(function({chapter,lesson}) {

chapter('Auf dem Markt', 'Einkaufen, vergleichen und verhandeln', 'ShoppingBasket', 'Barcelona');

lesson('fruta', 'Obst einkaufen', 'Bestelle auf dem Markt die richtige Menge.',
`Quería unas naranjas.|Ich hätte gern ein paar Orangen.|Quería klingt bei einer Bestellung höflich. Naranjas wird auf ran betont.
Medio kilo de tomates.|Ein halbes Kilo Tomaten.|Medio kilo ist ein halbes Kilo. Das de steht vor dem Produkt.
Un cuarto de kilo.|Ein Viertelkilo.|Un cuarto bedeutet ein Viertel. Das sind 250 Gramm.
Dos manzanas, por favor.|Zwei Äpfel, bitte.|Betone za in manzanas. Vergiss das s für die Mehrzahl nicht.
¿Cuánto cuesta el kilo?|Wie viel kostet das Kilo?|Die Einheit el kilo bleibt in der Einzahl.
Una bolsa, por favor.|Eine Tüte, bitte.|Bolsa ist hier die Einkaufstüte.`,
['Mengen mit de', 'Nach einer Maßeinheit wie kilo verbindest du die Menge und das Produkt mit de. Beim direkten Zählen sagst du einfach dos manzanas.', 'Un kilo de naranjas y dos manzanas.', 'Ein Kilo Orangen und zwei Äpfel.', 'Medio kilo ___ tomates.', 'de', 'a', 'para', 'De verbindet die Maßeinheit kilo mit dem Inhalt tomates.'],
['Manzanas a dos euros el kilo. Naranjas a tres euros el kilo.', 'Äpfel zu zwei Euro pro Kilo. Orangen zu drei Euro pro Kilo.', 'Welches Obst ist günstiger?', 'Äpfel', 'Orangen', 'Beides kostet gleich viel'],
`Hola, ¿qué le pongo?|Hallo, was darf es sein?|2|Nimm ein halbes Kilo Tomaten.|Medio kilo de tomates, por favor.~Quería medio kilo de tomates.
¿Le doy algo más?|Darf es noch etwas sein?|4|Bitte um zwei Äpfel.|Dos manzanas.~Y dos manzanas, por favor.`);

lesson('talla', 'Größe und Farbe', 'Frag nach einer anderen Größe und probiere etwas an.',
`Busco una camiseta.|Ich suche ein T-Shirt.|Camiseta ist das T-Shirt, camisa ein Hemd.
¿Tiene otra talla?|Haben Sie eine andere Größe?|Talla meint die Kleidergröße. Das ll klingt oft wie ein j.
Una talla más grande.|Eine Nummer größer.|Más grande bedeutet größer. Grande endet auch hier auf e.
Una talla más pequeña.|Eine Nummer kleiner.|Das ñ in pequeña spricht man wie nj.
¿La tiene en azul?|Haben Sie es in Blau?|La bezieht sich hier auf la camiseta. Azul wird hinten betont.
¿Me la puedo probar?|Kann ich es anprobieren?|Probar heißt probieren. Hier geht es um ein Kleidungsstück.`,
['Vergleichen mit más', 'Más vor einer Eigenschaft verstärkt sie. Más grande ist größer, más pequeña ist kleiner. Die Endung von pequeña passt zu talla.', 'Una camiseta más pequeña.', 'Ein kleineres T-Shirt.', 'Eine Nummer größer. Una talla ___ grande.', 'más', 'muy', 'menos', 'Más drückt den Vergleich aus. Muy grande hieße sehr groß.'],
['Camiseta azul. Disponible en las tallas S y M.', 'Blaues T-Shirt. Erhältlich in den Größen S und M.', 'Welche Kombination gibt es?', 'Blau in M', 'Blau in L', 'Rot in S'],
`¿Qué está buscando?|Wonach suchen Sie?|1|Du suchst ein T-Shirt.|Una camiseta, por favor.
Aquí tiene una camiseta blanca.|Hier ist ein weißes T-Shirt.|5|Frage nach dem T-Shirt in Blau.|¿Tiene esta camiseta en azul?~¿Tiene una azul?`);

lesson('precio', 'Um den Preis handeln', 'Mach am Flohmarkt ein freundliches Gegenangebot.',
`¿Cuánto pide por esto?|Wie viel möchten Sie dafür?|Das ist am Flohmarkt eine natürliche Frage nach dem verlangten Preis.
Es un poco caro.|Das ist etwas teuer.|Un poco schwächt deine Kritik ab. Caro hat ein kurzes r.
¿Me lo deja en diez euros?|Überlassen Sie es mir für zehn Euro?|Mit en nennst du hier deinen Preis. Lo steht für den Gegenstand.
¿Puede bajar el precio?|Können Sie den Preis senken?|Bajar heißt herabsetzen. Das j klingt wie ein kräftiges ch.
¿Y si me llevo dos?|Und wenn ich zwei nehme?|Damit kannst du nach einem Mengenrabatt fragen.
¿Hay algún descuento?|Gibt es einen Rabatt?|Descuento bedeutet Rabatt. In algún liegt die Betonung am Ende.`,
['Höflich mit puede fragen', 'Mit ¿Puede…? und der Grundform machst du eine Bitte per Sie. Im Gespräch per Du hörst du ¿Puedes…?', '¿Puede bajar un poco el precio?', 'Können Sie den Preis etwas senken?', '¿Puede ___ el precio?', 'bajar', 'baja', 'bajo', 'Nach puede bleibt das folgende Verb in der Grundform bajar.'],
['Un pañuelo por ocho euros. Dos por doce.', 'Ein Tuch für acht Euro. Zwei für zwölf.', 'Was kosten zwei Tücher zusammen?', '12 €', '16 €', '8 €'],
`Este bolso cuesta quince euros.|Diese Tasche kostet fünfzehn Euro.|2|Sag freundlich, dass das etwas teuer ist.|Es un poquito caro.~Un poco caro.
¿Cuánto ofrece?|Was bieten Sie?|3|Schlage zehn Euro als Preis vor.|Diez euros.~¿Me lo deja por diez euros?~¿Qué tal diez euros?`);

lesson('llevo', 'Nehmen oder ablehnen', 'Entscheide dich am Stand und schließe den Einkauf ab.',
`Me lo llevo.|Ich nehme es.|Lo bezieht sich hier auf einen männlichen Gegenstand wie el bolso.
Me la llevo.|Ich nehme sie.|La ersetzt zum Beispiel la bolsa oder la camiseta.
De acuerdo.|Einverstanden.|Das passt nach einem Preisvorschlag. Achte auf den Doppellaut ue.
Solo estoy mirando.|Ich schaue mich nur um.|Damit kannst du am Stand freundlich um Zeit bitten.
No, gracias. Es demasiado caro.|Nein, danke. Das ist zu teuer.|Demasiado bedeutet zu sehr. Bei einer Tasche, el bolso, heißt es caro.
Me lo voy a pensar.|Ich werde es mir überlegen.|So kannst du dich verabschieden, ohne sofort zuzusagen.`,
['Lo oder la als Ersatz', 'Lo ersetzt hier ein männliches Wort wie el bolso. Für ein weibliches Wort wie la camiseta nimmst du la. Beide stehen direkt vor llevo, hinter me.', 'El bolso, me lo llevo. La camiseta, me la llevo.', 'Die Tasche nehme ich. Das T-Shirt nehme ich.', 'La camiseta es perfecta. Me ___ llevo.', 'la', 'lo', 'el', 'Der spanische Artikel von camiseta ist la. Daher ersetzt la das T-Shirt.'],
['Oferta de hoy. Dos camisetas por veinte euros. Solo en efectivo.', 'Angebot des Tages. Zwei T-Shirts für zwanzig Euro. Nur Barzahlung.', 'Was kannst du hier tun?', 'Zwei T-Shirts für 20 € bar kaufen', 'Ein T-Shirt für 20 € mit Karte kaufen', 'Zwei T-Shirts mit Karte bezahlen'],
`¿Le puedo ayudar?|Kann ich Ihnen helfen?|4|Sag, dass du dich nur umsiehst.|Solo miro, gracias.~Solo estoy mirando, gracias.
Este bolso está de oferta.|Diese Tasche ist im Angebot.|1|Der bolso gefällt dir. Sag zu.|Sí, me lo llevo.~Lo compro.`);

chapter('Ins Gespräch kommen', 'Smalltalk führen und Pläne machen', 'MessagesSquare', 'San Sebastián');

lesson('viaje', 'Über deine Reise reden', 'Erzähle kurz, wie lange und warum du hier bist.',
`Estoy de vacaciones.|Ich bin im Urlaub.|De vacaciones steht im Plural. Betone cio in vacaciones.
Es mi primera vez aquí.|Ich bin zum ersten Mal hier.|Primera passt zu dem weiblichen Wort vez.
¿Cuánto tiempo te quedas?|Wie lange bleibst du?|Quedarse heißt bleiben. Das u in que ist stumm.
Me quedo una semana.|Ich bleibe eine Woche.|In semana betonst du ma.
Viajo con amigos.|Ich reise mit Freunden.|Viajo kommt von viajar. Das j klingt wie ein kräftiges ch.
Estoy aprendiendo español.|Ich lerne gerade Spanisch.|In español klingt das ñ wie nj. Betone die letzte Silbe.`,
['Was gerade passiert', 'Mit estoy und einer Form auf -ando oder -iendo beschreibst du, was du gerade machst. Aprender wird zu aprendiendo und hablar zu hablando.', 'Estoy aprendiendo español.', 'Ich lerne gerade Spanisch.', 'Estoy ___ español.', 'aprendiendo', 'aprendo', 'aprender', 'Nach estoy brauchst du für den laufenden Vorgang aprendiendo.'],
['Hola, soy Marta. Viajo con amigos y me quedo dos semanas.', 'Hallo, ich bin Marta. Ich reise mit Freunden und bleibe zwei Wochen.', 'Wie lange bleibt Marta?', 'Zwei Wochen', 'Zwei Tage', 'Eine Woche'],
`¿Estás aquí por trabajo?|Bist du beruflich hier?|1|Sag, dass du im Urlaub bist.|No, estoy de vacaciones.~Estoy aquí de vacaciones.
¿Cuánto tiempo te quedas?|Wie lange bleibst du?|4|Du bleibst eine Woche.|Una semana.~Voy a quedarme una semana.`);

lesson('gusta', 'Was dir gefällt', 'Sag, was dir gefällt, und frag dein Gegenüber.',
`Me gusta mucho la ciudad.|Die Stadt gefällt mir sehr.|Die Sache, die dir gefällt, steht oft hinter gusta.
Me gusta la playa.|Ich mag den Strand.|Playa hat zwei Silben. Das y klingt ungefähr wie ein j.
Me gustan las tapas.|Ich mag Tapas.|Weil tapas im Plural steht, hörst du gustan mit n.
Me encanta viajar.|Ich liebe es zu reisen.|Encanta verstärkt die Begeisterung. Viajar bleibt in der Grundform.
¿Te gusta la comida de aquí?|Magst du das Essen hier?|Mit te fragst du, ob die andere Person etwas mag.
A mí también.|Mir auch.|Eine kurze Zustimmung zu einem Satz mit me gusta.`,
['Gusta und gustan', 'Bei einer Sache oder einer Tätigkeit hörst du gusta. Bei mehreren Dingen heißt es gustan. Entscheidend ist, was dir gefällt.', 'Me gusta el café. Me gustan las tapas.', 'Ich mag Kaffee. Ich mag Tapas.', 'Me ___ las tapas.', 'gustan', 'gusta', 'gusto', 'Las tapas ist die Mehrzahl, daher heißt es gustan.'],
['Me gusta la playa, pero no me gustan las multitudes.', 'Ich mag den Strand, aber keine Menschenmengen.', 'Was gefällt der Person?', 'Der Strand', 'Menschenmengen', 'Beides'],
`¿Qué te parece la ciudad?|Wie findest du die Stadt?|1|Sag, dass dir die Stadt sehr gefällt.|Me gusta mucho.~Me encanta la ciudad.
A mí me gusta mucho la playa.|Ich mag den Strand sehr.|6|Stimme kurz zu.|A mí también me gusta.~También me gusta.`);

lesson('planes', 'Eine Verabredung', 'Schlage eine Unternehmung vor und vereinbare einen Treffpunkt.',
`¿Qué planes tienes para hoy?|Was hast du heute vor?|Planes ist der Plural von plan. Das h in hoy ist stumm.
Voy a visitar el centro.|Ich werde das Zentrum besuchen.|Voy a und ein Verb kündigen deine Absicht an.
¿Tomamos un café?|Trinken wir einen Kaffee?|Die Wir-Form als Frage ist eine kurze Einladung.
¿Quedamos a las seis?|Treffen wir uns um sechs?|Quedar meint hier, einen Treffpunkt oder eine Uhrzeit zu vereinbaren.
En la plaza, delante de la fuente.|Auf dem Platz vor dem Brunnen.|Delante de heißt vor. Fuente bezeichnet einen Brunnen.
¡Me parece bien!|Das klingt gut!|So stimmst du einem Vorschlag zu.`,
['Pläne mit ir a', 'Voy a und die Grundform drücken deinen Plan aus. Für einen gemeinsamen Plan wird voy zu vamos.', 'Vamos a tomar un café.', 'Wir werden einen Kaffee trinken.', 'Voy ___ visitar el centro.', 'a', 'de', 'en', 'Bei einem Vorhaben steht a zwischen der Form von ir und dem zweiten Verb.'],
['Nos vemos a las seis en la plaza, delante de la fuente.', 'Wir sehen uns um sechs auf dem Platz vor dem Brunnen.', 'Was ist vereinbart?', 'Um sechs vor dem Brunnen', 'Um sieben am Strand', 'Um sechs im Café'],
`¿Qué vas a hacer hoy?|Was machst du heute?|2|Du willst das Zentrum besuchen.|Hoy voy a visitar el centro.
Tengo tiempo esta tarde.|Ich habe heute Nachmittag Zeit.|3|Lade mich auf einen Kaffee ein.|¿Vamos a tomar un café?~¿Quieres tomar un café?`);

lesson('despedida', 'Flexibel reagieren', 'Ändere einen Plan und verabschiede dich.',
`Hoy no puedo.|Heute kann ich nicht.|Heute heißt hoy. Das h wird nicht gesprochen.
¿Y mañana?|Und morgen?|Mañana kann morgen heißen. La mañana bezeichnet den Vormittag.
¿Te viene bien a las siete?|Passt es dir um sieben?|Te viene bien fragt, ob etwas für dein Gegenüber passt.
Hace mucho calor.|Es ist sehr heiß.|Bei Wetterbeschreibungen hörst du oft hace, etwa hace frío für es ist kalt.
Ha sido un placer.|Es hat mich gefreut.|Ein freundlicher Abschied. Ha klingt wie ein kurzes a.
¡Nos vemos mañana!|Wir sehen uns morgen!|Nos vemos passt auch ohne Zeitangabe als lockerer Abschied.`,
['Mañana und por la mañana', 'Mañana allein bedeutet morgen. Por la mañana sagt, zu welcher Tageszeit etwas passiert. Beides kann in einem Satz stehen.', 'Nos vemos mañana por la mañana.', 'Wir sehen uns morgen früh.', '„Am Vormittag“ heißt por ___ mañana.', 'la', 'el', 'las', 'Als Tageszeit ist la mañana weiblich und steht in der Einzahl.'],
['Hoy no puedo. ¿Quedamos mañana a las siete en la plaza?', 'Heute kann ich nicht. Treffen wir uns morgen um sieben auf dem Platz?', 'Was ist der neue Vorschlag?', 'Morgen um sieben', 'Heute um sieben', 'Morgen um sechs'],
`¿Quedamos hoy para cenar?|Treffen wir uns heute zum Abendessen?|1|Sag, dass du heute nicht kannst.|Lo siento, hoy no puedo.~No puedo hoy.
Entonces, mañana a las siete. ¡Hasta luego!|Dann morgen um sieben. Bis später!|6|Verabschiede dich bis morgen.|Hasta mañana.~Nos vemos mañana a las siete.`);

})(Dilo);
