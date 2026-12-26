// The same broad phrase list is used for every utterance. Do not feed the
// current correct answer to the recognizer. Unknown segments remain visible.
const fs=require('fs');
require('../app/course.js');require('../app/voices.js');
const list=[...new Set(Object.keys({...Dilo.voiceMap.a,...Dilo.voiceMap.b})
  // The model's Spanish lexicon uses the French spelling for this word.
  .map(s=>s.toLocaleLowerCase('es').replace(/\bcruasanes\b/g,'croissants').replace(/[^a-záéíóúñü ]+/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean))];
list.push('no sí gracias vale hola qué tal bien por favor quiero quisiera deseo desearía para mi mí gustaría',
  'dónde es están cuanto cuesta cuantos cómo hay un una dos tres sin con leche agua y cerveza',
  'yo soy alemán alemana de alemania llamo te llamas nombre normalmente norma norman roma hombre',
  'no está no hay ni tampoco no puedo para aquí para llevar con sin sal azúcar gas hielo',
  'no me gusta no quiero no necesito muy bien sí nada más tiene café luego hoy mañana leche','[unk]');
fs.mkdirSync('app/offline',{recursive:true});
fs.writeFileSync('app/offline/phrases.js','Dilo.speechGrammar='+JSON.stringify(list)+';\n');
