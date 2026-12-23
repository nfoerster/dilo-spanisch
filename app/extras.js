(function(D) {
 const basic='cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
 const tens='cero diez veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien'.split(' ');
 D.numbers=Array.from({length:101},(_,i)=>{
   const es=basic[i]||tens[Math.floor(i/10)]+(i%10?' y '+basic[i%10]:'');
   return {id:'n-'+i,es,de:String(i),num:i,tip:i<11?'Sage die Zahl laut. Zähle dann von dort aus zwei Zahlen weiter.':
   i<16?'Achte auf die Endung ce. Das c klingt in Spanien oft wie ein englisches th.':
   i<20?'Hinter dieci hörst du die letzte Ziffer.':i===20?'Veinte ist der volle Zehner.':
   i<30?'Die Zahlen von 21 bis 29 beginnen mit veinti und werden als ein Wort gesprochen.':
   i===100?'Für genau 100 sagst du cien. Vor weiteren Zahlen wird daraus ciento.':
   i%10?'Zwischen Zehner und Einer hörst du ein kurzes y.':'Ein voller Zehner. Gegenüber den Zahlen von 13 bis 19 ist die Endung wichtig.'};
 });
 D.numberMap=Object.fromEntries(D.numbers.map(v=>[v.id,v]));
 D.startPhrases=[
   ['¡Hola!','Hallo!','Auch mittags oder am Abend funktioniert dieser kurze Gruß.','hola'],
   ['Un café con leche, por favor.','Einen Milchkaffee, bitte.','Du magst ihn schwarz? Sag einfach „Un café solo, por favor.“','cafe'],
   ['¿Cómo te llamas?','Wie heißt du?','Das ll klingt oft wie ein deutsches j.','nombre'],
   ['Agua sin gas.','Stilles Wasser.','Wasser mit Kohlensäure bestellst du mit „Agua con gas“.','agua'],
   ['Otra vez, por favor.','Noch einmal, bitte.','Praktisch, wenn dein Gegenüber zu schnell gesprochen hat.','repite'],
   ['La cuenta, por favor.','Die Rechnung, bitte.','Mit „Con tarjeta, por favor.“ bezahlst du per Karte.','cuenta'],
   ['A nombre de Norman.','Auf den Namen Norman.','Das passt zur Reservierung im Restaurant und im Hotel.','reserva'],
   ['¿Dónde está el centro?','Wo ist das Zentrum?','Centro ist männlich. Denk an den Artikel el.','centro'],
   ['¡Hasta luego!','Bis später!','Das h in hasta bleibt stumm.','hola'],
   ['¿Cuánto cuesta?','Wie viel kostet das?','Mit „¿Cuánto es en total?“ fragst du nach der Summe.','quince'],
   ['¿Tomamos un café?','Trinken wir einen Kaffee?','Die Wir-Form als Frage ist eine kurze Einladung.','planes'],
   ['¡Nos vemos mañana!','Wir sehen uns morgen!','Sag einfach „¡Nos vemos!“, wenn der Tag noch offen ist.','despedida']
 ].map(([es,de,tip,lesson])=>({es,de,tip,lesson,card:D.cards.find(c=>c.es===es)?.id}));
})(Dilo);
