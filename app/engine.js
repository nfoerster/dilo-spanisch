/* Dilo learning engine. All dates in the review calendar are local dates. */
(function(D){
'use strict';
const {lessons,byLesson,chapters,byCard,byScene,cards,scenarios,numbers,numberMap}=D;
const intervals=[0,1,3,7,14,30,60];
const path=chapters.flatMap(ch=>[...ch.lessons.map(l=>'lesson:'+l.id),'scene:'+ch.scenes[0].id,...(ch.id===8?['scene:final']:[])]);
const chapterKey=ref=>chapters.some(ch=>'ch'+ch.id===ref);
const modes=['lesson','scene','echo','cards','listen','speak','grammar','read','numbers','redo'];
const kinds=['learn','hear','say','rule','gap','read','turn','flash','select','number'];
const own=(o,k)=>o&&Object.hasOwn(o,k);
const two=v=>String(v).padStart(2,'0');
function day(d=new Date()) {return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());}
function dateOf(date){return new Date(date+'T12:00:00');}
function shift(date,days) {const dt=dateOf(date); dt.setDate(dt.getDate()+days);return day(dt)}
function dates(n,date=day()){return Array.from({length:n},(_,i)=>shift(date,i+1-n))}
function fresh(){
 return {app:'Dilo',version:1,updated:0,prefs:{goal:5,quiet:false,autoplay:true,speed:1,size:5},
   marks:[],days:{},terms:{},done:{},pending:{},recent:[],speaking:[]};
}
function dayRecord(state,today=day()) {
 return state.days[today]??={ms:0,rounds:0,answers:0,good:0,spoken:0,new:0,steps:0};
}
function tick(s,r,delta,today=day()){
 if(!r||!Number.isFinite(delta)||delta<=0)return;
 const ms=Math.round(Math.min(delta,60000));
 dayRecord(s,today).ms+=ms;r.ms+=ms;
}
function daily(s,date=day()){return s.days[date]||{ms:0,rounds:0,answers:0,good:0,spoken:0,new:0,steps:0}}
function seenBy(s,date){
 return cards.reduce((sum,c)=>sum+Number(s.terms[c.id]?.first<=date),0);
}
function stats(s,date=day()){
 let streak=0,from=daily(s,date).steps?date:shift(date,-1);
 while(daily(s,shift(from,-streak)).steps)streak++;
 const activity=Object.values(s.days),sum=k=>activity.reduce((a,b)=>a+b[k],0);
 const terms=Object.entries(s.terms).filter(([id])=>own(byCard,id));
 return {ms:sum('ms'),answers:sum('answers'),good:sum('good'),spoken:sum('spoken'),days:activity.filter(d=>d.steps).length,
  rounds:sum('rounds'),seen:terms.length,stable:terms.filter(([,t])=>t.stage>=3).length,
  lessons:lessons.filter(l=>s.done['lesson:'+l.id]).length,scenes:scenarios.filter(l=>s.done['scene:'+l.id]).length,
  path:path.filter(p=>s.done[p]).length,streak,due:terms.filter(([,t])=>t.due<=date).length};
}
const cardFor=id=>own(byCard,id)?byCard[id]:own(numberMap,id)?numberMap[id]:null;
const next=s=>path.find(p=>!s.done[p]);
const newest=s=>Object.values(s.pending).sort((a,b)=>b.updated-a.updated)[0];
const due=(s,date=day())=>cards.filter(c=>s.terms[c.id]?.due<=date)
 .sort((a,b)=>s.terms[a.id].due.localeCompare(s.terms[b.id].due)||s.terms[a.id].stage-s.terms[b.id].stage);
function shuffled(arr,seed){ // reproducible options after a pause
 let a=arr.slice(),n=seed>>>0;
 for(let i=a.length-1;i>0;i--){n=(Math.imul(1664525,n)+1013904223)>>>0;const j=Math.floor((n/4294967296)*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function nextLesson(s){return lessons.find(l=>!s.done['lesson:'+l.id])||lessons[0]}
function practicePool(s,seed,scope,filter='all'){
 if(own(byCard,scope))return [byCard[scope]];
 let pool=scope==='today'?due(s):scope==='stars'?cards.filter(c=>s.marks.includes(c.id)):
   scope==='weak'?cards.filter(c=>s.terms[c.id]?.miss>0&&s.terms[c.id]?.stage<3):
   scope==='seen'?cards.filter(c=>s.terms[c.id]):own(byLesson,scope)?byLesson[scope].cards:
   chapterKey(scope)?cards.filter(c=>c.chapter===Number(scope.slice(2))):cards;
 if(filter==='due')pool=pool.filter(c=>s.terms[c.id]?.due<=day());
 if(scope==='today')return pool;
 if(scope==='smart'){
   const known=cards.filter(c=>s.terms[c.id]);
   const home=nextLesson(s);
   // Beginners start with a single set of phrases. No advanced distractors.
   const ordered=[...due(s),...shuffled(known,seed).sort((a,b)=>s.terms[a.id].stage-s.terms[b.id].stage),
     ...shuffled(home.cards,seed),...shuffled(cards.filter(c=>c.chapter===home.chapter),seed)];
   return [...new Set(ordered)];
 }
 return shuffled(pool,seed);
}
function nameFor(key){
 const [mode,ref]=key.split(':');
 if(mode==='live')return 'KI-Livechat · '+(byScene[ref]?.title||(ref==='profe'?'Lektion vertiefen':'Freies Gespräch'));
 if(mode==='lesson')return byLesson[ref]?.title;
 if(mode==='scene')return byScene[ref]?.title;
 if(mode==='echo')return 'Mitsprechen · '+byScene[ref]?.title;
 if(mode==='grammar'&&byLesson[ref])return byLesson[ref].rule.name;
 return {cards:ref==='today'?'Fällige Karten':'Vokabeltraining',listen:'Hörtraining',speak:'Sprechtraining',grammar:'Grammatikmix',read:'Lesetraining',numbers:'Zahlentraining',redo:'Noch einmal üben'}[mode]||'Übung';
}
const simple=(k,id)=>({k,id});
function numberPool(s,low,high,seed,style,limit,date=day()){
 const range=numbers.filter(n=>n.num>=low&&n.num<=high);
 if(style==='count')return range;
 const term=n=>s.terms[n.id];
 // Prioritise due items in the chosen range, then new ones. Ties stay shuffled.
 const priority=n=>!term(n)?2:term(n).due>date?3:term(n).miss&&term(n).stage<3?0:1;
 return shuffled(range,seed).sort((a,b)=>priority(a)-priority(b)||
   (term(a)?.due||'').localeCompare(term(b)?.due||'')).slice(0,limit);
}
function build(s,mode,ref='smart',options={}){
 const seed=options.seed??Math.floor(Math.random()*2147483647), tasks=[], limit=options.limit||s.prefs.size;
 const key=mode+':'+ref,round=(s.done[key]?.count||0);
 if(mode==='lesson'){
   const l=byLesson[ref];if(!l)return null;
   const add=(k,i)=>tasks.push(simple(k,l.cards[i].id));
   const review=due(s).filter(c=>c.lesson!==l.id).slice(0,2);
   review.forEach(c=>tasks.push({...simple('flash',c.id),warmup:true}));
   const reserved=l.turns.map(t=>t.card);
   for(let block=0;block<2;block++){
     const remaining=[];
     for(let i=block*3;i<block*3+3;i++){
       add('learn',i);
       if(!reserved.includes(l.cards[i].id))remaining.push(i);
     }
     shuffled(remaining,seed+block).forEach((i,j)=>add((j+round)%2?'say':'hear',i));
   }
   tasks.push(simple('rule',ref),simple('gap',ref),simple('read',ref));
   l.turns.forEach((t,i)=>tasks.push({k:'turn',id:ref,i}));
 }else if(mode==='scene'){
   const version=options.version??D.sceneVersion(s,ref);
   const scene=D.sceneFor(ref,version);if(!scene)return null;
   scene.turns.forEach((t,i)=>tasks.push({k:'turn',id:ref,i,version}));
 }else if(mode==='grammar'||mode==='read'){
   const set=own(byLesson,ref)?[byLesson[ref]]:lessons.filter(l=>l.chapter===Number(ref.slice(2)));
   for(const l of set){
     if(mode==='read')tasks.push(simple('read',l.id));
     else tasks.push(...(set.length===1?[simple('rule',l.id)]:[]),simple('gap',l.id));
   }
 }else if(mode==='numbers'){
   const [low,high,style]=ref.split('-');
   const ordered=numberPool(s,+low,+high,seed,style,limit);
   ordered.forEach(n=>tasks.push(simple(style==='hear'?'number':style==='count'?'learn':'say',n.id)));
 }else if(mode==='redo'){
   for(const t of options.tasks||[])tasks.push({...t,retry:true});
 }else if(['cards','listen','speak'].includes(mode)){
   const pool=options.ids?shuffled(options.ids.map(cardFor).filter(Boolean),seed):practicePool(s,seed,ref);
   const type=mode==='listen'?'hear':mode==='speak'?'say':options.format||'flash';
   for(const c of pool.slice(0,limit))tasks.push(simple(type,c.id));
 }
 if(!tasks.length)return null;
 const selection=options.ids?{ids:options.ids.slice(),format:options.format||mode}:null;
 return {key,seed,mode,ref,tasks,selection,at:0,ms:0,total:0,good:0,spoken:0,updated:Date.now(),missed:[],feedback:null,recorded:false,helped:false};
}
function info(t){
 const l=byLesson[t.id],scene=D.sceneFor(t.id,t.version),turn=t.k==='turn'?(l||scene)?.turns[t.i]:null;
 const c=turn?cardFor(turn.card):cardFor(t.id);
 return {c,l:l||(c&&byLesson[c.lesson]),turn,scene,es:turn?.answer||c?.es,de:turn?.cue||c?.de};
}
const overlap=[['bien-1','bien-2'],['cafe-1','cafe-6'],['repite-4','repite-6'],['cuenta-3','pagar-1'],['cuenta-4','veinte-6','quince-6'],['repite-2','centro-1'],['llave-6','repite-6'],['llevo-1','llevo-2']];
function parallels(c){
 return overlap.filter(row=>row.includes(c?.id)).flat().filter(id=>id!==c.id).map(id=>byCard[id]);
}
function alternatives(t){
 const {c,turn}=info(t);
 if(turn)return turn.also;
 if(!['say','flash'].includes(t.k)||!c)return [];
 return ['bien-1','bien-2'].includes(c.id)?parallels(c).map(p=>p.es):[];
}
function labels(t,quiet,seed){
 const {c,l,turn,scene}=info(t);
 let list,correct;
 if(t.k==='gap'||t.k==='read'){
   list=t.k==='gap'?l.rule.options:l.read.options;
   correct=list[0];
 }else if(t.k==='turn'){
   correct=turn.answer;
   const invalid=[correct,...turn.also,...parallels(c).map(v=>v.es)].map(norm);
   const related=(scene||l).turns.map(u=>u.answer).concat(l?l.cards.map(v=>v.es):[]);
   const pool=[...new Set(related.concat(lessons.filter(x=>x.chapter===(scene||l).chapter).flatMap(x=>x.cards.map(c=>c.es))))].filter(v=>!invalid.includes(norm(v)));
   list=[correct,...shuffled(pool,seed+271).slice(0,2)];
 }else if(c){
   if(c.num!==undefined){
     const prop=t.k==='number'&&!quiet?'de':'es';
     const close=shuffled(numbers.filter(n=>n.num!==c.num&&Math.abs(n.num-c.num)<(c.num<11?4:7)),seed+81);
     correct=c[prop]; list=[correct,...close.slice(0,2).map(n=>n[prop])];
   }else{
     const prop=['hear','select'].includes(t.k)?'de':'es';
     correct=c[prop];
     const similar=parallels(c);
     const other=shuffled(l.cards.filter(v=>v.id!==c.id&&v[prop]!==correct&&!similar.includes(v)),seed+11);
     list=[correct,...other.slice(0,2).map(v=>v[prop])];
   }
 }
 return list?shuffled(list.map((v,i)=>({text:v,right:i===0})),(seed^0xcf904)>>>0):[];
}
function norm(s){return String(s||'').toLowerCase().replace(/ñ/g,'~').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/~/g,'ñ').replace(/[^a-zñ0-9 ]/g,' ').replace(/\s+/g,' ').trim()}
// Compare spoken words (including Whisper's written digits), not punctuation or typing.
function spokenForm(text){
 return norm(String(text).replace(/(\d+)\s*€/g,(_,n)=>n+(n==='1'?' euro':' euros')))
   .replace(/\bcroissants\b/g,'cruasanes')
   .replace(/\b\d{1,3}\b/g,n=>norm(numbers.find(x=>x.num===Number(n))?.es||n));
}
function compare(spoken,answers){
 const input=spokenForm(spoken),words=input?input.split(' '):[];
 let best=null;
 for(const a of answers){
   const want=spokenForm(a).split(' ');
   // Longest ordered match. Preserve positions so repeated words get independent feedback.
   const rows=Array.from({length:want.length+1},()=>new Uint16Array(words.length+1));
   for(let i=1;i<=want.length;i++)for(let j=1;j<=words.length;j++){
     rows[i][j]=want[i-1]===words[j-1]?rows[i-1][j-1]+1:Math.max(rows[i-1][j],rows[i][j-1]);
   }
   const hit=want.map(()=>false),heard=words.map(()=>false);
   for(let i=want.length,j=words.length;i&&j;){
     if(want[i-1]===words[j-1]){hit[--i]=true;heard[--j]=true}
     else if(rows[i-1][j]>=rows[i][j-1])i--;else j--;
   }
   const score=2*rows[want.length][words.length]/(want.length+words.length);
   const exact=Boolean(input)&&spokenForm(a)===input&&!String(spoken).includes('…');
   if(!best||score>best.score||exact)best={score,hit,want,example:a,exact,extra:words.filter((_,i)=>!heard[i])};
   if(exact)break;
 }
 return best;
}
const contrasts=[
 ['sin','con','„Sin“ heißt ohne, „con“ heißt mit.'],
 ['izquierda','derecha','„Izquierda“ heißt links, „derecha“ heißt rechts.'],
 ['aquí','llevar','„Para aquí“ ist zum Hieressen, „para llevar“ zum Mitnehmen.'],
 ['grande','pequeña','„Grande“ bedeutet groß, „pequeña“ klein.'],
 ['más','menos','„Más“ heißt mehr, „menos“ heißt weniger.'],
 ['juntos','separado','„Juntos“ heißt zusammen. „Por separado“ heißt getrennt.'],
 ['tarjeta','efectivo','„Con tarjeta“ heißt mit Karte. „En efectivo“ heißt bar.'],
 ['buenos','buenas','Zu „días“ gehört „buenos“, zu „tardes“ und „noches“ gehört „buenas“.'],
 ['tardes','noches','„Buenas tardes“ sagst du nachmittags, „buenas noches“ abends oder zur Nacht.'],
 ['soy','estoy','„Soy“ passt zur Herkunft. Für dein Befinden sagst du „estoy“.'],
 ['llamo','llamas','„Me llamo“ heißt ich heiße, „te llamas“ heißt du heißt.'],
 ['estoy','estás','„Estoy“ bezieht sich auf dich selbst. Mit „estás“ sprichst du dein Gegenüber an.'],
 ['un','una','„Un“ gehört zu männlichen Wörtern wie „café“, „una“ zu weiblichen wie „reserva“.'],
 ['el','la','Achte auf den Artikel. „El“ ist männlich, „la“ ist weiblich.'],
 ['uno','un','Beim Zählen sagst du „uno“. Vor einem männlichen Hauptwort wie „café“ brauchst du „un“.'],
 ['lo','la','Bei „me lo llevo“ ist der Gegenstand männlich, bei „me la llevo“ weiblich.']
];
function speechHint(spoken,result){
 if(!result||result.exact||!spoken||String(spoken).includes('…'))return '';
 const words=spokenForm(spoken).split(' '), expected=result.want;
 const number=text=>numbers.find(n=>norm(n.es)===text);
 const said=number(words.join(' ')),target=number(expected.join(' '));
 if(said&&target&&said!==target)return '„'+said.es+'“ ist '+said.num+'. Für '+target.num+' sagst du „'+target.es+'“.';
 for(const [a,b,tip] of contrasts){
   if(a==='lo'&&(!expected.includes('llevo')||!words.includes('llevo')))continue;
   const x=norm(a),y=norm(b);
   if(expected.includes(x)&&!expected.includes(y)&&words.includes(y)&&!words.includes(x)||
      expected.includes(y)&&!expected.includes(x)&&words.includes(x)&&!words.includes(y))return tip;
 }
 if(expected.includes('no')!==words.includes('no')&&result.score>=.6)return 'Ein „no“ vor dem Verb verneint die Aussage. Hör noch einmal genau hin.';
 const original=result.example.replace(/[¿¡.,!?]/g,'').trim().split(/\s+/);
 const missing=expected.map((x,i)=>result.hit[i]?null:original[i]||x).filter(Boolean);
 const extra=result.extra;
 if(missing.length===1&&extra.length===1&&result.score>=.4){
   if(norm(missing[0])===extra[0])return 'Achte auf die Reihenfolge der Wörter im Beispiel.';
   return 'Hier passt „'+missing[0]+'“. Ich habe „'+extra[0]+'“ gehört.';
 }
 if(missing.length===1&&!extra.length)return 'Im erkannten Satz fehlt „'+missing[0]+'“. Sprich den ganzen Satz noch einmal.';
 if(extra.length===1&&!missing.length)return 'Ich habe zusätzlich „'+extra[0]+'“ gehört. Vergleiche deinen Satz mit dem Beispiel.';
 if(result.score>.3)return 'Übe die markierten Wörter noch einmal. Du kannst dir das Beispiel langsam anhören.';
 return 'Hör dir das Beispiel in Ruhe an und sprich es noch einmal nach.';
}
function schedule(s,id,grade,date=day()){
 if(!cardFor(id))return;
 let term=s.terms[id];
 if(!term){
   term=s.terms[id]={stage:0,attempts:0,good:0,miss:0,due:date,first:date,last:date,advanced:null};
   if(byCard[id])dayRecord(s,date).new++;
 }
 term.last=date;
 if(grade==='seen')return;
 term.attempts++;
 if(grade==='good'){
   term.good++;
   if(term.advanced!==date){
     term.stage=Math.min(intervals.length-1,term.stage+1);
     term.advanced=date;
     term.due=shift(date,intervals[term.stage]);
   }
 }else{
   term.miss++;
   term.stage=grade==='again'?0:Math.min(1,term.stage);
   term.due=grade==='again'?date:shift(date,1);
   term.advanced=grade==='again'?null:date;
 }
}
function record(s,r,opts={},date=day()){
 if(r.feedback||r.at>=r.tasks.length)return;
 const t=r.tasks[r.at], {c}=info(t);
 const {grade='seen',choice=null,quiet=s.prefs.quiet}=opts;
 const d=dayRecord(s,date),tested=grade!=='seen';
 d.steps++;
 if((r.recorded||opts.spoke)&&!quiet){r.spoken++;d.spoken++}
 if(tested){
   r.total++;d.answers++;
   if(grade==='good'){r.good++;d.good++}
   else{
     r.missed.push(r.at);
     // A short second chance after at least one other activity where possible.
     if(!t.retry&&r.mode!=='scene'&&t.k!=='turn'&&r.tasks.filter(x=>x.retry).length<3){
       const again={...t,retry:true};
       r.tasks.splice(Math.min(r.at+4,r.tasks.length),0,again);
     }
   }
 }
 if(c)schedule(s,c.id,grade,date);
 r.feedback={grade,choice,quiet};
 r.updated=Date.now();
}
function advance(s,r,date=day()){
 if(!r.feedback)return false;
 r.at++;r.updated=Date.now();r.feedback=null;r.recorded=false;r.helped=false;
 if(r.at<r.tasks.length)return false;
 const d=dayRecord(s,date);d.rounds++;
 const old=s.done[r.key], score=r.total?Math.round(r.good/r.total*100):null;
 s.done[r.key]={date,count:(old?.count||0)+1,score,best:score==null?null:Math.max(score,old?.best||0)};
 if(r.mode==='scene')s.done[r.key].variant=r.tasks[0].version||0;
 s.recent.unshift({key:r.key,date,ms:r.ms,good:r.good,total:r.total,spoken:r.spoken});
 s.recent=s.recent.slice(0,40);
 delete s.pending[r.key];return true;
}
function status(s,id,date=day()){
 const t=s.terms[id];
 return !t?'Neu':t.due<=date?'Fällig':t.stage>=3?'Gefestigt':t.attempts?'In Übung':'Gesehen';
}
function sceneDate(s,sc){
 const d=s.done['scene:'+sc.id];
 return d?shift(d.date,d.score<70?1:d.count===1?3:7):null;
}
function sceneDue(s,date=day()){
 return scenarios.filter(sc=>{
   const nextDate=sceneDate(s,sc);
   return nextDate&&nextDate<=date;
 }).sort((a,b)=>sceneDate(s,a).localeCompare(sceneDate(s,b)));
}
function reviewPlan(s,date=day()){
 const grouped={};
 function add(when,kind,item){
   if(!when)return;
   const d=when<=date?date:when;
   (grouped[d]??={date:d,cards:[],scenes:[]})[kind].push(item);
 }
 cards.forEach(c=>add(s.terms[c.id]?.due,'cards',c));
 scenarios.forEach(sc=>add(sceneDate(s,sc),'scenes',sc));
 return Object.values(grouped).sort((a,b)=>a.date.localeCompare(b.date));
}
function summary(s,date=day()){
 const st=stats(s,date),now=newest(s),up=now?.key||next(s);
 const active=Object.values(s.pending).sort((a,b)=>b.updated-a.updated).slice(0,10).map(r=>'- '+nameFor(r.key)+' · Schritt '+(r.at+1)+' von '+r.tasks.length);
 const hard=cards.filter(c=>s.terms[c.id]?.miss&&s.terms[c.id]?.stage<3).sort((a,b)=>s.terms[b.id].miss-s.terms[a.id].miss);
 const list=due(s,date),talks=sceneDue(s,date);
 const newWords=cards.filter(c=>s.terms[c.id]).sort((a,b)=>s.terms[b.id].last.localeCompare(s.terms[a.id].last)||s.terms[b.id].first.localeCompare(s.terms[a.id].first));
 const newestLessons=[...new Set(s.recent.filter(x=>x.key.startsWith('lesson:')).map(x=>x.key.slice(7)))].slice(0,3).map(id=>byLesson[id]);
 const later=cards.filter(c=>s.terms[c.id]?.due>date).map(c=>s.terms[c.id].due).sort();
 const nums=numbers.filter(n=>s.terms[n.id]?.miss&&s.terms[n.id]?.stage<3);
 return ['# Dilo – Lernstand','', 'Stand vom '+date+'. Die Übersicht wird von der App aktualisiert.', '',
  '## Nächste Übung','', ...(active.length?active:[up?nameFor(up):'Freies Wiederholen']),'',
  '## Bisher geübt','', '- '+st.lessons+' von '+lessons.length+' Lektionen und '+st.scenes+' von '+scenarios.length+' Gesprächen abgeschlossen.',
  '- '+st.seen+' Lernkarten gesehen, davon '+st.stable+' an mindestens drei Lerntagen erfolgreich abgerufen.',
  '- '+st.days+(st.days===1?' aktiver Tag':' aktive Tage')+' und '+st.spoken+(st.spoken===1?' Sprechaufgabe.':' Sprechaufgaben.')+' Selbsteinschätzungen zählen mit.',
  ...(newestLessons.length?['','## Letzte Lektionen','',...newestLessons.map(l=>'- '+l.title+' · '+l.rule.name+' · '+l.cards.map(c=>c.es).join(' / '))]:[]),
  ...(!newestLessons.length&&newWords.length?['','## Zuletzt geübte Lernkarten','',...newWords.slice(0,8).map(c=>'- '+c.es+' – '+c.de)]:[]),
  ...(D.skills?.report(s)||[]),
  '', '## Noch unsicher','',...hard.slice(0,12).map(c=>'- '+c.es+' – '+c.de),
  ...(nums.length?['- Zahlentrainer · '+nums.slice(0,10).map(n=>n.de+' ('+n.es+')').join(', ')]:[]),
  ...(!hard.length&&!nums.length?['Noch keine schwierigen Karten erfasst.']:[]),
  '', '## Fällige Wiederholungen am '+date,'', ...list.slice(0,15).map(c=>'- '+c.es+' – '+c.de),
  ...talks.map(sc=>'- Gespräch „'+sc.title+'“'),...(st.due>15?['Weitere '+(st.due-15)+' Karten sind in der App.']:[]),
  ...(!st.due&&!talks.length?['Keine Wiederholungen fällig.'+(later.length?' Die nächsten Karten sind am '+later[0]+' dran.':'')]:[]),
  '','## Letzte Runden','',...(s.recent.length?s.recent.slice(0,8).map(x=>'- '+x.date+' · '+nameFor(x.key)+(x.total?' · '+x.good+'/'+x.total+' sicher':'')+' · '+x.spoken+' gesprochen'):['Noch keine Runde abgeschlossen.']),
  '', 'Das Ziel ist mündliches Reisespanisch in kurzen Einheiten von drei bis fünf Minuten. Die App speichert weder Tonaufnahmen noch Transkripte im Lernstand.',''].join('\n');
}
// Decode the portable backup as structured data only. Reconstruct task content from known IDs.
function restore(raw){
 const s=typeof raw==='string'?JSON.parse(raw):raw;
 const ok=condition=>{if(!condition)throw new Error('Das ist keine gültige Dilo-Sicherung der Version 1.')};
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&day(dateOf(x))===x;
 const int=(v,max=1e15)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
 function each(values,fn){ok(obj(values));for(const [k,v] of Object.entries(values)){ok(obj(v));fn(k,v)}}
 const counts=(o,keys)=>keys.every(k=>int(o[k]));
 const validKey=k=>{
   if(typeof k!=='string'||!/^[a-z]+:[a-z0-9-]{1,60}$/.test(k))return false;
   const [m,ref]=k.split(':');
   if(m==='live')return own(byScene,ref)||ref==='profe'||ref==='libre';
   if(['lesson','scene','echo'].includes(m))return own(m==='lesson'?byLesson:byScene,ref);
   if(m==='read'||m==='grammar')return own(byLesson,ref)||chapterKey(ref);
   return modes.includes(m);
 };
 ok(obj(s)&&s.app==='Dilo'&&s.version===1&&int(s.updated));
 ok(s.speaking===undefined||D.skills.valid(s.speaking));
 const p=s.prefs;
 ok(obj(p)&&[3,5,10,15].includes(p.goal)&&[3,5,10].includes(p.size)&&[.75,.85,1,1.1].includes(p.speed)&&typeof p.quiet==='boolean'&&typeof p.autoplay==='boolean');
 ok(Array.isArray(s.marks)&&s.marks.every(id=>typeof id==='string'&&own(byCard,id))&&new Set(s.marks).size===s.marks.length);
 each(s.days,(k,v)=>ok(date(k)&&counts(v,['ms','rounds','answers','good','spoken','new','steps'])&&v.good<=v.answers&&(v.live===undefined||int(v.live))));
 each(s.terms,(k,v)=>ok(cardFor(k)&&int(v.stage,6)&&counts(v,['attempts','good','miss'])&&v.attempts===v.good+v.miss&&[v.first,v.last,v.due].every(date)&&(v.advanced===null||date(v.advanced))));
 each(s.done,(k,v)=>ok(validKey(k)&&date(v.date)&&int(v.count)&&[v.score,v.best].every(x=>x===null||int(x,100))&&(v.variant===undefined||int(v.variant,1))));
 ok(Array.isArray(s.recent)&&s.recent.length<=40&&s.recent.every(v=>obj(v)&&validKey(v.key)&&date(v.date)&&counts(v,['ms','good','total','spoken'])&&(v.live===undefined||int(v.live))
    &&(v.roundId===undefined||(v.key.startsWith('live:')&&typeof v.roundId==='string'&&/^[a-f0-9]{32}$/.test(v.roundId)))
    &&(v.focus===undefined||['booking','article','verb','quantity','takeaway','intro','place','form','digits'].includes(v.focus))
    &&(v.mini===undefined||typeof v.mini==='boolean')&&(v.repaired===undefined||typeof v.repaired==='boolean')));
 each(s.pending,(k,r)=>{
   ok(validKey(k)&&k===r.key&&r.mode!=='echo'&&r.mode!=='live'&&r.mode===k.split(':')[0]&&r.ref===k.split(':')[1]);
   ok(counts(r,['seed','ms','total','good','spoken','updated'])&&r.good<=r.total&&typeof r.recorded==='boolean'&&typeof r.helped==='boolean');
   ok(Array.isArray(r.tasks)&&r.tasks.length<=150&&int(r.at,r.tasks.length-1));
   if(r.selection!=null)ok(obj(r.selection)&&Array.isArray(r.selection.ids)&&r.selection.ids.length<=cards.length&&r.selection.ids.every(id=>typeof id==='string'&&own(byCard,id))&&['flash','select','speak','listen','cards'].includes(r.selection.format));
   ok(Array.isArray(r.missed)&&r.missed.every(i=>int(i,r.tasks.length-1)));
   const f=r.feedback;
   ok(f===null||(obj(f)&&['seen','again','hard','good'].includes(f.grade)&&(f.choice===null||int(f.choice,2))&&typeof f.quiet==='boolean'));
   for(const t of r.tasks){
     ok(obj(t)&&kinds.includes(t.k)&&typeof t.id==='string'&&[t.warmup,t.retry].every(x=>x===undefined||typeof x==='boolean'));
     if(t.k==='turn')ok((own(byLesson,t.id)||own(byScene,t.id))&&int(t.i,(byLesson[t.id]||byScene[t.id]).turns.length-1)&&(t.version===undefined||int(t.version,1)));
     else if(['rule','gap','read'].includes(t.k))ok(own(byLesson,t.id));
     else ok(cardFor(t.id));
   }
 });
 return s;
}
Object.assign(D,{intervals,path,day,dateOf,shift,dates,fresh,dayRecord,daily,seenBy,tick,stats,cardFor,next,newest,due,shuffled,nextLesson,practicePool,numberPool,nameFor,build,info,alternatives,labels,norm,compare,speechHint,schedule,record,advance,status,sceneDue,reviewPlan,summary,restore});
})(Dilo);
