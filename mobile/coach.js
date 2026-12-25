/* This state belongs to the open chat. Never write transcripts, mistakes or URLs into progress. */
(function(D){
'use strict';
const {btn,e,ic,ib,ui}=D;
const names={booking:'Reservierung auf einen Namen',article:'Artikel',verb:'Verbformen',quantity:'Mengen und Mehrzahl',
  takeaway:'Zum Mitnehmen',intro:'Dich vorstellen',place:'Nach dem Weg fragen',form:'Satzbau',digits:'Zahlen'};
const scenes={booking:'mesa',article:'terraza',verb:'plaza',quantity:'cuantos',takeaway:'terraza',intro:'plaza',place:'camino',digits:'cuantos'};
const order=['mesa','terraza','camino','checkin','plaza','tranquila','cuantos'];
const commandTips=['Was heißt das?', 'Noch mal langsam', 'Wie sage ich …?', 'Wie war ich?', 'Ohne Hilfe', 'Ein bisschen schwerer', 'Lass uns ins Café gehen'];
function plan(){
 const recent=ui.s.recent.filter(x=>x.key.startsWith('live:'));
 const last=recent[0],focus=last?.focus;
 if(focus&&Object.hasOwn(scenes,focus)&&!last.repaired)return {scene:scenes[focus],focus};
 const used=recent.find(r=>r.mini);
 return {scene:order[(order.indexOf(used?.key.slice(5))+1)%order.length],focus:''};
}
function session(selected,style,enabled){
 const mini=enabled&&selected==='mini',digits=enabled&&selected==='digits';
 const {scene,focus}=mini?plan():{scene:digits?'cuantos':['mini','digits'].includes(selected)?'libre':selected,focus:''};
 return {scene,enabled,mini,digits,focus,style,step:0,extended:false,solo:false,history:[],cue:{},practice:null,fixes:[],sounds:[],number:0,quiz:false};
}
function reviewPoint(s){
 if(s.digits)return null;
 const lines=s.fixes.slice(-3).reverse(),words=s.sounds.slice(0,2);
 return lines.find(x=>!x.solved)||words.find(x=>!x.solved)||lines[0]||words[0]||null;
}
function payload(s,action){
 const point=reviewPoint(s);
 return {style:s.style,solo:s.solo,mini:s.mini,step:s.step,practice:s.practice,translation:s.cue.de||'',example:s.cue.example||'',
   review:point?{skill:point.skill||'sound',solved:point.solved}:null,
   digits:s.digits,number:s.number,quiz:s.quiz,action:action||'',focus:s.focus,extended:s.extended};
}
function advance(t,row){
 const s=t.guide;
 if(!s.enabled)return;
 if(row.reset){
   s.history=[];s.step=0;s.practice=null;s.digits=!!row.digits;s.extended=false;s.solo=!!row.solo;s.number=0;s.quiz=false;
   if(row.scene&&(D.byScene[row.scene]||['libre','profe'].includes(row.scene)))s.scene=row.scene;
 }
 if(row.solo)s.solo=true;
 if(row.level)t.level=row.level;
 if(row.advance){
   s.history.push(row.accepted);s.step++;
 }
 if(row.advance||row.reset||row.kind==='number'){
   if(row.kind==='number')s.history=[];
   s.history.push(row.es);s.history=s.history.slice(-13);
   s.cue={es:row.es,de:row.de,example:row.example};
 }
 if(row.kind==='number'){s.digits=!!row.digits;s.number=row.number;s.quiz=!!row.quiz}
 s.practice=row.practice||null;
 if(row.focus&&row.tip&&Object.hasOwn(names,row.focus)){
   s.fixes=s.fixes.slice(-7);
   s.fixes.push({skill:row.focus,es:row.tip,why:row.why,solved:false,index:t.items.length});
 }
 if(row.solved&&s.fixes.length&&s.fixes.at(-1).skill===row.solved)s.fixes.at(-1).solved=true;
 if(row.summary)t.showReview=true;
 if(row.finish||row.stop){t.handsFree=false;t.finished=!!row.finish||row.stop==='end';t.showReview=t.finished||!!row.summary}
}
function record(s,current,row){
 if(!s.enabled)return;
 if(s.mini)current.mini=true;
 if(row.focus&&Object.hasOwn(names,row.focus)){current.focus=row.focus;current.repaired=false}
 if(row.solved&&row.solved===current.focus)current.repaired=true;
}
function intro(s,desc){
 if(!s.enabled)return '<div class="chat-scenario">'+e(desc)+'</div>';
 const title=s.digits?'Erst nachsprechen, dann selbst zählen.':s.mini?'Fünf kurze Antworten, dann dein Rückblick.':desc;
 return '<div class="chat-scenario">'+e(title)+'</div>'+
 '<details class="live-cues"><summary>'+ic('Mic',14)+(D.mic.path()==='whisper'||ui.s.prefs.quiet?'Du kannst auf Deutsch nachfragen':'Deutsche Fragen per Tastatur')+'</summary><p>'+
 commandTips.map(x=>'„'+e(x)+'“').join(' · ')+'</p></details>';
}
function marked(text,before){
 if(!before||!text)return e(text);
 // Find the narrowest changed span without treating speech punctuation as a change.
 const terms=str=>[...str.matchAll(/[\p{L}\d]+/gu)];
 const a=terms(before),b=terms(text);
 const same=(x,y)=>x[0].toLocaleLowerCase('es')===y[0].toLocaleLowerCase('es');
 let l=0,r=0;
 while(l<Math.min(a.length,b.length)&&same(a[l],b[l]))l++;
 while(r<Math.min(a.length,b.length)-l&&same(a.at(-1-r),b.at(-1-r)))r++;
 if(!b.length||l+r>=b.length)return e(text);
 const from=b[l].index,end=b.at(-1-r),to=end.index+end[0].length;
 return e(text.slice(0,from))+'<mark>'+e(text.slice(from,to))+'</mark>'+e(text.slice(to));
}
function guidance(row,i){
 if(!row.tip&&!row.lead)return '';
 if(row.partial)return '<div class="coach-lead resolved">'+ic('CircleCheck',17)+'<span>Der erste Teil passt.</span></div>';
 if(row.tip){
   const part=row.practice?.stage==='part',short=row.es===row.tip;
   return '<div class="chat-tip">'+ic('Lightbulb',17)+'<div><b>'+(row.practice?'So sagst du es':'Kleine Korrektur')+'</b>'+
     (!short?'<p lang="es">'+marked(row.tip,row.original)+'</p>':'')+
     '<small>'+e(row.why&&row.lead?.startsWith(row.why)?row.why:row.lead||row.why)+'</small>'+
     (!short?btn('live-correction',i,ic('Volume2',15)+(part?'Ganzen Satz hören':'Korrektur anhören'),'chat-help'):'')+
     '</div></div>';
 }
 if(row.lead===row.de&&row.translation)return '';
 return '<div class="coach-lead'+(row.solved?' resolved':'')+'">'+ic(row.solved?'CircleCheck':'GraduationCap',17)+
 '<span>'+e(row.lead)+'</span>'+(row.german?ib('live-guide',i,'Volume2','Erklärung anhören','iconbtn',17):'')+'</div>';
}
function speaker(t,row){
 if(row.kind==='number')return row.hideAnswer?'Aus dem Kopf':'Sprich nach';
 if(row.teacher)return 'Auf Spanisch';
 if(row.practice)return row.practice.kind==='example'?'Jetzt du · ein Beispiel':row.practice.stage==='part'?'Sag erst diesen Teil':'Jetzt den ganzen Satz';
 return row.role||t.role;
}
function shortcuts(t){
 const s=t.guide;
 if(t.word){
   const w=t.word.coach.words[t.word.index];
   return '<div class="word-interlude"><div><b>'+e(t.word.feedback||'Sprich nur dieses Wort nach')+'</b>'+
     '<strong lang="es">'+e(w.word)+'</strong></div>'+
     btn('live-next-word','',ic('SkipForward',15)+'Weiter','chat-help')+'</div>';
 }
 if(!s.enabled||!s.history.length||t.draft||t.finished||!['idle','recording','playing'].includes(t.phase))return '';
 const practice=s.practice;
 const actions=practice?[['slow','Turtle','Langsam'],['change','RotateCcw','Neu sagen'],['skip','SkipForward','Weiter']]:
   (s.digits?[['hint','Lightbulb','Hilfe'],['skip','SkipForward','Weiter']]:[['slow','Turtle','Langsamer'],['translate','Languages','Deutsch'],['hint','Lightbulb','Hilf mir']]);
 return '<div class="coach-actions">'+actions.map(([key,icon,label])=>btn('live-cue',key,ic(icon,15)+label,'chat-help')).join('')+'</div>';
}
function review(t){
 const s=t.guide;
 const lines=s.fixes.slice(-3).reverse();
 const highlight=t.items.findLast(r=>r.accepted&&r.attempt&&!r.tip);
 let html='<div class="live-review"><h3>'+ic('NotebookText',18)+'Dein Rückblick</h3>';
 const closing=t.items.at(-1)?.closing;
 if(closing)html+='<p>'+e(closing)+'</p>';
 if(s.sounds.length){
   html+=s.sounds.slice(0,2).map((w,i)=>'<div class="review-line"><div><small>'+ic(w.solved?'CircleCheck':'Ear',14)+
    'Aussprache · '+(w.solved?'Verbessert':'Weiter üben')+'</small><p lang="es">'+e(w.word)+'</p>'+
    (w.letters?'<span>Achte auf „'+e(w.letters)+'“.</span>':'')+'</div>'+ib('live-review-word',i,'Volume2',w.word+' anhören')+'</div>').join('');
 }
 if(lines.length){
   html+=lines.map(r=>'<div class="review-line"><div><small>'+ic(r.solved?'CircleCheck':'Repeat',14)+(r.solved?'Verbessert':'Weiter üben')+' · '+e(names[r.skill])+'</small>'+
     '<p lang="es">'+e(r.es)+'</p><span>'+e(r.why)+'</span></div>'+ib('live-correction',r.index,'Volume2','Satz anhören')+'</div>').join('');
 }else if(highlight&&!s.sounds.length){
   html+='<div class="review-line"><div><small>Aus deinem Gespräch</small><p lang="es">'+e(highlight.accepted)+'</p></div></div>';
 }else if(!s.sounds.length){
   html+='<p>Du kannst eine Frage wiederholen, nach einem Beispiel fragen oder mit eigenen Worten antworten.</p>';
 }
 return html+'</div>';
}
D.coaching={plan,session,payload,advance,record,intro,guidance,speaker,shortcuts,review,reviewPoint,marked,names};
})(Dilo);
