(function(D){
'use strict';
const {ui,app,dialog,$,e,btn,ic,ib,device,modal,close,toast,stage}=D;
const views={home:D.home,path:D.pathPage,words:D.wordsPage,scenes:D.scenePage,progress:D.progressPage,grammar:D.grammarPage};
let lastTick=performance.now(),lastAction=lastTick,activeAt=lastTick,autoTimer=null,lastDate=D.day(),lastWrite=lastTick;
function touch(){
 const t=performance.now();if(t-lastAction>60000)lastTick=t;
 lastAction=t;
}
function tick(){
 const t=performance.now(),r=ui.run;
 if(r&&document.visibilityState==='visible'&&!dialog.open&&t-lastAction<60000&&t-lastTick<10000){
   D.tick(ui.s,r,t-lastTick);
   const el=$('#session-time');if(el)el.textContent=D.clock(r.ms);
 }
 lastTick=t;
}
function save(){lastWrite=performance.now();device.save()}
function paint(newPage=false){
 const scroll=window.scrollY;
 if(ui.run){D.screen()}
 else if(ui.last){D.finish(ui.last)}
 else{
   const get=views[ui.page]||D.home;
   app.innerHTML=D.shell(get());
   const selected=$('.chapter-select.active');
   if(selected&&selected.parentElement.scrollWidth>selected.parentElement.clientWidth)selected.parentElement.scrollLeft=Math.max(0,selected.offsetLeft-16);
 }
 if(newPage){window.scrollTo(0,0);($('#work-card')||$('#content'))?.focus({preventScroll:true})}
 else window.scrollTo(0,scroll);
}
function cancelAuto(){clearTimeout(autoTimer);device.silence()}
function clearStep(){
 cancelAuto();device.clear();ui.revealed=false;ui.translated=false;ui.showText=false;ui.spoke=false;ui.hideModel=false;
}
function navigate(page){
 if(!Object.hasOwn(views,page))return;
 tick();close();clearStep();
 ui.run=null;ui.last=null;ui.page=page;
 if(page==='path'){
   const key=D.newest(ui.s)?.key||D.next(ui.s),id=key?.split(':')[1];
   ui.chapter=(D.byLesson[id]||D.byScene[id])?.chapter||D.nextLesson(ui.s).chapter;
 }
 if(page==='grammar')ui.gramChapter=D.nextLesson(ui.s).chapter;
 if(page==='words'){ui.sub='all';ui.wordCh=0;ui.search=''}
 if(page==='progress')ui.showDay=null;
 paint(true);
}
function present(){
 clearStep();paint(true);
 autoTimer=setTimeout(()=>D.automatic(),160);lastTick=performance.now();touch();
}
function begin(key,options={}){
 if(device.blocked||device.conflict){close();toast(ui.banner,7000);return}
 const [mode,ref]=key.split(':');
 const guided=mode==='scene'&&['scene','preview'].includes(ui.modal)&&ui.sceneId===ref&&!ui.s.prefs.quiet;
 if(mode==='scene'&&['scene','preview'].includes(ui.modal)&&ui.sceneId===ref)options.version=ui.alt;
 if(ui.last?.key===key&&ui.last.selection)options={...ui.last.selection,...options};
 const existing=ui.s.pending[key];
 const r=existing||D.build(ui.s,mode,ref,options);
 if(!r){close();toast('Aktuell gibt es für diese Auswahl keine Karten.');return}
 close();clearStep();ui.last=null;
 ui.s.pending[key]=r;r.updated=Date.now();
 // Returning from the home screen should not switch on a microphone without notice.
 ui.run=r;ui.guided=mode==='scene';ui.autoListen=guided;
 // A previous save may have been interrupted between grading and advancing.
 if(r.feedback&&r.feedback.choice===null){goForward();return}
 save();present();
 if(existing&&r.at>0)toast('Weiter bei Schritt '+(r.at+1)+' von '+r.tasks.length,1800);
}
function pause(){
 if(!ui.run)return;
 tick();ui.run.updated=Date.now();save();navigate(ui.page);
 toast(device.conflict?ui.banner:(ui.banner||'Pausiert · Du kannst jederzeit weitermachen.'));
}
function goForward(){
 const r=ui.run;
 if(!r||!r.feedback)return;
 tick();clearStep();const done=D.advance(ui.s,r);save();
 if(done){ui.last=r;ui.run=null;paint(true)}
 else present();
}
function record(grade,choice=null){
 const r=ui.run;if(!r||r.feedback||device.recorder.busy)return;
 tick();cancelAuto();
 D.record(ui.s,r,{grade,choice,spoke:ui.spoke});
 if(choice!==null){save();D.refreshTask();revealBottom('.work-foot');return}
 goForward();
}
function revealBottom(sel){
 const element=document.querySelector(sel);
 if(!element)return;
 if(element.getBoundingClientRect().bottom>window.innerHeight-15)element.scrollIntoView({block:'end',behavior:'instant'});
}
function choose(i){
 const r=ui.run;if(!r||r.feedback)return;
 const t=stage(),o=D.labels(t,ui.s.prefs.quiet,(r.seed+r.at*9973)>>>0)[i];if(!o)return;
 record(o.right?'good':'again',i);
 const bar=$('.work-progress .track>span');
 if(bar){
   const percent=(r.at+1)/r.tasks.length*100;
   bar.style.width=percent+'%';bar.parentElement.setAttribute('aria-valuenow',Math.round(percent));
 }
}
function pref(key,val){
 tick();cancelAuto();const current=ui.modal;ui.s.prefs[key]=val;
 if(ui.run&&key==='quiet'){
   ui.autoListen=false;
   if(!ui.run.feedback){device.clear();ui.revealed=false;ui.translated=false;ui.showText=false;ui.spoke=false;ui.run.recorded=false}
 }
 save();
 paint();
 if(current==='settings')D.settings();
 else if(current==='goal')D.goalModal();
 else if(current==='scene')D.sceneModal(ui.sceneId,ui.alt);
 else if(current==='speed')close();
 else if(key==='quiet'&&!ui.run)toast(val?'Leise üben · ohne automatische Wiedergabe oder Mikrofon':'Sprech- und Hörübungen aktiviert');
}
function pickScene(){
 const s=ui.s,over=D.sceneDue(s)[0];
 const pending=Object.values(s.pending).filter(r=>r.mode==='scene').sort((a,b)=>b.updated-a.updated)[0];
 if(pending)return begin(pending.key);
 const reached=Math.max(1,...D.lessons.filter(l=>s.done['lesson:'+l.id]).map(l=>l.chapter));
 const set=D.scenarios.filter(sc=>sc.chapter<=reached&&sc.level!=='Finale');
 const option=over||set.find(x=>!s.done['scene:'+x.id])||set.sort((a,b)=>s.done['scene:'+a.id].count-s.done['scene:'+b.id].count)[0];
 D.sceneModal(option.id);
}
function deckModal(ids){
 if(!ids.length)return;
 ui.deckIds=ids;
 modal('Auswahl üben',`<p>Du übst mit ${D.decl(Math.min(ids.length,ui.s.prefs.size),'Karte','Karten')} aus deiner Auswahl. Du kannst die Größe deiner Runden in den Einstellungen ändern.</p>
 <div class="stack small">${btn('deck-start','flash',ic('Layers',18)+'Selbst abfragen','btn primary')}
 ${btn('deck-start','select',ic('Languages',18)+'Bedeutung wählen','btn secondary')}
 ${ui.s.prefs.quiet?'':btn('deck-start','speak',ic('Mic',18)+'Sprechen','btn secondary')+btn('deck-start','listen',ic('Headphones',18)+'Hören','btn secondary')}</div>`,'','deck');
}
function deckKey(ids){
 let hash=0;for(const c of ids.join(','))hash=Math.imul(hash,31)+c.charCodeAt(0)|0;
 return 'set-'+(hash>>>0).toString(36);
}
function speedModal(){
 modal('Sprechtempo',`<p>Wähle die Geschwindigkeit für die Hörbeispiele.</p>${D.tabs('set-speed',[.75,.85,1,1.1].map(n=>[n,String(n).replace('.',',')+'×']),ui.s.prefs.speed,'tabs equal')}`,'','speed');
}
function discardModal(key){
 modal('Runde verwerfen?',`<p>Die offene Runde „${e(D.nameFor(key))}“ wird beendet. Deine bisherigen Antworten und deine Lernzeit bleiben erhalten.</p><div class="wrap-line">${btn('close','','Abbrechen','btn secondary')}${btn('drop',key,'Runde verwerfen','btn danger')}</div>`,'','discard');
}
async function readFile(file){
 if(!file)return;
 try{
   if(file.size>3000000)throw new Error('size');
   const data=D.restore(await file.text());
   const report=D.stats(data);
   ui.imported=data;
   modal('Lernstand einlesen?',`<p>Die Sicherung enthält ${D.decl(report.rounds,'Runde','Runden')}, ${report.lessons} abgeschlossene Lektionen und ${report.seen} Lernkarten. Der aktuelle Stand wird ersetzt.</p>
     <div class="stack small">${btn('backup','',ic('Download',16)+'Aktuellen Stand sichern','btn secondary')}${btn('confirm-import','','Sicherung übernehmen','btn primary')}${btn('close','','Abbrechen','btn ghost')}</div>`,'','import');
 }catch{modal('Sicherung nicht lesbar','<p>Wähle eine von Dilo erstellte JSON-Sicherung. Dein aktueller Lernstand ist unverändert.</p>'+btn('settings','','Zurück','btn secondary'))}
}
function toggleMark(id){
 if(!Object.hasOwn(D.byCard,id))return;
 const s=ui.s;
 if(s.marks.includes(id))s.marks=s.marks.filter(x=>x!==id);else s.marks.push(id);
 save();
 const on=s.marks.includes(id);
 if(ui.run){D.refreshTask();return}
 paint();
 if(ui.modal==='card')D.cardModal(id);
 if(!dialog.open)toast(on?'Auf der Merkliste gespeichert':'Von der Merkliste entfernt',1600);
}
function setAnswer(text){
 if(!ui.run)return;
 ui.revealed=true;cancelAuto();D.refreshTask();revealBottom('.ratings');
 const target=D.info(stage()).es;
 if(target)device.say(target,'a',$('.reveal-answer [data-act="audio"]'),ui.s.prefs.speed,true);
}
async function click(a,v,el){
 touch();
 if(a.startsWith('cloud-')&&D.cloud)return D.cloud.handle(a,v,el);
 if(a.startsWith('drill-')){clearTimeout(autoTimer);return D.drill.handle(a,v,el)}
 if(a.startsWith('test-'))return D.mic.testMic(a,el);
 if(a.startsWith('live-')&&D.live)return D.live.handle(a,v,el);
 switch(a){
   case 'close':cancelAuto();close();break;
   case 'preview':D.startPreview();break;
   case 'model-toggle':cancelAuto();ui.hideModel=!ui.hideModel;D.refreshTask();break;
   case 'preview-nav':D.controlPreview(v);break;
   case 'nav':navigate(v);break;
   case 'goal':D.goalModal();break;
   case 'settings':D.settings();break;
   case 'display-name':D.changeName();break;
   case 'save-name':{
     const input=$('#display-name');
     if(!input)break;
     const error=device.rememberName(input.value);
     if(error){$('#name-error').textContent=error;input.focus();break}
     close();paint();toast(device.nickname()?'Anzeigename gespeichert':'Anzeigename entfernt');
     break;
   }
   case 'folder':await D.folder.connect(v==='renew');break;
   case 'folder-choice':await D.folder.useChoice(v);break;
   case 'forget-folder':await D.folder.disconnect();break;
   case 'quiet':pref('quiet',!ui.s.prefs.quiet);break;
   case 'autoplay':pref('autoplay',!ui.s.prefs.autoplay);break;
   case 'set-goal':pref('goal',+v);break;
   case 'set-size':pref('size',+v);break;
   case 'set-speed':pref('speed',+v);break;
   case 'speed':speedModal();break;
   case 'chapter':ui.chapter=+v;paint();if(window.scrollY>135)window.scrollTo(0,0);break;
   case 'gram-chapter':ui.gramChapter=+v;paint();break;
   case 'words-filter':ui.sub=v;paint();break;
   case 'clear-words':ui.search='';ui.sub='all';ui.wordCh=0;paint();break;
   case 'mark':toggleMark(v);break;
   case 'card':D.cardModal(v);break;
   case 'numbers':D.numberModal();break;
   case 'plan':D.reviewModal();break;
   case 'plan-cards':{
     const set=D.reviewPlan(ui.s).find(group=>group.date===v);
     if(set?.cards.length)deckModal(set.cards.map(c=>c.id));
     else D.reviewModal();
     break;
   }
   case 'number-range':ui.numRange=v;D.numberModal();break;
   case 'rule':D.ruleModal(v);break;
   case 'scene-mode':ui.sceneMode=v;paint();break;
   case 'scene':D.sceneModal(v);break;
   case 'scene-change':D.sceneModal(v,ui.alt?0:1);break;
   case 'short':pickScene();break;
   case 'random':{
     const options=Array.from(document.querySelectorAll('.scene-card'));
     const option=options[Math.floor(Math.random()*options.length)];
     if(option)D.sceneModal(option.dataset.v);break;
   }
   case 'deck':deckModal(D.wordPool().map(c=>c.id));break;
   case 'deck-start':{
     const mode=['speak','listen'].includes(v)?v:'cards';
     begin(mode+':'+deckKey(ui.deckIds)+'-'+v,{ids:ui.deckIds,format:v});break;
   }
   case 'one':begin('speak:'+v,{ids:[v]});break;
   case 'start':begin(v);break;
   case 'pause':pause();break;
   case 'discard':discardModal(v);break;
   case 'drop':delete ui.s.pending[v];save();close();paint();break;
   case 'redo':{
     if(!ui.last)break;
     const r=ui.last,items=r.missed.map(i=>r.tasks[i]);
     const unique=items.filter((t,i,arr)=>arr.findIndex(u=>u.k===t.k&&u.id===t.id&&u.i===t.i)===i);
     begin('redo:'+r.seed,{tasks:unique});break;
   }
   case 'answer':choose(+v);break;
   case 'continue':{
     if(!ui.run)break;
     if(ui.run.feedback)goForward();else if(['learn','rule'].includes(stage().k))record('seen');
     break;
   }
   case 'reveal':setAnswer();break;
   case 'grade':record(v);break;
   case 'grade-auto':if(device.recorder.text)record(D.autoGrade());break;
   case 'translate':ui.translated=true;D.refreshTask();break;
   case 'unhide':ui.showText=true;D.refreshTask();break;
   case 'hint':ui.run.helped=true;D.refreshTask();break;
   case 'audio':clearTimeout(autoTimer);device.say(v.slice(2),v[0],el);break;
   case 'slow':clearTimeout(autoTimer);device.say(v,el.dataset.role||'a',el,.72);break;
   case 'mic':cancelAuto();await device.startMic();break;
   case 'mic-stop':await device.stopMic();break;
   case 'mic-cancel':device.clear();D.refreshTask();break;
   case 'replay':clearTimeout(autoTimer);device.replay(el);break;
   case 'inspect-date':if(ui.page==='home'){ui.range=7;ui.metric='ms'}ui.showDay=v;ui.page='progress';paint();revealBottom('.day-detail');break;
   case 'close-day':ui.showDay=null;paint();break;
   case 'metric':ui.metric=v;paint();break;
   case 'backup':device.exportState();break;
   case 'report':device.exportState(true);break;
   case 'restore':$('#import').value='';$('#import').click();break;
   case 'confirm-import':{
     if(!ui.imported)break;
     if(D.cloud&&!D.cloud.beforeImport())break;
     const previousStamp=ui.s.updated;
     ui.s=ui.imported;ui.s.updated=previousStamp;ui.imported=null;
     device.blocked=false;device.conflict=false;ui.banner='';
     save();navigate('home');toast('Lernstand übernommen.');break;
   }
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-act]');
 if(!el||el.disabled)return;
 click(el.dataset.act,el.dataset.v,el).catch(err=>{console.error(err);toast('Das hat nicht geklappt. Dein letzter Stand bleibt gespeichert.')});
});
document.addEventListener('input',ev=>{
 if(ev.target.id==='search'){ui.search=ev.target.value;$('#wordlist').innerHTML=D.wordList()}
});
document.addEventListener('change',ev=>{
 const el=ev.target;
 if(el.id==='range'){ui.range=+el.value;ui.showDay=null;paint()}
 if(el.id==='word-ch'){ui.wordCh=+el.value;paint()}
 if(el.id==='spoke')ui.spoke=el.checked;
 if(el.id==='import')readFile(el.files[0]);
});
dialog.addEventListener('cancel',ev=>{ev.preventDefault();cancelAuto();close()});
dialog.addEventListener('click',ev=>{
 if(ev.target!==dialog)return;
 const q=dialog.getBoundingClientRect();
 if(ev.clientX<q.left||ev.clientX>q.right||ev.clientY<q.top||ev.clientY>q.bottom){cancelAuto();close()}
});
document.addEventListener('keydown',ev=>{
 if(!ui.run||dialog.open||D.drill.open||ev.repeat||ev.altKey||ev.ctrlKey||ev.metaKey)return;
 touch();
 const key=ev.key;
 if(key==='Escape'){ev.preventDefault();if(device.recorder.busy){device.clear();D.refreshTask()}else pause();return}
 if(ev.target.matches('input,select,textarea'))return;
 let el;
 if(['1','2','3'].includes(key))el=document.querySelectorAll('.answer:not(:disabled), .ratings button')[+key-1];
 else if(key==='Enter'&&!ev.target.closest('button'))el=$('#work-card .next, #work-card [data-act="grade-auto"], #work-card [data-act="reveal"]');
 else if(key===' '&&!ev.target.closest('button'))el=$('#work-card [data-act="mic-stop"],#work-card [data-act="audio"]');
 if(el){ev.preventDefault();el.click()}
});
function flush(){
 D.stopPreview?.(true);
 tick();if(ui.run){device.clear();save();if($('#work-card'))D.refreshTask()}
 else device.silence();
}
window.addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)flush();
 else{lastTick=performance.now();touch();if(lastDate!==D.day()&&!ui.run&&!ui.last){lastDate=D.day();paint()}}
});
setInterval(()=>{
 tick();
 if(ui.run&&performance.now()-lastWrite>=12000&&performance.now()-lastAction<66000)save();
 if(!ui.run&&!ui.last&&lastDate!==D.day()&&!dialog.open){lastDate=D.day();paint()}
},1000);
D.render=paint;D.begin=begin;
(async()=>{
 ui.s=await device.load();
 if(D.folder.active&&!device.blocked)D.folder.store(JSON.stringify(ui.s),D.summary(ui.s));
 paint(true);
 document.documentElement.dataset.ready='true';
 D.cloud?.start();D.live?.start();
})().catch(err=>{
 console.error(err);app.innerHTML='<div class="empty"><strong>Der Lernstand konnte nicht geladen werden.</strong><p>Bitte öffne Dilo erneut. Deine Dateien wurden nicht geändert.</p></div>';
});
})(Dilo);
