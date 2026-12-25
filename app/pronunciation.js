/* A short, separate word drill. It never advances a lesson, posts a chat turn or stores recordings. */
(function(D){
'use strict';
const {btn,ic,ib,e,ui,device,sounds}=D,box=D.$('#word-drill');
const known=word=>Object.hasOwn(D.wordIndex,word);
const banks=new Map();
let session=null;
const canCheck=()=>D.mic.path()==='whisper'&&D.live?.phones;
function analyze(text,report,pcm,match=null,live=false){
 const result=sounds.inspect(text,report,{live});
 if(!result.words.length)return null;
 const missing=match?match.hit.flatMap((ok,i)=>ok?[]:[i]):[];
 const mismatch=missing.find(i=>result.words[i]);
 // A different word, missing word, or reordered answer is not a pronunciation diagnosis.
 if(match&&!match.exact){
   const only=missing.length===1&&match.extra.length===1;
   const other=only&&sounds.tokenize(match.extra[0])[0];
   if(!only||result.index!==mismatch||!other||known(other)||match.extra[0]===match.want[mismatch]){
     for(const w of result.words)w.focus=null;
     result.index=-1;
   }
 }
 const first=result.index>=0?result.index:mismatch??0;
 if(live){
   for(const w of result.words)if(!known(w.word))w.focus=null;
   if(!result.words[first]?.focus)result.index=result.words.findIndex(w=>w.focus);
 }
 return {words:result.words,pcm,checked:result.checked,live,match,first:live?Math.max(0,result.index):first,
   kind:result.index>=0?'sound':mismatch!==undefined?'word':'',urls:new Map(),done:new Set()};
}
function release(c){
 if(!c)return;
 if(session?.coach===c)close();
 for(const url of c.urls.values())URL.revokeObjectURL(url);
 c.urls.clear();c.pcm=null;c.closed=true;
}
function highlight(w){
 const f=w.focus;
 if(!f)return e(w.word);
 return e(w.word.slice(0,f.from))+'<mark>'+e(w.word.slice(f.from,f.to))+'</mark>'+e(w.word.slice(f.to));
}
function summary(c,ref='task',listening=false){
 if(!c||!c.words.length||ui.s.prefs.quiet)return '';
 const w=c.words[c.first],done=c.done.has(c.first);
 if(!c.kind||done){
   const label=c.words.length===1?'Wort üben':'Wörter einzeln üben';
   const heard=c.checked?'Laute verglichen':'Wortvergleich';
   return '<div class="drill-link">'+(done?'<span class="drill-done">'+ic('CircleCheck',16)+e(w.word)+' geübt</span>':!c.live?'<span>'+heard+'</span>':'')+
    btn('drill-open',ref,ic('AudioLines',16)+label,'chat-help drill-text')+'</div>';
 }
 const sound=c.kind==='sound',hint=sound?sounds.guide(w.word,w.focus):'';
 return '<section class="drill-brief"><div class="drill-wordline"><div><p class="drill-overline">'+(sound?'Aussprache':'Wort üben')+'</p>'+
    '<strong lang="es">'+highlight(w)+'</strong></div><div class="drill-hear">'+
    ib('drill-sample',ref,'Volume2',w.word+' anhören','iconbtn',20)+ib('drill-slow',ref,'Turtle',w.word+' langsam anhören','iconbtn',20)+'</div></div>'+
    (hint?'<p class="drill-note">'+e(hint)+'</p>':'')+
    (listening?btn('drill-open',ref,ic('Ear',17)+'Aufnahmen vergleichen','btn small soft','„'+w.word+'“ im Detail üben'):
     btn('drill-open',ref,ic('Mic',17)+'Wort nachsprechen','btn small soft','„'+w.word+'“ nachsprechen'))+'</section>';
}
async function clip(c,index,signal,careful){
 const word=c.words[index]?.word;
 if(!word||c.closed||signal?.aborted)throw Error('cancelled');
 const key=careful?'slow-'+word:word;
 if(c.urls.has(key))return c.urls.get(key);
 let blob;
 if(known(word)){
   const file=careful?'offline/despacio.bin':'offline/palabras.bin';
   if(!banks.has(file))banks.set(file,fetch(D.asset(file)).then(r=>{
     if(!r.ok||r.headers.get('Content-Type')?.includes('text/html'))throw Error('word_missing');
     return r.blob();
   }).catch(err=>{banks.delete(file);throw err}));
   const data=await banks.get(file),[offset,size]=careful?D.slowIndex[word]:D.wordIndex[word];
   if(size<200||offset+size>data.size)throw Error('word_missing');
   blob=data.slice(offset,offset+size,'audio/mpeg');
 }else{
   if(!c.live||!D.talk||!D.live.phones)throw Error('word_missing');
   const r=await D.talk.request({mode:'pronounce',word},signal);
   if(!r.audio||r.es!==word)throw Error('word_missing');
   blob=new Blob([Uint8Array.from(atob(r.audio),x=>x.charCodeAt(0))],{type:'audio/mpeg'});
 }
 if(signal?.aborted||c.closed)throw Error('cancelled');
 if(!c.urls.has(key))c.urls.set(key,URL.createObjectURL(blob));
 return c.urls.get(key);
}
function excerpt(c,index){
 const span=c.words[index].span;
 if(!c.pcm||!span&&c.words.length!==1)return null;
 const key='mine-'+index;
 if(!c.urls.has(key)){
   const a=span?c.pcm.slice(span[0]*16,span[1]*16):c.pcm.slice();
   if(a.length<1800)return null;
   for(let i=0;i<100;i++){a[i]*=i/100;a[a.length-1-i]*=i/100}
   c.urls.set(key,device.waveUrl(a));
 }
 return c.urls.get(key);
}
async function play(c,index,el,slow=false,auto=false,signal=null,onEnd=null){
 if(!c||c.closed||D.mic.active||device.recorder.busy||document.hidden)return false;
 device.silence();
 const id=device.playId;
 try{
   const entry=D.slowIndex[c.words[index]?.word];
   let careful=!!(entry&&(slow||entry[2])),url;
   try{url=await clip(c,index,signal,careful)}catch(error){
     if(!careful||signal?.aborted||c.closed)throw error;
     careful=false;url=await clip(c,index,signal,false);
   }
   if(id!==device.playId||signal?.aborted||document.hidden||c.closed)return false;
   const speed=ui.s.prefs.speed;
   // The extra clips were read slowly in the studio. Preserve that natural pace.
   const rate=careful?(slow?Math.min(1,speed*1.12):Math.min(1.36,speed*1.2)):(slow?Math.min(.73,speed):speed);
   return await device.play(url,el,rate,auto,onEnd);
 }catch(err){
   if(!signal?.aborted&&!c.closed&&!auto){
     if(session?.coach===c){session.error='Das Hörbeispiel ist gerade nicht verfügbar. Prüfe deine Verbindung.';render()}
     else D.toast('Das Hörbeispiel konnte nicht geladen werden.');
   }
   return false;
 }
}
function stop(s){
 s.seq++;s.ctrl?.abort();s.ctrl=null;cancelAnimationFrame(s.frame);
 if(s.phase==='waiting'||s.phase==='recording')D.mic.cancel();
 device.silence();s.phase='idle';
}
function close(action=''){
 const s=session;if(!s)return;
 session=null;stop(s);
 if(s.url)URL.revokeObjectURL(s.url);
 const c=s.coach;
 if(c.done.has(c.first)){
   const remaining=c.words.findIndex((w,i)=>w.focus&&!c.done.has(i));
   if(remaining>=0)c.first=remaining;
 }
 box.close();box.innerHTML='';
 if(s.from==='card')release(c);
 if(s.from==='task'&&ui.run&&device.recorder.coach===c){
   D.refreshTask();
   if(action==='sentence'){device.startMic();return}
   D.$('[data-act="drill-open"]')?.focus({preventScroll:true});
 }
 if(c.live)D.live.returnFromDrill?.(action);
}
function open(c,from='task'){
 if(!c||session||document.hidden||ui.s.prefs.quiet)return;
 device.silence();
 const i=c.first;
 session={coach:c,from,i,phase:'idle',seq:0,error:'',result:null,tries:0,url:null};
 render();box.showModal();
 box.querySelector('[data-act="drill-close"]').focus({preventScroll:true});
 if(ui.s.prefs.autoplay)example(session,true,true);
}
function refresh(){
 const n=D.$('#drill-source');
 if(!n||!session)return;
 const extra=D.slowIndex[session.coach.words[session.i].word];
 const label=canCheck()?'Lautprüfung am PC':D.mic.path()==='whisper'?'Wortvergleich mit Whisper':D.mic.path()==='browser'?'Wortvergleich im Browser':'Anhören und selbst vergleichen';
 n.textContent=label+(extra&&!extra[2]?' · Zwei Stimmen':'');
}
function feedback(s){
 const r=s.result;
 if(s.error)return '<div class="drill-status uncertain" role="alert">'+e(s.error)+'</div>';
 if(!r)return '';
 const good=r.grade==='good';
 return '<div class="drill-status '+(good?'right':'uncertain')+'" role="status">'+
    '<div>'+ic(good?'CircleCheck':'AudioLines',19)+'<b>'+e(r.title)+'</b></div>'+
    (r.detail?'<p>'+e(r.detail)+'</p>':'')+'</div>';
}
function render(){
 const s=session;if(!s)return;
 const c=s.coach,item=c.words[s.i],word=item.word;
 const focus=s.result?.focus||item.focus;
 const active=s.phase!=='idle';
 const mine=s.url||excerpt(c,s.i),pass=s.result?.grade==='good';
 const intro=!s.result&&!s.error;
 const list=c.words.length>1?'<div class="word-picker" role="group" aria-label="Wort wählen" lang="es">'+
    c.words.map((w,i)=>btn('drill-pick',i,e(w.word)+(c.done.has(i)?ic('Check',14):''),'word-choice'+(w.focus?' flagged':''),'','aria-pressed="'+(s.i===i)+'"'+(active?' disabled':''))).join('')+'</div>':'';
 let mic='';
 if(active){
   const listening=s.phase==='recording';
   const msg=({recording:'Sprich jetzt nur „'+word+'“.',waiting:'Mikrofon wird geöffnet …',processing:'Prüfe „'+word+'“ …'})[s.phase];
   mic='<div class="drill-active"><p role="status">'+e(msg)+'</p><div>'+
    (listening?'<meter min="0" max="1" value="0" aria-label="Mikrofonpegel"></meter>'+btn('drill-stop','',ic('Square',14,'filled')+'Stopp','btn primary small'):'')+
    btn('drill-cancel','','Abbrechen','btn small secondary')+'</div></div>';
 }else{
   mic=btn('drill-record','',ic('Mic',20)+(s.tries?'Noch einmal sprechen':'Wort sprechen'),'btn full '+(pass?'secondary':'primary'));
 }
 const next=c.words.findIndex((w,i)=>i!==s.i&&w.focus&&!c.done.has(i));
 const finish=active?'':pass&&next>=0?btn('drill-pick',next,'Nächstes Wort üben','btn primary full'):
    s.from==='task'&&c.words.length>1?btn('drill-sentence','',ic('AudioLines',17)+'Satz neu sprechen','btn full '+(pass?'primary':'secondary')):
    s.from==='task'&&D.stage()?.k!=='learn'&&c.words.length===1&&pass?btn('drill-accept','','Versuch übernehmen','btn primary full'):
    c.live?btn('drill-back','','Zurück zum Gespräch','btn full '+(pass?'primary':'secondary'))+
      (s.from!=='draft'&&ui.s.prefs.autoplay?btn('drill-resume','',ic('Mic',16)+'Freisprechen fortsetzen','btn ghost full'):''):
      btn('drill-close','',s.from==='task'&&D.stage()?.k!=='learn'?'Zurück zur Übung':'Zurück zur Lernkarte','btn full secondary');
 box.innerHTML='<div class="modal-head"><h2 id="drill-heading">Aussprache üben</h2>'+ib('drill-close','','X','Wortübung schließen')+'</div>'+
   '<div class="drill-body">'+list+
   '<div class="drill-target'+(pass?' passed':'')+'"><div class="drill-label">'+(s.tries?'Versuch '+s.tries:'Dein Wort')+'</div><h3 lang="es">'+highlight({word,focus})+'</h3>'+
   (!active?'<div class="drill-hear">'+btn('drill-hear','',ic('Volume2',18)+'Vorbild','btn secondary small')+
     btn('drill-slower','',ic('Turtle',18)+'Langsam','btn secondary small')+
     (mine?btn('drill-mine','',ic('Play',15,'filled')+(s.url||c.words.length===1?'Meine Aufnahme':'Mein Ausschnitt'),'btn secondary small'):'')+'</div>':'')+'</div>'+
   (intro&&!active?'<p class="drill-guide">'+e(sounds.guide(word,focus))+'</p>':'')+
   (!active?feedback(s):'')+'<div class="drill-actions">'+mic+finish+'</div>'+
   '<p class="drill-footer" id="drill-source"></p></div>';
 refresh();
}
function example(s,slow=false,auto=false,el=null){
 if(!s||s.phase!=='idle')return;
 s.ctrl?.abort();s.ctrl=new AbortController();
 return play(s.coach,s.i,el,slow,auto,s.ctrl.signal);
}
async function record(s){
 if(s.phase!=='idle'||document.hidden)return;
 stop(s);
 const seq=s.seq;
 const fail=err=>{
   if(s!==session||seq!==s.seq)return;
   stop(s);s.error=D.mic.explanation(err);render();
 };
 s.phase='waiting';s.error='';s.route=D.mic.path();s.acoustic=canCheck();
 render();
 try{
   if(!await D.mic.open(()=>finish(s),fail,{pause:1.04})||s!==session||s.seq!==seq)return;
   s.phase='recording';render();D.mic.warm(s.route);
   const step=()=>{
     if(s!==session||s.phase!=='recording')return;
     const gauge=box.querySelector('meter');
     if(gauge)gauge.value=D.mic.meter()?.level||0;
     s.frame=requestAnimationFrame(step);
   };
   step();
 }catch(err){fail(err)}
}
function decision(w,assessment){
 const item=assessment.words[0],focus=item?.focus;
 if(assessment.grade==='good')return {grade:'good',title:w.focus?'Das „'+w.focus.letters+'“ in „'+w.word+'“ klingt jetzt gut.':'„'+w.word+'“ klingt gut.'};
 if(focus)return {grade:'adjust',title:'Übe noch das „'+focus.letters+'“.',detail:sounds.guide(w.word,focus),focus};
 if(assessment.grade==='different')return {grade:'different',title:'Das klingt noch anders.',detail:'Hör dir das Wort langsam an und vergleiche es mit deiner Aufnahme.'};
 return {grade:'unknown',title:'Ich bin noch unsicher.',detail:'Sprich das ganze Wort noch einmal in normaler Lautstärke.'};
}
async function finish(s){
 if(session!==s||s.phase!=='recording')return;
 const seq=s.seq,ctrl=s.ctrl=new AbortController();
 const c=s.coach,w=c.words[s.i];
 s.phase='processing';cancelAnimationFrame(s.frame);render();
 try{
   const pcm=D.mic.take();
   if(s.url)URL.revokeObjectURL(s.url);
   s.url=device.waveUrl(pcm);s.tries++;s.result=null;
   let result;
   if(s.route==='listen'){
     result={grade:'unknown',title:'Hör dir beide Aufnahmen an.',detail:'Dein Browser unterstützt hier nur den Hörvergleich.'};
   }else if(s.acoustic){
     const row=await D.talk.sounds(pcm,ctrl.signal);
     result=decision(w,sounds.inspect(w.word,row.sounds,{unit:true}));
   }else{
     const row=await D.mic.recognize(pcm,s.route,ctrl.signal);
     const exact=D.compare(row.text,[w.word]).exact;
     result={grade:exact?'good':'adjust',title:exact?'„'+w.word+'“ erkannt.':'Erkannt wurde „'+row.text+'“.',
       detail:'Nur der Wortlaut wurde geprüft. Für die einzelnen Laute brauchst du den PC-Tutor.'};
   }
   if(s!==session||s.seq!==seq||ctrl.signal.aborted)return;
   s.result=result;
   if(result.grade==='good')c.done.add(s.i);
 }catch(err){
   if(s!==session||s.seq!==seq||ctrl.signal.aborted)return;
   s.error=D.mic.explanation(err);
 }
 s.phase='idle';render();
 if(['adjust','different'].includes(s.result?.grade)&&ui.s.prefs.autoplay)example(s,true,true);
 box.querySelector('.drill-actions')?.scrollIntoView({block:'nearest'});
}
function handle(a,v,el){
 if(a==='drill-card'){
   const word=D.byCard[v]?.es;
   if(word)open(analyze(word,null,null),'card');
   return;
 }
 if(['drill-open','drill-sample','drill-slow'].includes(a)){
   if(session||device.recorder.busy)return;
   const c=v==='task'?device.recorder.coach:D.live?.pauseForDrill(v);
   if(!c||c.closed)return;
   if(a==='drill-open')return open(c,v);
   return play(c,c.first,el,a==='drill-slow');
 }
 const s=session;if(!s)return;
 switch(a){
   case 'drill-close':case 'drill-back':return close();
   case 'drill-sentence':return close('sentence');
   case 'drill-resume':return close('resume');
   case 'drill-accept':{
     if(s.from!=='task'||s.coach.words.length!==1||s.result?.grade!=='good')return;
     const c=s.coach;
     close();
     if(ui.run&&device.recorder.coach===c&&D.stage().k!=='learn'){
       device.recorder.verified=true;
       D.$('#work-card [data-act="grade-auto"]')?.click();
     }
     return;
   }
   case 'drill-record':return record(s);
   case 'drill-stop':return finish(s);
   case 'drill-cancel':stop(s);render();return;
   case 'drill-hear':case 'drill-slower':return example(s,a==='drill-slower',false,el);
   case 'drill-mine':{
     s.ctrl?.abort();const url=s.url||excerpt(s.coach,s.i);if(url)return device.play(url,el);return;
   }
   case 'drill-pick':{
     if(!s.coach.words[+v]||s.phase!=='idle')return;
     stop(s);
     if(s.url)URL.revokeObjectURL(s.url);
     s.url=null;s.result=null;s.error='';s.i=+v;s.tries=0;
     render();if(ui.s.prefs.autoplay)example(s,true,true);
     return;
   }
 }
}
box.addEventListener('cancel',ev=>{ev.preventDefault();close()});
box.addEventListener('click',ev=>{
 if(ev.target!==box)return;
 const b=box.getBoundingClientRect();
 if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)close();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
window.addEventListener('pagehide',()=>close());
D.drill={analyze,summary,release,play,handle,close,refresh,known,get open(){return !!session}};
})(Dilo);
