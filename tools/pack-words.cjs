/* Join reviewed Piper takes. Sentence packs and previously downloaded Vosk stay unchanged. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.build','words');
require('../app/course.js');require('../app/voices.js');require('../app/sounds.js');
const words=[...new Set(Object.keys(Dilo.voiceMap.a).flatMap(Dilo.sounds.tokenize))].sort();
const takes=new Map();
for(const [id,names] of Object.entries(require('./word-takes.json'))){
 for(const w of names){
   if(takes.has(w)||!words.includes(w)||!/^\d+$/.test(id))throw Error('Check selected reference for '+w);
   takes.set(w,id);
 }
}
const pieces=[],index={};
let at=0;
for(const word of words){
 const data=fs.readFileSync(path.join(build,word+'-'+(takes.get(word)||0)+'.mp3'));
 if(data.length<1000||data.length>50000)throw Error('Check audio for '+word);
 index[word]=[at,data.length];
 at+=data.length;pieces.push(data);
}
if(process.argv.includes('--pack')){
 fs.writeFileSync(path.join(root,'app','offline','palabras.bin'),Buffer.concat(pieces));
 fs.writeFileSync(path.join(root,'app','word-index.js'),'Dilo.wordIndex='+JSON.stringify(index)+';\n');
}
console.log('Isolated words',words.length,'bytes',at);

// Rebuild the alternate examples only when a new set of reviewed MP3s is provided.
// The originals, voice ID and continuation data are private and never part of a build.
if(process.argv.includes('--slow')){
 const source=path.join(root,'.build','ejemplos');
 const useBothSpeeds=new Set(['aeropuerto','ciudad','euro','gas','grande','gustan','gusto','mañana','pañuelo']);
 const chunks=[],slow={};let offset=0;
 for(const file of fs.readdirSync(source).filter(s=>s.endsWith('.mp3')).sort()){
   const word=file.slice(0,-4),data=fs.readFileSync(path.join(source,file));
   if(!Object.hasOwn(index,word)||data.length<1000||data.length>50000)throw Error('Check example '+file);
   slow[word]=[offset,data.length,...(useBothSpeeds.has(word)?[true]:[])];
   chunks.push(data);offset+=data.length;
 }
 if(!chunks.length)throw Error('Missing examples');
 fs.writeFileSync(path.join(root,'app','offline','despacio.bin'),Buffer.concat(chunks));
 fs.writeFileSync(path.join(root,'app','slow-index.js'),'Dilo.slowIndex='+JSON.stringify(slow)+';\n');
 console.log('Slow examples',chunks.length,'bytes',offset);
}
