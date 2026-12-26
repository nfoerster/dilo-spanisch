// Build an exact, collision-checked speech manifest from the course.
const fs=require('node:fs'), crypto=require('node:crypto');
const parts=['course','basics','ordering','travel','market','scenes','journeys','variations','extras'];
for(const name of parts)if(fs.existsSync('app/'+name+'.js'))require('../app/'+name+'.js');
const map={a:{},b:{}}, jobs={};
function add(text, role='a'){
  if(!text)return;
  const stem=role+crypto.createHash('sha256').update(text).digest('hex').slice(0,12);
  if(jobs[stem] && jobs[stem].text!==text)throw new Error('Duplicate audio filename');
  map[role][text]=stem; jobs[stem]={name:stem,role,text};
}
function turn(t){add(t.say,'b');add(t.answer);t.also.forEach(x=>add(x))}
for(const c of Dilo.cards)add(c.es);
for(const l of Dilo.lessons){
  add(l.rule.es);add(l.read.es);l.turns.forEach(turn)
}
for(const s of [...Dilo.scenarios,...Object.values(Dilo.variants||{})]){s.turns.forEach(turn); add(s.ending[0],'b')}
for(const t of Dilo.numbers || []) add(t.es);
for(const t of Dilo.startPhrases || []) add(t.es);
for(const x of ['¡Muy bien!', '¡Hasta luego!', '¡Vamos!', '¡Hola, Norman!', '¡Genial!', '¡Perfecto!'])add(x,'b');
fs.mkdirSync('.build',{recursive:true});
fs.writeFileSync('.build/voice-jobs.json',JSON.stringify(Object.values(jobs),null,2));
fs.writeFileSync('app/voices.js','Dilo.voiceMap='+JSON.stringify(map)+';\n');
console.log('Audio jobs',Object.keys(map.a).length,'model answers,',Object.keys(map.b).length,'dialogue cues');
