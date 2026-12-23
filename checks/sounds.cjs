/* Deterministic sound alignment and offline inventory checks. No microphones or installed models. */
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const part of ['course','voices','word-index','slow-index','sounds'])require('../app/'+part+'.js');
const {inspect,tokenize,spelling,guide}=Dilo.sounds;
const track=(str,conf=95)=>str.split(' ').map((v,i)=>[v,conf,100+i*74]);
const two=(es,ctc=es)=>({es:track(es),ctc:track(ctc)});
const word=(w,es,ctc=es)=>inspect(w,two(es,ctc),{unit:true});
const codes=w=>spelling(w).map(p=>p.p).join('');
for(const [w,ipa] of Object.entries({hola:'ola',leche:'leCe',calle:'kaYe',quiero:'kiero',
 guitarra:'gitaRa',gente:'xente',llave:'Yabe',pingüino:'pinguino',españa:'españa',hoy:'oi',
 cerveza:'zerbeza',hielo:'ielo',taxi:'taksi'}))assert.equal(codes(w),ipa,w);
assert.deepEqual(tokenize('¿UN cafe\u0301, sen\u0303or?'),['un','café','señor']);
const phrase='Un café con leche, por favor.';
const off=two('u n k a f e k o n l e s e p o ɾ f a b o ɾ');
for(const live of [false,true]){
 const r=inspect(phrase,off,{live});
 assert.equal(r.index,3);assert.equal(r.grade,'adjust');
 const w=r.words[r.index];
 assert.equal(w.word,'leche');assert.equal(w.focus.letters,'ch');
 assert.deepEqual([w.focus.from,w.focus.to],[2,4]);assert.equal(w.focus.heard,'s');
 assert.match(guide(w.word,w.focus),/„s“.*„tsch“/);
 assert(w.span[0]<off.ctc[9][2]&&w.span[1]>off.ctc[12][2]&&w.span[1]<off.ctc[14][2]);
}
assert.equal(word('leche','l e s e').grade,'adjust');
assert.equal(word('leche','l e t͡ʃ e','l e tʃ e').grade,'good');
assert.equal(word('leche','l e s e','l e tʃ e').grade,'unknown');
assert.equal(word('leche','m e s a').grade,'different');
assert.equal(word('leche','l e e').words[0].focus?.heard,'');
assert.equal(word('españa','e s p a n a').words[0].focus?.letters,'ñ');
assert.equal(word('mañana','m a ɲ a n a').grade,'good');
assert.equal(word('cerveza','θ e ɾ b e θ a','s e ɾ β e s a').grade,'good');
assert.equal(word('llave','ʝ a b e','ʎ a β ɛ').grade,'good');
assert.equal(word('hola','o l a').grade,'good');
for(const onset of ['x','h','χ']){
 const h=word('hola',onset+' o l a','h o l a').words[0].focus;
 assert.equal(h?.letters,'h');assert.equal(h?.from,0);
 assert.match(guide('hola',h),/h stumm.*„o“/);
}
assert.equal(word('hola','x o l a','o l a').grade,'unknown');
assert.equal(word('hola','k o l a').index,-1);
assert.equal(inspect('Es hora',two('e s h o ɾ a')).index,-1);
assert.equal(inspect('El hotel',two('e l x o t e l')).words[1].focus?.letters,'h');
assert.equal(inspect('Un café',two('u n ɡ a f e')).index,-1);
assert.equal(word('caliente','k a l ʝ e n t e','k a l j ɛ n t e').grade,'good');
assert.equal(word('jefe','x e f e','h e f e').grade,'good');
assert.equal(word('mesa','m i s a').words[0].focus?.letters,'e');
assert.equal(word('perro','p e ɾ o').words[0].focus?.letters,'rr');
assert.equal(word('perro','p e r o').grade,'good');
assert.equal(word('perro','p e ɾ o','p e r o').grade,'unknown');
assert.equal(word('no','m a').index,-1);
assert.equal(word('norman','n o l m a n').index,-1);
assert.equal(inspect('Un café con leche',two('u n k a f e l e tʃ e')).index,-1);
const weak=two('l e s e');weak.ctc[2][1]=14;
assert.equal(inspect('leche',weak,{unit:true}).grade,'unknown');
for(const bad of [null,{}, {es:[],ctc:[]},{es:track('l e s e'),ctc:[[null,1]]},
 {es:track('l e s e'),ctc:track('l e s e',101)}, {es:track('l e s e'),ctc:track('l e s e',NaN)}]){
 const r=inspect('leche',bad,{unit:true});assert(!r.checked);assert.equal(r.index,-1);
}
const names=[...new Set(Object.keys(Dilo.voiceMap.a).flatMap(tokenize))].sort();
assert.deepEqual(Object.keys(Dilo.wordIndex),names);
let at=0;
for(const w of names){
 const [o,size]=Dilo.wordIndex[w];
 assert.equal(o,at);assert(size>1000);at+=size;
}
assert.equal(at,fs.statSync('app/offline/palabras.bin').size);
let slow=0;
for(const [w,[o,n]] of Object.entries(Dilo.slowIndex)){
 assert(Object.hasOwn(Dilo.wordIndex,w));assert.equal(slow,o);assert(n>1000);
 slow+=n;
}
assert.equal(slow,fs.statSync('app/offline/despacio.bin').size);
assert(Object.hasOwn(Dilo.slowIndex,'leche'));
console.log('PASS phoneme agreement, regional variants, weak evidence, word timing and',names.length,'isolated examples');
