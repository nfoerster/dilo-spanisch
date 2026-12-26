/* The same exercises run under a beginner, a guided and an experienced profile. */
'use strict';
const assert=require('node:assert/strict');
for(const part of ['course','basics','ordering','travel','market','scenes','journeys','variations','extras','engine','missions','skills'])require('../app/'+part+'.js');
require('../mobile/merge.js');
const D=globalThis.Dilo,S=D.skills,copy=structuredClone,date=D.day();
let serial=0;
function id(){return (++serial).toString(16).padStart(32,'0')}
function store(s,plan,progress,key=id()){
 S.commit(s,key,plan,progress);
 const r=s.speaking.find(x=>x.id===key);
 if(serial===1)r.at=Date.now()+2000; // one device is slightly ahead
 return r;
}
function master(s,...ids){
 for(const card of ids){
   D.schedule(s,card,'good',D.shift(date,-1));
   D.schedule(s,card,'good',date);
 }
}
function say(t,p,accepted,other={},practice=null){
 S.observe(t,p,{attempt:true,accepted,advance:true,...other},practice);
}
function round(s,scene,answers,options={}){
 const p=S.choose(s,scene,options),t=S.track();
 answers.forEach(a=>say(t,p,a));
 return store(s,p,t);
}
const rookie=D.fresh();
assert.deepEqual(S.matched('No tengo una reserva.', ['reserva-1']),[]);
assert.deepEqual(S.matched('Quisiera una mesa para tres noches.', ['reserva-3']),[]);
assert.deepEqual(S.matched('Somos tres.', ['reserva-3']),['reserva-3']);
assert.deepEqual(S.matched('¿Puedo dejar mi maleta aquí?', ['salida-3']),['salida-3']);
assert.deepEqual(S.matched('Una barra, por favor.', ['pan-1']),['pan-1']);
assert.deepEqual(S.matched('Una pantalla.', ['pan-1']),[]);
assert.deepEqual(S.matched('Tengo una reserva a nombre de Carmen.', ['reserva-1','hotel-1','reserva-2']),['hotel-1']);
assert(!D.summary(rookie).includes('## Im Gespräch'));
for(const scene of D.scenarios){
 const s=D.fresh(),key='scene:'+scene.id;
 assert(D.variants[scene.id]&&D.variants[scene.id].turns.length);
 s.done[key]={score:92,best:92,date,count:1,variant:0};
 assert.equal(D.sceneVersion(s,scene.id),0);
 s.done[key].count++;
 assert.equal(D.sceneVersion(s,scene.id),1);
 s.pending[key]=D.build(s,'scene',scene.id);
 s.done[key].score=62;
 assert.equal(D.sceneVersion(D.restore(JSON.stringify(s)),scene.id),1);
 delete s.pending[key];
 assert.equal(D.sceneVersion(s,scene.id),0);
 s.done[key].variant=1;
 assert.equal(D.sceneVersion(s,scene.id),1);
 s.done[key].score=92;
 assert.equal(D.sceneVersion(s,scene.id),0);
}
assert.equal(S.choose(rookie).scene,'plaza');
assert.equal(S.choose(rookie,'digits'),null);
assert(D.compare('dos croissants',['Dos cruasanes.']).exact);
assert(!D.compare('dos semanas',['Dos cruasanes.']).exact);
assert.equal(S.choose(rookie,'garbage'),null);
assert.equal(S.choose(rookie,'terraza',{level:'plus'}).auto,false);
assert.equal(S.choose(rookie,'terraza',{level:'plus'}).level,'plus');
assert.equal(S.choose(rookie,'terraza',{level:'garbage'}).level,'basic');
assert.equal(Object.keys(D.missions).length,D.scenarios.length+1);
let cases=0;
for(const [scene,topic] of Object.entries(D.missions)){
 const all=new Set();
 assert.equal(topic.cases.length,3);
 assert(topic.cards.every(k=>D.byCard[k]));
 assert.equal(new Set(topic.cases.map(m=>m.es)).size,3);
 const rich=D.fresh();master(rich,...topic.cards);
 assert.equal(S.choose(rich,scene).level,'basic','new scene always starts easy: '+scene);
 for(let offset=0;offset<3;offset++){
   const p=S.choose(rookie,scene,{offset});
   const m=topic.cases[p.variant];
   assert(p.auto&&p.level==='basic'&&!p.familiar);
   assert.equal(p.target,m.card);assert.equal(p.goal,m.goal);
   assert.equal(p.cards[0],p.target);assert(p.cards.length<=6);
   assert(p.pool.every(k=>D.byCard[k]));
   assert(m.challenge&&m.de&&m.example&&m.es&&m.goal);
   assert(S.matched(m.example,p.pool).includes(p.target),scene+' '+p.target+' '+m.example);
   all.add(p.variant);cases++;
 }
 assert.equal(all.size,3);
 const rotate=D.fresh();
 const seen=[];
 for(let i=0;i<4;i++){
   const before=S.choose(rotate,scene);
   seen.push(before.variant);
   round(rotate,scene,['Sí.']);
 }
 assert.equal(new Set(seen.slice(0,3)).size,3,'rotation '+scene);
 assert.equal(seen.at(-1),seen[0]);
 assert.equal(S.choose(rotate,scene).level,'basic');
}
for(const lesson of D.lessons){
 const ids=new Set();
 for(let offset=0;offset<6;offset++){
   const p=S.choose(rookie,'profe',{lesson,offset});
   assert(p.goal.includes(D.byCard[p.target].de));
   const reply=D.byCard[p.target].es,free=S.track(),helped=S.track();
   say(free,p,reply);
   assert(free.used.includes(p.target),p.target+' not credited when explicitly requested');
   say(free,p,reply);assert.equal(free.free,1);
   S.help(helped);say(helped,p,reply);
   assert.equal(helped.free,0);assert(helped.aided.includes(p.target));
   ids.add(p.target);
 }
 assert.equal(ids.size,6);
}
const prof=D.fresh();
assert.equal(round(D.fresh(),'despacio',['Por favor.','¡Hola!']).free,0);
prof.done['lesson:pan']={date,score:92,best:92,count:1};
assert.equal(S.choose(prof,'profe',{lesson:D.byLesson.pan}).level,'normal');
assert.equal(S.choose(prof,'profe',{lesson:D.byLesson.ayer}).level,'basic');
const restaurant=D.fresh(),lines=['Tengo una reserva.','Para 3 personas.','La cuenta, por favor.'];
const first=round(restaurant,'mesa',lines);
assert.equal(first.free,3);assert.equal(first.used.length,3);
let p=S.choose(restaurant,'mesa');
assert.equal(p.level,'normal');assert.notEqual(first.variant,p.variant);
round(restaurant,'mesa',lines);
p=S.choose(restaurant,'mesa');
assert.equal(p.level,'plus');
assert.equal(S.choose(restaurant,'barco').level,'basic');
assert.equal(S.choose(restaurant,'barco').target,'reserva-3');
assert(S.choose(restaurant,'barco').transfer);
assert.equal(S.choose(restaurant,'barco').known[0],'reserva-3');
assert.equal(S.choose(restaurant,'libre').level,'basic');
const same=D.fresh();
const short=round(same,'mesa',['Hola','Gracias','Vale','No','Asdf ghjkl','Tengo una reserva.','Tengo una reserva.']);
assert.equal(short.free,1);assert.equal(short.short,6);
assert.equal(S.choose(same,'mesa').level,'basic');
const used=D.fresh();
const order=round(used,'terraza',['Un café con leche, por favor.','Agua sin gas.','Para llevar.']);
assert.equal(order.free,3);
assert(order.used.includes('agua-1'));
assert(!order.used.includes('cafe-1'));
master(used,'cuenta-2');
assert.equal(S.choose(used,'panaderia').target,'cuenta-2');
assert(S.choose(used,'panaderia').transfer);
const connect=D.fresh();
master(connect,'salida-3');
const trip=S.choose(connect,'maleta');
assert.equal(trip.level,'basic');assert.equal(trip.anchor,'maleta');assert.match(trip.reason,/maleta/);
assert.equal(S.choose(connect,'plaza').anchor,undefined);
D.schedule(connect,'salida-3','again');
assert.equal(S.choose(connect,'maleta').anchor,undefined);
const lesson=D.fresh();
lesson.done['scene:mesa']={count:1,date,best:89,score:89};
p=S.choose(lesson,'mesa');
assert.equal(p.level,'normal');
let t=S.track();
for(const text of lines)say(t,p,text);
assert.equal(S.difficulty(p,t),'plus');
S.help(t);assert.equal(S.difficulty(p,t),'basic');
say(t,p,'Con tarjeta, por favor.');
assert.equal(t.guided,1);assert.equal(t.free,3);
assert.equal(S.difficulty(S.choose(lesson,'mesa',{level:'plus'}),t),'plus');
t=S.track();
for(const text of lines)say(t,S.choose(rookie,'mesa'),text);
assert.equal(S.difficulty(S.choose(rookie,'mesa'),t),'basic');
t=S.track();
S.observe(t,p,{support:true});
say(t,p,'Tengo una reserva.');
say(t,p,'Para tres personas.',{modelled:true});
say(t,p,'La cuenta, por favor.',{solved:'booking'});
say(t,p,'Me llamo Elena.',{advance:false,focus:'intro',practice:{}});
assert.equal(t.errors,1);assert.equal(t.guided,3);assert.equal(t.free,0);
assert(!t.fixed);
S.observe(t,p,{attempt:false,advance:true});
assert(!t.assisted);
say(t,p,'Me llamo Elena.',{solved:'intro'});
assert(t.fixed);assert.equal(t.free,0);
const change=store(restaurant,S.choose(restaurant,'mesa'),t);
assert.equal(S.choose(restaurant,'mesa').level,'basic');
assert(!/Elena|replies|llamo|tengo una|Practice|accepted|text|pcm|transcript/i.test(JSON.stringify(change)));
const re=copy(restaurant);
re.recent=[{date,key:'live:mesa',ms:200,good:0,total:0,spoken:0,live:1,focus:'booking'}];
p=S.choose(re);
assert.equal(p.focus,'booking');assert.equal(p.target,'reserva-2');assert.equal(p.level,'basic');
assert.notEqual(S.choose(re,'mini',{offset:1}).variant,p.variant);
assert.equal(S.choose(re,'mini',{offset:1}).focus,'');
D.restore(JSON.stringify(re));
const previous=D.fresh();delete previous.speaking;D.restore(previous);
assert.equal(S.choose(previous).level,'basic');
const pc=copy(previous),phone=copy(previous);
const shared=round(pc,'checkin',['A nombre de Paloma.','Dos noches.']);
const travel=round(phone,'barco',['Para tres personas.']);
const merged=D.merge(previous,pc,phone);
assert.equal(merged.speaking.length,2);
assert.deepEqual(S.combine(merged.speaking,pc.speaking),merged.speaking);
assert(!JSON.stringify(merged).includes('Paloma'));
assert(D.summary(merged).includes('## Im Gespräch'));
assert(D.summary(merged).includes(D.byScene.barco.title));
assert(!D.summary(merged).includes('Paloma'));
assert.equal(S.overview(merged).length,2);
const past=round(merged,'profe',['Una barra de pan.'],{lesson:D.byLesson.pan});
assert.equal(S.overview(merged)[0].lesson,'pan');
assert.equal(S.overview(merged)[0].last.id,past.id);
const undo=copy(pc);
S.commit(undo,shared.id,S.choose(pc,'checkin',{variant:shared.variant}),S.track());
assert.equal(D.merge(previous,pc,undo).speaking[0].free,0);
assert.equal(D.merge(previous,undo,pc).speaking[0].free,0);
for(const bad of [{used:['Nombre Propio']},{aided:['hola-1','hola-1']},{free:-1},{short:1.2},{scene:'__proto__'},
 {variant:3},{id:'invalid'},{focus:'constructor'},{target:'hola-100'},{fixed:'no'},{transcript:'private'}]){
 assert.throws(()=>D.restore({...D.fresh(),speaking:[{...travel,...bad}]}));
}
const many=D.fresh();
for(let i=0;i<12;i++){
 const newest=round(many,'mesa',lines);assert.equal(newest,many.speaking[0]);
 if(!i)newest.at=Date.now()+3000;
}
assert.equal(many.speaking.length,S.keep);D.restore(many);
// Successful chat-only use should include old and new settings and advance
// the difficulty even when the learner does not use the fixed course path.
for(const assisted of [true,false]){
 const learner=D.fresh(),used=new Set(),levels=new Set();
 for(let i=0;i<38;i++){
   const next=S.choose(learner),progress=S.track();
   used.add(next.scene);levels.add(next.level);
   for(const m of D.missions[next.scene].cases){
     if(assisted)S.help(progress);
     say(progress,next,m.example);
   }
   const r=store(learner,next,progress);
   learner.recent.unshift({key:'live:'+next.scene,roundId:r.id,mini:true,live:3,date,ms:60000,good:0,total:0,spoken:3});
 }
 D.restore(learner);
 if(assisted){
   assert.deepEqual([...levels],['basic']);
   assert(used.size>=3);
 }else{
   assert.equal(used.size,25);assert.equal(levels.size,3);
 }
}
console.log('PASS',cases,'missions,',D.cards.length,'lesson targets, rotation, support, transfers, privacy, undo and multi-device merge');
