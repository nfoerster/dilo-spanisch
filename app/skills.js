/* Compact evidence for transfers between situations. No text from an open chat is persisted.
   The same module runs in the PWA, the standalone reader and the deterministic tests. */
(function(D){
'use strict';
const levels=['basic','normal','plus'],labels=['Einfach','A1','A2'];
const topics=Object.keys(D.missions).concat('profe');
const focuses={booking:'mesa',article:'terraza',verb:'plaza',quantity:'cuantos',takeaway:'terraza',intro:'plaza',place:'camino',digits:'cuantos',form:'plaza'};
const focusCards={booking:'reserva-2',article:'cafe-3',verb:'viaje-6',quantity:'reserva-3',takeaway:'cuenta-2',intro:'nombre-1',place:'centro-2'};
const keep=8, unique=items=>[...new Set(items)];
const pool=s=>s.speaking||[];
const counted=r=>r.free+r.guided+r.errors+(r.short||0)>0;
const sort=(a,b)=>b.at-a.at||a.id.localeCompare(b.id);
function recent(s,scene){
 return pool(s).filter(r=>r.scene===scene&&counted(r)).sort(sort);
}
// A session is written only by its originating window. Revisions also advance on undo,
// so a newer smaller count wins over the previous transcription from an offline device.
function combine(...lists){
 const rows=new Map(),count={};
 for(const r of lists.flat()){
   const old=rows.get(r.id);
   if(!old||r.rev>old.rev||r.rev===old.rev&&r.at>old.at)rows.set(r.id,r);
 }
 return [...rows.values()].sort(sort).filter(r=>(count[r.scene]=(count[r.scene]||0)+1)<=keep).map(r=>structuredClone(r));
}
const fields=['id','scene','at','rev','variant','level','free','guided','errors','short','help','used','aided','target','focus','fixed'];
function valid(rows){
 if(!Array.isArray(rows)||rows.length>keep*topics.length)return false;
 const seen=new Set(),counts={};
 const card=x=>typeof x==='string'&&Object.hasOwn(D.byCard,x);
 const ids=a=>Array.isArray(a)&&a.length<=10&&a.every(card)&&unique(a).length===a.length;
 return rows.every(r=>{
   if(!r||typeof r!=='object'||!topics.includes(r.scene)||typeof r.id!=='string'||!/^[a-f0-9]{32}$/.test(r.id)||seen.has(r.id))return false;
   seen.add(r.id);counts[r.scene]=(counts[r.scene]||0)+1;
   return counts[r.scene]<=keep&&Object.keys(r).every(k=>fields.includes(k))&&
     ['at','rev','free','guided','errors','help','variant'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<=(k==='at'?1e15:1000000))&&
     (r.short===undefined||Number.isSafeInteger(r.short)&&r.short>=0&&r.short<=1000000)&&
     r.variant<(D.missions[r.scene]?.cases.length||6)&&levels.includes(r.level)&&ids(r.used)&&ids(r.aided)&&
     card(r.target)&&(r.focus===''||typeof r.focus==='string'&&Object.hasOwn(focuses,r.focus))&&typeof r.fixed==='boolean';
 });
}
function commit(state,id,plan,progress){
 const saved=pool(state).find(x=>x.id===id);
 // A recently synchronized phone may be a few seconds ahead of the PC.
 // New practice still belongs at the front of the bounded history.
 const latest=pool(state).reduce((time,r)=>Math.max(time,r.at),0);
 const row={id,scene:plan.scene,variant:plan.variant,target:plan.target,level:plan.level,
   at:Math.max(Date.now(),Math.min(1e15,latest+1)),rev:(saved?.rev||0)+1,
   free:progress.free,guided:progress.guided,errors:progress.errors,short:progress.short||0,help:progress.help,
   used:progress.used.slice(-10),aided:progress.aided.slice(-10),focus:progress.focus,fixed:progress.fixed};
 if(!valid([row]))throw Error('Ungültiger Gesprächsstand');
 state.speaking=combine(pool(state),[row]);
}
function evidence(s,date=D.day()){
 const applied=new Map(),guided=new Map();
 for(const row of pool(s)){
   for(const id of row.used)applied.set(id,(applied.get(id)||0)+1);
   for(const id of row.aided)guided.set(id,(guided.get(id)||0)+1);
 }
 const strong=id=>{
   const term=s.terms[id];
   if(term?.miss&&term.stage<2)return false;
   return term?.stage>=2||applied.get(id)>=2||term?.stage>=1&&applied.has(id);
 };
 const weak=id=>!strong(id)&&Boolean(s.terms[id]?.miss||guided.has(id)&&!applied.has(id));
 const due=id=>s.terms[id]?.due<=date;
 const anchors=new Set(D.cards.filter(c=>strong(c.id)).flatMap(c=>keywords(c.id)));
 return {strong,weak,due,applied,anchors,known:id=>strong(id)||s.terms[id]?.stage>0||applied.has(id)};
}
function track(){
 return {free:0,guided:0,errors:0,short:0,help:0,used:[],aided:[],focus:'',fixed:false,replies:[],
   assisted:false,streak:0,pressure:0,turns:0,challenge:false};
}
function help(t){
 t.assisted=true;t.help++;t.streak=0;t.pressure=Math.min(t.pressure+1,3);
}
// Word boundaries prevent "pan" matching "pantalla". No name is extracted from the utterance.
function form(text){
 const raw=D.norm(text);
 if(raw==='por favor')return raw;
 return raw.replace(/\b\d{1,2}\b/g,n=>D.norm(D.numbers[+n]?.es||n))
   .replace(/\bcroissants\b/g,'cruasanes')
   .replace(/\bpor favor\b/g,'').replace(/\s+/g,' ').trim();
}
const phraseMap=new Map(D.cards.map(c=>[c.id,form(c.es)]));
const alternatives=new Map();
for(const source of [...D.lessons,...D.scenarios,...Object.values(D.variants)]){
 for(const t of source.turns){
   if(!t.card||!phraseMap.has(t.card))continue;
   const list=alternatives.get(t.card)||new Set();
   for(const text of t.also||[]){
     const candidate=form(text);
     if(candidate.includes(' '))list.add(candidate);
   }
   alternatives.set(t.card,list);
 }
}
const templates={'nombre-1':/\b(?:me llamo|mi nombre es) [a-zñ]+/,'reserva-2':/\ba nombre de [a-zñ]+/,
 'hotel-1':/\b(?:tengo|tenemos) una reserva (?:a nombre de|para) [a-zñ]+/,
 'reserva-1':/\b(?:tengo|tenemos) una reserva\b/,
 'hotel-3':/\bdos noches\b/,'cinco-3':/\bdos(?: entradas| billetes| plazas| personas| noches)\b|\bdos $/,
 'reserva-3':/\b(?:(?:para|somos) tres $|tres personas\b)/,'cuenta-2':/\bpara llevar(?:melo|mela)?\b/};
// Only transferable words from fixed course cards. Personal names never enter this list.
const anchorWords=new Set(('agua pan cafe leche terraza mesa personas entradas centro hotel estacion reserva tren '+
 'precio tarde manana tarjeta efectivo cuenta pagar desayuno billete maleta viaje playa fruta tienda nombre '+
 'hora noche noches bus paseo cambiar vuelo comprar comida tarta parada camiseta camisa '+
 'color azul naranja talla euros plaza parque fotos tiempo casa amigos llave llaves llevar '+
 'dos tres cuatro cinco seis uno siete ocho nueve diez').split(' '));
const keywords=id=>phraseMap.get(id).split(' ').filter(x=>anchorWords.has(x));
function matched(text,ids){
 const response=form(text),words=' '+response+' ';
 const hits=ids.filter(id=>{
   const pattern=templates[id],needle=phraseMap.get(id);
   if(!needle)return false;
   if(alternatives.get(id)?.has(response))return true;
   if((id==='reserva-1'||id==='hotel-1')&&/\bno (?:tengo|tenemos) una reserva\b/.test(words))return false;
   if(id==='nombre-1'&&/\bno me llamo\b/.test(words))return false;
   if(pattern)return pattern.test(words);
   if(!words.includes(' '+needle+' ')||words.includes(' no '+needle+' '))return false;
   if(!needle.includes(' '))return response===needle;
   return true;
 });
 // An expanded phrase is stronger evidence than any shorter expression inside it.
 return hits.filter(id=>!hits.some(other=>id!==other&&(' '+phraseMap.get(other)+' ').includes(' '+phraseMap.get(id)+' ')));
}
const lexical=new Set([...phraseMap.values()].flatMap(x=>x.split(' ')));
const filler=new Set('a al de del el la lo en un una es y o con que para muy si no gracias por favor hola vale bien me te mi tu los las se como'.split(' '));
function meaningful(text,hits,topic){
 const normalized=form(text),words=normalized.split(' ');
 if(/…|\[unk\]/i.test(text)||normalized==='por favor')return false;
 if(hits.length&&words.length>=2)return true;
 const content=unique(words.filter(w=>w&&lexical.has(w)&&!filler.has(w)));
 const relevant=content.some(w=>topic.some(id=>phraseMap.get(id).split(' ').includes(w)));
 return content.length>=2||relevant&&words.length>=2;
}
// Attempts are deliberately separate from independent turns. Repeating an example,
// correcting, skipping and asking a German question cannot promote a learner.
function observe(t,plan,row,practice){
 if(!plan)return;
 if(row.support){help(t);return}
 if(!row.attempt){
   if(row.advance){t.assisted=false;t.streak=0}
   return;
 }
 if(row.focus&&Object.hasOwn(focuses,row.focus)){
   t.errors++;t.streak=0;t.pressure=Math.min(t.pressure+1,3);t.focus=row.focus;t.fixed=false;
   t.assisted=!!row.practice;
   if(row.advance)t.turns++;
   return;
 }
 if(row.solved&&row.solved===t.focus)t.fixed=true;
 if(!row.advance)return;
 t.turns++;
 const topic=plan.pool||plan.cards,hits=matched(row.accepted,topic);
 if(!hits.includes(plan.target)&&matched(row.accepted,[plan.target]).length)hits.unshift(plan.target);
 const response=form(row.accepted),repeat=t.replies.includes(response);
 // A one-word answer can be the whole assignment in a translation exercise.
 // In ordinary conversation an isolated greeting still isn't evidence of fluency.
 const recall=plan.scene==='profe'&&hits.includes(plan.target)&&response===phraseMap.get(plan.target)
   &&!/…|\[unk\]/i.test(row.accepted);
 // Replies are transient, excluded by the allow-list in commit(). A copied
 // example must not be credited a second time as independent speech.
 t.replies=[...t.replies.slice(-11),response];
 if(t.assisted||practice||row.tip||row.solved||row.modelled){
   t.guided++;t.aided=unique([...t.aided,...hits]);t.streak=0;
 }else if(!repeat&&(recall||meaningful(row.accepted,hits,topic))){
   t.free++;t.used=unique([...t.used,...hits]);t.streak++;t.pressure=Math.max(0,t.pressure-1);
 }else{t.short++;t.streak=0}
 t.assisted=false;
}
function difficulty(plan,t){
 if(!plan.auto)return plan.level;
 let i=levels.indexOf(plan.level);
 if(t.pressure)return levels[Math.max(0,i-t.pressure)];
 if(t.streak>=3&&t.used.length&&plan.familiar&&i<2&&!t.help&&!t.errors)i++;
 return levels[i];
}
function summary(s,scene,ids,ev){
 const records=recent(s,scene).filter(r=>scene!=='profe'||!ids.length||ids.includes(r.target));
 const last=records[0],guided=scene==='profe'&&ids.length?s.done['lesson:'+D.byCard[ids[0]].lesson]:s.done['scene:'+scene];
 const independent=records.slice(0,4).filter(r=>r.free>=3&&r.used.length&&r.free>r.guided+r.errors&&r.help<=1);
 const practiced=!!(records.length||guided);
 const struggle=last?last.errors>=2||last.help>=2||last.guided+last.errors>last.free||last.focus&&!last.fixed||!last.free&&last.short>=3:
   guided&&guided.score<70;
 const strong=ids.filter(ev.strong);
 const free=records.slice(0,3).reduce((n,r)=>n+r.free,0);
 const familiar=!!(practiced&&!struggle&&(independent.length||free>=3||guided?.score>=80||strong.length>=2&&free));
 const advanced=familiar&&independent.length>=2&&strong.length>=2&&last?.free>last?.guided&&last.errors===0;
 const level=advanced?'plus':familiar?'normal':'basic';
 const reason=!practiced?'Neue Situation':struggle?'Noch einmal mit Hilfe':advanced?'Mehrmals frei geantwortet':
   familiar?'Vertraute Situation':'Kurze Antworten zum Üben';
 return {level,reason,familiar,practiced,strong,struggle:!!struggle,records};
}
function overview(s){
 const ev=evidence(s),seen=new Set(),rows=[];
 for(const last of pool(s).filter(counted).sort(sort)){
   const scene=last.scene;
   if(seen.has(scene))continue;
   seen.add(scene);
   const lesson=scene==='profe'&&D.byLesson[D.byCard[last.target].lesson];
   const ids=lesson?lesson.cards.map(c=>c.id):D.missions[scene].cards;
   const title=D.byScene[scene]?.title||(lesson?'Lektion · '+lesson.title:'Freies Gespräch');
   const {level}=summary(s,scene,ids,ev);
   rows.push({scene,title,last,level,lesson:lesson?.id});
 }
 return rows;
}
function report(s){
 const rows=overview(s);
 if(!rows.length)return [];
 const next=choose(s);
 const label=level=>labels[levels.indexOf(level)];
 return ['','## Im Gespräch','',
   'Nächste Minirunde · '+label(next.level)+' · '+next.goal,'',
   'Deine jeweils letzte Runde und die empfohlene Schwierigkeit pro Situation.','',
   ...rows.map(({title,last,level})=>'- '+title+' · '+label(level)+' · '+last.free+' selbstständig · '+
     last.guided+' mit Hilfe · '+last.errors+' korrigiert'+(last.short?' · '+last.short+' ohne Wertung':''))];
}
function suggest(s,ev){
 const live=s.recent.filter(x=>x.key.startsWith('live:')),last=live[0];
 const focus=last?.focus;
 if(focus&&Object.hasOwn(focuses,focus)&&!last.repaired&&focus!=='digits'&&
    !(last.mini&&live[1]?.focus===focus&&!live[1].repaired)){
   const here=last.key.slice(5);
   return {scene:focus==='form'&&D.byScene[here]?here:focuses[focus],focus};
 }
 const history=pool(s).filter(r=>D.byScene[r.scene]&&counted(r)).sort(sort),latest=history[0];
 // Give confident speakers a fresh setting after two successful rounds.
 // This also works for people who only use live chat and never take lessons.
 const stretch=history.length>=2&&history.slice(0,2).every(r=>
   r.free>=3&&r.used.length&&r.free>r.guided+r.errors&&r.help<=1&&(!r.focus||r.fixed));
 const room=new Set(history.map(r=>r.scene)).size;
 const revisit=room>=3&&stretch&&history.slice(0,2).every(r=>history.filter(v=>v.scene===r.scene).length===1);
 const current=D.nextLesson(s),previous=s.recent.find(x=>x.key.startsWith('lesson:'))?.key.slice(7);
 const lastScene=last?.key.slice(5),prev=live.slice(0,3).map(r=>r.key.slice(5));
 const ranks=D.scenarios.map(sc=>{
   const id=sc.id,items=D.missions[id].cards,profile=summary(s,id,items,ev);
   // Try a familiar construction in a different setting, alternating consolidation and discovery.
   const transfer=latest&&latest.scene!==id&&D.missions[id].cases.some(m=>latest.used.includes(m.card)&&ev.strong(m.card));
   const bridge=D.missions[id].cases.some(m=>!ev.strong(m.card)&&keywords(m.card).some(w=>ev.anchors.has(w)));
   const relevant=items.some(k=>D.byCard[k].lesson===previous);
   const comeback=profile.struggle&&id===lastScene&&id!==prev[1];
   const touches=items.filter(k=>ev.known(k)).length,needs=items.filter(k=>ev.weak(k)||ev.due(k)).length;
   const fresh=stretch&&!revisit&&!profile.practiced;
   const review=revisit&&profile.familiar&&!prev.includes(id);
   const transferBonus=transfer?prev.includes(id)?5:26:bridge?11:0;
   const score=(comeback?49:0)+transferBonus+(fresh?39:review?32:0)+(relevant?15:0)+Math.min(needs,3)*5+Math.min(touches,4)*2+
     (sc.chapter===current.chapter?9:0)+(profile.struggle?6:0)+(sc.variant===0?2:0)-
     (prev.includes(id)?(id===lastScene?24:12):0)-Math.min(profile.records.length,6)*3-
     (sc.chapter>current.chapter+1+Math.floor(room/2)&&!touches?15:0)-(id==='final'&&current.chapter<8&&room<14?42:0);
   return {scene:id,score,transfer};
 });
 return ranks.sort((a,b)=>b.score-a.score)[0];
}
function choose(s,requested='mini',options={}){
 if(requested==='digits')return null;
 const ev=evidence(s),mini=requested==='mini',pick=mini?suggest(s,ev):{scene:requested};
 const {scene}=pick,lesson=options.lesson||D.nextLesson(s);
 const topic=scene==='profe'?{cards:lesson.cards.map(c=>c.id),cases:lesson.cards.map(c=>({card:c.id,goal:lesson.title+' · Sag auf Spanisch „'+c.de+'“'}))}:D.missions[scene];
 if(!topic)return null;
 const focus=options.offset%topic.cases.length?'':pick.focus||'';
 const profile=summary(s,scene,topic.cards,ev);
 const last=profile.records[0],prior=profile.records[1];
 const previous=pool(s).filter(counted).sort(sort)[0];
 const candidates=topic.cases.map((m,i)=>{
   const id=m.card;
   const linked=previous&&previous.scene!==scene&&previous.used.includes(id)&&ev.strong(id);
   const bridge=!ev.strong(id)&&keywords(id).some(w=>ev.anchors.has(w));
   const weight=(id===focusCards[pick.focus]||pick.focus==='booking'&&i===0?100:0)+(linked?22:bridge?8:0)+(ev.weak(id)?13:ev.due(id)?10:ev.strong(id)?7:ev.known(id)?4:0)
     +(s.marks.includes(id)?2:0)-(last?.variant===i?55:prior?.variant===i?34:0);
   return {i,weight,linked};
 }).sort((a,b)=>b.weight-a.weight);
 const variant=options.variant??(candidates[0].i+(options.offset||0))%topic.cases.length;
 const chosen=topic.cases[variant],target=focus==='booking'?focusCards.booking:chosen.card;
 const linked=candidates.find(c=>c.i===variant).linked;
 const strong=profile.strong.filter(id=>id!==target);
 const rank=id=>ev.weak(id)?4:ev.due(id)?3:ev.strong(id)?2:ev.known(id)?1:0;
 const order=topic.cards.slice().sort((a,b)=>rank(b)-rank(a));
 const cards=unique([target,...strong.slice(0,2),...order]).slice(0,6);
 const auto=!levels.includes(options.level);
 const level=auto?(focus?'basic':profile.level):options.level;
 const bridge=keywords(target).find(w=>ev.anchors.has(w)&&!ev.strong(target));
 const anchor=bridge&&D.byCard[target].es.toLowerCase().match(/[a-záéíóúüñ]+/g).find(w=>D.norm(w)===bridge);
 const reason=focus?'Noch einmal üben':profile.struggle?profile.reason:linked?'Bekannte Wendung, neue Rolle':ev.weak(target)?'Wiederholung':
   anchor?'Mit „'+anchor+'“ weiterüben':profile.reason;
 const goal=focus==='booking'?'Sag, auf welchen Namen du reserviert hast.':chosen.goal;
 return {scene,focus,mini,auto,level,reason,familiar:profile.familiar,variant,target,cards,
   pool:topic.cards,known:cards.filter(ev.strong),anchor,goal,transfer:!!linked};
}
D.skills={levels,labels,focuses,keep,counted,valid,combine,commit,recent,evidence,track,help,matched,observe,difficulty,summary,choose,overview,report};
})(Dilo);
