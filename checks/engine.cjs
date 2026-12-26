const assert=require('node:assert/strict'),fs=require('node:fs');
for(const part of ['course','basics','ordering','travel','market','scenes','journeys','variations','extras','engine','missions','skills','voices'])require('../app/'+part+'.js');
const D=globalThis.Dilo;
const files=fs.readdirSync('app/voices');
let expected=0,steps=0,renderable=0,runs=0;
function audio(text,v='a'){
 const stem=D.voiceMap[v][text];
 assert(stem,'no '+v+' clip for '+text);
 const file=fs.statSync('app/voices/'+stem+'.mp3');
 assert(file.size>1900);expected++;
}
for(const v of ['a','b'])Object.keys(D.voiceMap[v]).forEach(x=>audio(x,v));
const fileCount=expected;
assert.equal(files.length,expected);
assert.equal(new Set(D.cards.map(x=>x.id)).size,D.cards.length);
assert.equal(new Set(D.cards.map(x=>x.es)).size,D.cards.length);
assert.equal(new Set(D.path).size,D.path.length);
assert.equal(new Set(D.lessons.map(l=>l.id)).size,D.lessons.length);
assert.equal(new Set(D.scenarios.map(l=>l.id)).size,D.scenarios.length);
assert(!D.lessons.some(l=>D.byScene[l.id]));
for(const c of D.cards){
 assert(c.es&&c.tip&&c.de&&D.byLesson[c.lesson]);audio(c.es);
}
for(const l of D.lessons){
 audio(l.rule.es);audio(l.read.es);assert(l.rule.why&&l.rule.body&&l.rule.name&&l.read.question);
 assert.equal(l.cards.length,6);assert.equal(l.turns.length,2);
 assert.equal(new Set(l.turns.map(t=>t.card)).size,2);
}
for(const sc of D.scenarios){
  audio(sc.ending[0],'b');audio(D.variants[sc.id].ending[0],'b');
  assert.equal(sc.turns.length,D.variants[sc.id].turns.length);
}
for(const list of [...D.scenarios,...D.lessons,...Object.values(D.variants)]){
 for(const t of list.turns){
   assert(t.answer&&t.say&&t.cue&&t.meaning);
   audio(t.answer);t.also.forEach(x=>audio(x));audio(t.say,'b');
   assert(D.compare(t.answer,[t.answer,...t.also]).exact);
 }
}
for(const n of D.numbers)audio(n.es);
function run(state,key,date,errors=false,serialize=false){
 const r=D.build(state,...key.split(':'),{seed:314159});
 assert(r,key);state.pending[key]=r;runs++;
 const originalN=r.tasks.length;
 const got=new Set();
 while(r.at<r.tasks.length){
   const t=r.tasks[r.at],info=D.info(t);
   steps++;assert(steps<20000,'unbounded retry loop');
   const tested=!['rule','learn'].includes(t.k);
   if(tested&&info.c)got.add(info.c.id);
   D.tick(state,r,9000,date);
   if(tested){
     for(const quiet of [true,false]){
       const set=D.labels(t,quiet,r.seed+r.at*9973);
       assert.equal(set.length,3,JSON.stringify(t));assert.equal(set.filter(o=>o.right).length,1);
       assert.equal(new Set(set.map(o=>o.text)).size,3);
       assert(set.every(o=>o.text),key);renderable++;
     }
   }
   const grade=tested?(errors?(r.at%2?'hard':'again'):'good'):'seen';
   D.record(state,r,{grade},date);
   const count=state.days[date].answers;
   D.record(state,r,{grade},date);
   assert.equal(state.days[date].answers,count,'double submission');
   if(serialize){
     const read=D.restore(JSON.stringify(state)),next=read.pending[key];
     assert.equal(next.at,r.at);
     assert.deepEqual(next.feedback,r.feedback);
     if(tested)assert.deepEqual(D.labels(next.tasks[next.at],next.feedback.quiet,next.seed+next.at*9973),D.labels(t,state.prefs.quiet,r.seed+r.at*9973));
   }
   D.advance(state,r,date);
 }
 assert(!state.pending[key]);assert(state.done[key]);
 if(r.mode==='lesson')D.byLesson[r.ref].cards.forEach(c=>assert(got.has(c.id),'missing test '+c.id));
 assert(r.at<=originalN+3);
 return r;
}
for(const quiet of [true,false]){
 const s=D.fresh();s.prefs.quiet=quiet;
 for(const key of D.path)run(s,key,D.day(),false,!quiet);
 assert.equal(D.next(s),undefined);assert.equal(D.stats(s).seen,288);
 assert.equal(D.stats(s).lessons,48);assert.equal(D.stats(s).path,D.path.length);
 assert.equal(D.stats(s).stable,0);
 assert.equal(D.stats(s).due,0);assert.equal(D.stats(s,D.shift(D.day(),1)).due,288);
 assert.equal(D.sceneDue(s,D.shift(D.day(),3)).length,13);
 assert.equal(s.recent.length,40);
 D.restore(JSON.stringify(s));
 for(const sc of D.scenarios)run(s,'scene:'+sc.id,D.day(),true);
 for(const l of D.lessons)run(s,'grammar:'+l.id,D.day(),true);
 for(const ch of D.chapters)for(const k of ['read','grammar'])run(s,k+':ch'+ch.id,D.day(),true);
 for(const style of ['count','hear','say'])run(s,'numbers:0-100-'+style,D.day(),true);
 for(const k of ['cards:smart','listen:smart','speak:smart','cards:today'])run(s,k,D.day(),true);
 D.restore(JSON.stringify(s));
}
const s=D.fresh(),id='hola-1',t0='2026-03-28';
const coached={key:'live:mesa',date:t0,ms:100,live:1,good:0,total:0,spoken:1,mini:true,focus:'booking',repaired:true};
assert.deepEqual(D.restore({...D.fresh(),recent:[coached]}).recent[0],coached);
for(const bad of [{mini:1},{focus:'Unrecognised personal text'},{repaired:'no'}]){
  assert.throws(()=>D.restore({...D.fresh(),recent:[{...coached,...bad}]}));
}
const cal=(n)=>D.shift(t0,n);
D.schedule(s,id,'seen',cal(0));assert.equal(s.terms[id].due,t0);
for(let i=0;i<5;i++)D.schedule(s,id,'good',cal(0));
assert.equal(s.terms[id].stage,1);assert.equal(s.terms[id].due,'2026-03-29');
assert.equal(D.seenBy(s,cal(0)),1);assert.equal(D.seenBy(s,cal(-1)),0);
D.schedule(s,id,'good',cal(1));assert.equal(s.terms[id].due,'2026-04-01');
D.schedule(s,id,'good',cal(4));assert.equal(s.terms[id].due,'2026-04-08');assert.equal(D.stats(s,cal(5)).stable,1);
D.schedule(s,id,'hard',cal(5));assert.equal(s.terms[id].due,cal(6));
D.schedule(s,id,'again',cal(5));assert.equal(s.terms[id].due,cal(5));assert.equal(D.stats(s,cal(5)).stable,0);
D.schedule(s,id,'good',cal(5));assert.equal(s.terms[id].stage,1);
assert.equal(D.shift('2026-10-25',1),'2026-10-26');
assert.equal(D.shift('2027-01-01',-1),'2026-12-31');
assert.equal(D.shift('2028-02-28',1),'2028-02-29');
const q=D.fresh();
for(let i of [0,1,2,4,5])run(q,'lesson:hola',cal(i));
assert.equal(D.stats(q,cal(5)).streak,2);
assert.equal(D.stats(q,cal(6)).streak,2);
assert.equal(D.stats(q,cal(7)).streak,0);
assert.equal(D.stats(q,cal(5)).days,5);
assert(!D.compare('agua sin gas',['agua con gas']).exact);
assert(D.compare('Que TAL',['¿Qué tal?']).exact);
assert(!D.compare('ano',['año']).exact);
assert(D.compare('Tengo 2 noches.',['Tengo dos noches']).exact);
assert(D.compare('12 €',['Doce euros.']).exact);
assert(!D.compare('con agua gas',['Agua con gas.']).exact);
assert.deepEqual(D.compare('La cuenta por favor',['La cuenta, la cuenta por favor']).hit,[false,false,true,true,true,true]);
assert(D.speechHint('un reserva',D.compare('un reserva',['una reserva'])).includes('weiblichen'));
assert(D.speechHint('tengo reserva',D.compare('tengo reserva',['tengo una reserva'])).includes('fehlt'));
assert(D.compare('', ['Hola']).exact===false);
assert(!D.compare('hola …',['¡Hola!']).exact);
const advice=(said,es)=>D.speechHint(said,D.compare(said,[es]));
assert(advice('agua con gas','Agua sin gas.').includes('ohne'));
assert(advice('a la derecha','A la izquierda.').includes('links'));
assert(advice('dos','doce').includes('12'));
assert.equal(advice('agua con gas','Agua con gas.'),'');
assert.equal(advice('…','¡Hola!'),'');
const echo=D.fresh();
// A historic hands-free entry remains readable after the switch to scored responses.
Object.assign(D.dayRecord(echo,t0),{ms:62544,steps:5,spoken:5,rounds:1});
echo.done['echo:plaza']={date:t0,count:1,score:null,best:null};
echo.recent.push({key:'echo:plaza',date:t0,ms:62544,good:0,total:0,spoken:5});
assert.equal(D.stats(echo,t0).spoken,5);
assert.equal(D.stats(echo,t0).ms,62544);
assert.equal(D.stats(echo,t0).scenes,0);
assert.equal(D.stats(echo,t0).seen,0);
assert.equal(D.next(echo),'lesson:hola');
assert.equal(D.stats(D.restore(JSON.stringify(echo)),t0).rounds,1);
assert(D.summary(echo,t0).includes('Mitsprechen · Auf der Plaza'));
assert.equal(D.reviewPlan(echo,t0).length,0);
D.schedule(echo,'hola-1','good',t0);D.schedule(echo,'hola-4','again',t0);
echo.done['scene:plaza']={date:t0,count:1,score:80,best:80,variant:0};
assert.equal(D.sceneVersion(echo,'plaza'),0);
echo.pending['scene:plaza']=D.build(echo,'scene','plaza',{version:1});
assert.equal(D.sceneVersion(D.restore(JSON.stringify(echo)),'plaza'),1);
delete echo.pending['scene:plaza'];
assert.deepEqual(D.reviewPlan(echo,t0).map(g=>g.date),[t0,cal(1),cal(3)]);
assert.equal(D.reviewPlan(echo,cal(1))[0].cards.length,2);
assert.equal(D.reviewPlan(echo,cal(10))[0].scenes.length,1);
const ns=D.fresh();
D.schedule(ns,'n-8','again');D.schedule(ns,'n-4','good');
for(let seed=0;seed<100;seed++){
  const task=D.build(ns,'numbers','1-10-hear',{seed,limit:4});
  assert.equal(task.tasks[0].id,'n-8');assert(!task.tasks.some(t=>t.id==='n-4'));
  assert.equal(D.build(ns,'numbers','1-10-count',{seed}).tasks.map(t=>t.id).join(','),'n-1,n-2,n-3,n-4,n-5,n-6,n-7,n-8,n-9,n-10');
  for(const k of ['hear','say']){
    const t={k,id:'bien-1'},other=D.byCard['bien-2'];
    assert(!D.labels(t,true,seed).some(op=>op.text===other.es||op.text===other.de));
    if(k==='say')assert(D.alternatives(t).includes(other.es));
  }
}
const malformed=[null,'{',{},[],{...q,days:{'2027-02-30':q.days[cal(1)]}},{...q,version:2},{...q,marks:['x']},{...q,pending:{'lesson:hola':{}}}];
malformed.forEach(x=>assert.throws(()=>D.restore(x)));
console.log({fileCount,steps,renderable,runs,results:'PASS all units, dialogue, repetition, save validation and calendar transitions'});
