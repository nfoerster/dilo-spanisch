/* Receives in-memory synthetic decoder outputs from checks/phonetics.py. */
const assert=require('node:assert/strict'),fs=require('node:fs');
require('../app/course.js');require('../app/sounds.js');
const samples=JSON.parse(fs.readFileSync(0,'utf8'));
const grades={},alerts=[];
let sentences=0,altered=0;
for(const {phrase,unit,sounds,altered:changed} of samples){
 const r=Dilo.sounds.inspect(phrase,sounds,{unit});
 if(changed){
   const flagged=r.words[r.index];
   assert.deepEqual([flagged?.word,flagged?.focus?.letters,flagged?.focus?.heard],changed,phrase);
   altered++;continue;
 }
 if(unit)grades[r.grade]=(grades[r.grade]||0)+1;
 else sentences++;
 if(r.index!==-1||r.grade==='different')alerts.push([phrase,r.words[r.index]?.focus?.letters,r.grade]);
 if(unit&&['leche','hola'].includes(phrase))assert.equal(r.grade,'good',phrase);
}
assert.equal(altered,10);
console.log('Reference phrases',sentences,'reference words',grades,'intentional substitutions',altered,'review',alerts);
assert.deepEqual(alerts,[]);
console.log('PASS synthetic decoder regression. No human accuracy claim.');
