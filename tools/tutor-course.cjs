/* A portable copy of course facts for the Windows tutor. No learner data, Node runtime or browser needed at inference time. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
for(const part of ['course','basics','ordering','travel','market','scenes','journeys','extras','missions'])require('../app/'+part+'.js');
const D=globalThis.Dilo;
const numbers=D.numbers.map(v=>v.es);
function price(scene,turn){
 const phrase=D.byScene[scene].turns[turn].say;
 const words=phrase.match(/(?:^| )([a-záéíóúñ]+) euros\b/i);
 const n=words?numbers.indexOf(words[1].toLowerCase()):-1;
 if(n<1)throw Error('Preis im Kurs prüfen: '+scene);
 return n;
}
const file=path.resolve(__dirname,'..','tutor','course.json');
const info={
 numbers,
 missions:Object.fromEntries(Object.entries(D.missions).map(([k,v])=>[k,v.cases.map(({goal,es,de,example,challenge,card})=>({goal,es,de,example,challenge,target:D.byCard[card].es}))])),
 prices:{entradas:price('entradas',1),cuantos:price('cuantos',3),regatear:price('regatear',1),mercado:price('mercado',1)},
 lessons:D.lessons.map(l=>({id:l.id,name:l.title,rule:l.rule.body,cards:Object.fromEntries(l.cards.map(c=>[c.es,c.de])),
   practice:l.turns.map(t=>[t.cue,t.say,t.meaning,t.answer])})),
 scenes:Object.fromEntries(D.scenarios.map(s=>[s.id,{role:s.role,title:s.title,
   lines:s.turns.filter(t=>!/pasaporte|documento/i.test(t.say)).map(t=>[t.say,t.meaning,t.answer])}]))
};
const body=JSON.stringify(info,null,2)+'\n';
if(process.argv.includes('--check')){
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8').replaceAll('\r','')!==body)throw Error('Kurs geändert. Bitte node tools/tutor-course.cjs ausführen.');
}else fs.writeFileSync(file,body);
console.log('Tutor:',info.lessons.length,'Lektionen,',Object.keys(info.scenes).length,'Szenen und Preise aus den Kursdaten');
