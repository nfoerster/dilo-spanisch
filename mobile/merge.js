/* Three-way reconciliation for two devices that worked from the same revision.
 * A choice is required for competing edits to the very same exercise, or a full import.
 */
(function(D){
'use strict';
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const copy=o=>o==null?o:structuredClone(o);
const keys=(...objects)=>new Set(objects.flatMap(o=>Object.keys(o||{})));
const fail=()=>{throw Error('choice')};
const add=(a,b,c,k)=>{
 const x=a?.[k]||0,y=b?.[k]||0,z=c?.[k]||0;
 if(y<x||z<x)fail();
 return y+z-x;
};
function rows(base,local,cloud,both){
 const result={};
 for(const k of keys(base,local,cloud)){
   const a=base[k],b=local[k],c=cloud[k];
   const r=equal(a,b)?c:equal(a,c)?b:both(a,b,c,k);
   if(r!==undefined)result[k]=copy(r);
 }
 return result;
}
function newRounds(before,after){
 if(!before.length)return after;
 const index=after.findIndex(item=>equal(item,before[0])||item.roundId&&item.roundId===before[0].roundId);
 if(index<0)return after;
 return after.slice(0,index);
}
// A live session changes in place while the other device can start another round.
// Only its originating tab updates it. Retain the newest version of that one entry.
function updatedRounds(before,local,cloud){
 return before.map(item=>{
   if(!item.roundId)return item;
   const here=local.find(r=>r.roundId===item.roundId),there=cloud.find(r=>r.roundId===item.roundId);
   if(!here||equal(here,item))return there||item;
   return there&&there.live>here.live?there:here;
 });
}
function merge(base,local,cloud){
 D.restore(base);D.restore(local);D.restore(cloud);
 const result=D.fresh();
 result.speaking=D.skills.combine(local.speaking||[],cloud.speaking||[]);
 result.updated=Math.max(Date.now(),local.updated+1,cloud.updated+1);
 for(const key of Object.keys(result.prefs)){
   result.prefs[key]=local.prefs[key]!==base.prefs[key]?local.prefs[key]:cloud.prefs[key];
 }
 result.marks=[...new Set([...cloud.marks,...local.marks])].filter(id=>!base.marks.includes(id)||(local.marks.includes(id)&&cloud.marks.includes(id)));
 result.days=rows(base.days,local.days,cloud.days,(a,b,c)=>{
   if(!b||!c)fail();
   const day={};
   for(const k of ['ms','steps','spoken','rounds','new','answers','good'])day[k]=add(a,b,c,k);
   if(b.live||c.live)day.live=add(a,b,c,'live');
   return day;
 });
 // A concurrent vocabulary review may legitimately exercise a card twice.
 // Count both attempts, keep the more cautious next interval, count a new card only once.
 result.terms=rows(base.terms,local.terms,cloud.terms,(a,b,c,key)=>{
   if(!b||!c)fail();
   if(!a){
     const day=result.days[b.first>c.first?b.first:c.first];
     if(day?.new && Object.hasOwn(D.byCard,key))day.new--;
   }
   const v=copy(b.last>c.last?b:c.last>b.last?c:b.stage<c.stage?b:b.due<c.due?b:c);
   v.first=b.first<c.first?b.first:c.first;
   for(const k of ['attempts','good','miss'])v[k]=add(a,b,c,k);
   return v;
 });
 for(const k of keys(base.pending,local.pending,cloud.pending,base.done,local.done,cloud.done)){
   const val=s=>[s.pending[k],s.done[k]];
   if(!equal(val(base),val(local))&&!equal(val(base),val(cloud))&&(base.pending[k]||local.pending[k]||cloud.pending[k]))fail();
 }
 result.pending=rows(base.pending,local.pending,cloud.pending,fail);
 result.done=rows(base.done,local.done,cloud.done,(a,b,c)=>{
   if(!b||!c)fail();
   if(a && !kindsIndependent(a,b,c))fail();
   const r=copy(b.date>c.date?b:c);
   r.count=add(a,b,c,'count');
   r.best=b.best===null&&c.best===null?null:Math.max(b.best||0,c.best||0);
   return r;
 });
 result.recent=[...newRounds(base.recent,local.recent),...newRounds(base.recent,cloud.recent),...updatedRounds(base.recent,local.recent,cloud.recent)]
   .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,40).map(copy);
 return D.restore(result);
}
function kindsIndependent(a,b,c){return b.count>=a.count&&c.count>=a.count}
D.merge=merge;
})(typeof Dilo==='undefined'?globalThis.Dilo:Dilo);
