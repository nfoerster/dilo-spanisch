/* Reconciliation invariants. No network, UI or learner data. */
'use strict';
const assert=require('node:assert/strict');
for(const part of ['course','basics','ordering','travel','market','scenes','journeys','variations','extras','engine','missions','skills'])require('../app/'+part+'.js');
require('../mobile/merge.js');
const D=globalThis.Dilo,clone=structuredClone,date='2026-07-14';
const base=D.fresh();
base.marks=['hola-1','repite-4'];
D.schedule(base,'hola-1','good',D.shift(date,-1));
const one=clone(base),two=clone(base);
one.marks=['repite-4','fruta-6'];two.marks=['hola-1','repite-4','talla-2'];
one.prefs.goal=10;two.prefs.speed=.85;
D.schedule(one,'hola-1','good',date);
D.schedule(two,'hola-1','again',date);
D.schedule(one,'agua-4','good',date);
D.schedule(two,'agua-4','hard',date);
const d1=D.dayRecord(one,date),d2=D.dayRecord(two,date);
Object.assign(d1,{steps:5,ms:15000,live:2,spoken:3});
Object.assign(d2,{steps:2,ms:2700,spoken:2,live:1});
const m=D.merge(base,one,two);
assert.deepEqual(new Set(m.marks),new Set(['repite-4','fruta-6','talla-2']));
assert.equal(m.prefs.goal,10);assert.equal(m.prefs.speed,.85);
assert.deepEqual(m.days[date],{steps:7,ms:17700,rounds:0,answers:0,good:0,spoken:5,new:1,live:3});
assert.equal(m.terms['agua-4'].attempts,2);
assert.equal(m.terms['hola-1'].attempts,3);
assert.equal(m.terms['hola-1'].stage,0);
assert.equal(m.terms['hola-1'].due,date);
assert.equal(D.stats(m,date).seen,2);
D.restore(JSON.stringify(m));
const pending=D.fresh(),key='lesson:nombre';
pending.pending[key]=D.build(pending,'lesson','nombre');
const a=clone(pending),b=clone(pending);
a.pending[key].at++;b.pending[key].at+=2;
assert.throws(()=>D.merge(pending,a,b),/choice/);
const c=clone(pending);
c.pending['lesson:agua']=D.build(c,'lesson','agua');
const both=D.merge(pending,a,c);
assert.equal(both.pending[key].at,1);
assert(both.pending['lesson:agua']);
const f=D.fresh(),p=clone(f),q=clone(f);
for(const [state,ms] of [[p,15000],[q,25000]]){
 Object.assign(D.dayRecord(state,date),{ms,steps:5,spoken:5,rounds:1});
 state.done['echo:plaza']={date,count:1,score:null,best:null};
 state.recent.push({key:'echo:plaza',date,ms,good:0,total:0,spoken:5});
}
const concurrent=D.merge(f,p,q);
assert.equal(concurrent.done['echo:plaza'].count,2);
assert.equal(concurrent.recent.length,2);
assert.equal(concurrent.days[date].ms,40000);
// The phone finishes correcting a spoken phrase while the PC starts the same scene.
const initial=clone(f);
initial.recent=[{key:'live:mesa',date,ms:470,spoken:1,live:1,good:0,total:0,focus:'booking',roundId:'a'.repeat(32)},...p.recent];
const phone=clone(initial),pc=clone(initial);
Object.assign(phone.recent[0],{ms:5540,live:3,spoken:3,repaired:true});
pc.recent.unshift({...initial.recent[0],roundId:'b'.repeat(32)});
for(const merged of [D.merge(initial,phone,pc),D.merge(initial,pc,phone)]){
 assert.deepEqual(merged.recent,[pc.recent[0],...phone.recent]);
 assert.equal(merged.recent.length,3);
}
const invalidRound=clone(initial);
invalidRound.recent[0].roundId='Hola';
assert.throws(()=>D.restore(invalidRound));
const untrusted=clone(f);
untrusted.days[date]={...d1,live:'<script>'};
assert.throws(()=>D.restore(untrusted));
console.log('PASS three-way sync, review intervals, duplicate new cards, concurrent sessions and invalid imports');
