/* Conversation text exists only in this modal. A round contributes time and speech,
   never a correct/incorrect score or credit for a scripted lesson. */
(function(D){
'use strict';
const {ui,btn,ic,ib,e,art,modal,toast,device,dialog}=D;
let status=null,checking=false,selected='libre',level='basic',model='pc',active=null,refreshId=0;
const choices=[['libre','Freies Gespräch'],['profe','Meine Lektion'],...D.scenarios.map(sc=>[sc.id,sc.title])];
const title=id=>choices.find(pair=>pair[0]===id)?.[1]||'Livechat';
function lesson(){
 if(ui.last?.mode==='lesson')return D.byLesson[ui.last.ref];
 const last=ui.s.recent.find(x=>x.key.startsWith('lesson:'));
 const current=D.newest(ui.s);
 return D.byLesson[(current?.key.startsWith('lesson:')?current.key:last?.key||'').split(':')[1]]||D.nextLesson(ui.s);
}
function available(){
 return navigator.onLine&&status?.online&&D.cloud.state.account&&!device.blocked&&!device.conflict;
}
function stateText(){
 if(!navigator.onLine)return 'Ohne Internet';
 if(status===null)return 'PC wird gesucht';
 return available()?(status.busy?'PC antwortet':'PC bereit'):'PC offline';
}
function badge(){
 return '<span class="pc-state'+(available()?' online':'')+'" data-pc><i></i>'+e(stateText())+'</span>';
}
function updateStatus(){
 for(const el of document.querySelectorAll('[data-pc]')){
   el.classList.toggle('online',available());el.innerHTML='<i></i>'+e(stateText());
 }
 const box=D.$('#pc-hint');
 if(box)box.hidden=available();
 const begin=D.$('[data-act="live-start"]');
 if(begin){begin.disabled=!available()||!!status.busy;begin.hidden=!available()}
 const test=D.$('[data-act="live-check"]');
 if(test){test.disabled=checking;test.textContent=checking?'Prüfe Verbindung …':'Erneut prüfen'}
}
async function check(){
 if(checking)return;
 checking=true;updateStatus();
 try{status=navigator.onLine&&D.cloud.state.account?await D.cloud.call('?what=tutor',null,{ms:6000}):{online:false}}
 catch{status={online:false}}
 finally{checking=false;updateStatus()}
}
function start(){
 if(!D.cloud.state.account)return;
 check();
 setInterval(()=>{if(!document.hidden&&!active&&(!ui.run||ui.modal==='live-choice'))check()},20000);
 window.addEventListener('offline',()=>{status={online:false};updateStatus()});
 window.addEventListener('online',()=>check());
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden&&!active)check();
   if(document.hidden&&active){
     if(['recording','askingMic','recognizing'].includes(active.phase))cancelMic();
     silence();active.began=0;
   }else if(active)active.began=performance.now();
 });
}
function card(){
 return '<div class="modes-bar">'+
   btn('live-open','',ic('AudioWaveform',21)+'<strong>KI-Livechat</strong>'+badge(),'open-chat','KI-Livechat · am PC mit Unsloth sprechen')+
   btn('cloud-open','',ic('Download',16)+'<span data-pack-link>'+D.pack.brief()+'</span>','pack-link')+'</div>';
}
function sceneButton(id){
 return btn('live-open',id,ic('AudioWaveform',17)+'Mit KI spielen '+badge(),'btn soft small live-scene-button');
}
function next(id){
 return btn('live-open',id,ic('AudioWaveform',18)+(id==='profe'?'Lektion mit KI vertiefen':'Mit der KI weitersprechen'),'btn soft full section-space');
}
function roleDesc(id){
 if(id==='libre')return 'Unterhalte dich mit Alba. Sprich über deinen Tag, deine Hobbys oder deine Reise.';
 if(id==='profe')return 'Vertiefe „'+lesson().title+'“. Lucía übt die neuen Ausdrücke mit dir.';
 return D.byScene[id].intro;
}
function pick(id){
 if(!choices.some(x=>x[0]===id))id=selected;
 selected=id;device.silence();D.stopPreview?.();
 const buttons=[['basic','Ganz einfach'],['normal','A1'],['plus','A2']];
 modal('KI-Livechat',
  '<div class="live-pick"><div class="chooser-hero">'+art(D.byScene[id]?.image||(id==='profe'?'cards':8))+
  '<div>'+badge()+'<h3>'+e(title(id))+'</h3><p>'+e(roleDesc(id))+'</p></div></div>'+
  '<div id="pc-hint" class="pc-hint" '+(available()?'hidden':'')+'><strong>Deinen PC verbinden</strong><p>Öffne im Spanisch-Ordner auf deinem PC <b>Dilo Tutor starten.cmd</b>. Lass den PC mit dem kleinen Tutor-Fenster eingeschaltet und mit dem Internet verbunden.</p>'+
  '<div class="wrap-line">'+btn('live-check','','Erneut prüfen','btn small secondary')+
  btn('live-script',D.byScene[id]?id:'plaza',ic('MessagesSquare',15)+'Ohne KI üben','btn small soft')+'</div></div>'+
  '<label class="live-label" for="scene-choice">Gespräch</label><select class="live-select" id="scene-choice">'+
  choices.map(([key,name])=>'<option value="'+key+'"'+(key===selected?' selected':'')+'>'+e(name)+'</option>').join('')+'</select>'+
  '<div class="live-label">Schwierigkeit</div><div class="tabs equal levels">'+buttons.map(([k,label])=>btn('live-level',k,label,'tab'+(level===k?' active':''),'','aria-pressed="'+(level===k)+'"')).join('')+'</div>'+
  '<div class="model-select"><label for="live-model">KI-Modell</label><select id="live-model">'+[['pc','Wie am PC'],['schnell','Schnell · Qwen3.5 9B'],['gross','Groß · Qwen4 35B']].map(([key,name])=>'<option value="'+key+'"'+(key===model?' selected':'')+'>'+name+'</option>').join('')+'</select></div>'+
  '<div class="live-privacy">'+ic('ShieldCheck',19)+'<p>Deine Aufnahme bleibt hier. Dilo sendet Gespräch und Lernwörter verschlüsselt an deinen PC. Die KI kann sich irren. Der Chat endet, wenn du ihn schließt.</p></div>'+
  btn('live-start','',ic(ui.s.prefs.quiet?'MessageCircle':'Mic',18)+'Gespräch starten','btn primary full','',available()?(status.busy?'disabled':''):'disabled hidden')+'</div>','wide','live-choice');
 if(!checking)check();
}
document.addEventListener('change',ev=>{
 if(ev.target.id==='scene-choice')pick(ev.target.value);
 if(ev.target.id==='live-model')model=ev.target.value;
});
function silence(){
 device.silence();if(window.speechSynthesis)window.speechSynthesis.cancel();
}
function onClose(){
 if(!active)return;
 const t=active;
 active=null;t.controller?.abort();t.micVersion++;D.talk.reset();silence();
 cancelAnimationFrame(refreshId);
 for(const row of t.items)if(row.url)URL.revokeObjectURL(row.url);
 if(t.answers>0)queueMicrotask(()=>{if(!active&&!ui.run&&!ui.last)D.render()});
 queueMicrotask(check);
}
function read(row,el=null,slow=false,auto=false){
 if(!row||row.mine||!active||document.hidden||auto&&(ui.s.prefs.quiet||!ui.s.prefs.autoplay))return;
 silence();
 if(row.url)return device.play(row.url,el,slow?.72:ui.s.prefs.speed,auto);
 const voice=window.speechSynthesis?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith('es')).sort((a,b)=>Number(b.lang==='es-ES')-Number(a.lang==='es-ES'))[0];
 if(!voice){if(!auto)toast('Für diesen Satz ist gerade keine spanische Stimme verfügbar.');return}
 const speech=new SpeechSynthesisUtterance(row.es);speech.voice=voice;speech.lang=voice.lang;speech.rate=slow?.68:.88*ui.s.prefs.speed;
 speechSynthesis.speak(speech);
}
function topicWords(){
 const words=selected==='profe'?lesson().cards:[
   ...ui.s.marks.map(id=>D.byCard[id]),...D.due(ui.s),...lesson().cards];
 return [...new Set(words.filter(Boolean).slice(0,6).map(c=>c.es))];
}
function launch(){
 const known=D.byScene[selected];
 active={scene:selected,level,model,role:known?.role&&selected!=='final'?known.role:selected==='libre'?'Alba':'Lucía',
   words:topicWords(),answers:0,items:[],spoken:0,ms:0,began:0,phase:'idle',draft:'',dictated:false,micVersion:0,error:'',mode:ui.s.prefs.quiet?'text':'mic'};
 modal(title(selected),'<div class="chat-info"><span id="live-model-info">'+ic('AudioWaveform',17)+'Unsloth · '+e(active.role)+'</span><span id="live-count">0 Antworten</span></div>'+
   '<div id="chat-feed" role="log" aria-live="polite"></div><div id="chat-foot"></div>','chat-box','live');
 request('');
}
function turn(row,i){
 if(row.mine)return '<div class="own-line"><div lang="es">'+(row.spoke?ic('Mic',14):'')+e(row.es)+'</div></div>';
 return '<article class="partner-line">'+
   (row.tip?'<div class="chat-tip">'+ic('Lightbulb',16)+'<p><b>'+(/[\u00c4\u00e4\u00f6\u00fc\u00df]|\b(du|auf|ist|heißt|ein|eine|dem|das|der|den|mit|man|sagt|spanisch)\b/i.test(row.tip)?'Tipp':'So kannst du es sagen')+'</b> '+e(row.tip)+'</p></div>':'')+
   '<div class="speech-bubble"><div class="speaker-name">'+e(active.role)+'</div><p lang="es">'+e(row.es)+'</p>'+
    '<div class="chat-tools">'+ib('live-read',i,'Volume2','Anhören','iconbtn',19)+ib('live-slow',i,'Turtle','Langsam anhören','iconbtn',20)+
    (row.de?btn('live-reveal',i+'-de',ic('Languages',15)+'Deutsch','chat-help','','aria-expanded="'+!!row.translation+'"'):'')+
    (row.example?btn('live-reveal',i+'-example',ic('Lightbulb',15)+'Beispiel','chat-help','','aria-expanded="'+!!row.hint+'"'):'')+'</div>'+
    (row.translation?'<p class="chat-de">'+e(row.de)+'</p>':'')+
    (row.hint?'<div class="chat-hint"><b>Deine mögliche Antwort</b><span lang="es">'+e(row.example)+'</span></div>':'')+
   '</div></article>';
}
function drawFeed(down=true){
 if(!active)return;
 const feed=D.$('#chat-feed'),t=active;
 if(!feed)return;
 const current=feed.scrollTop;
 feed.innerHTML='<div class="chat-scenario">'+e(roleDesc(t.scene))+'</div>'+t.items.map(turn).join('')+
   (t.pending?turn({mine:true,es:t.pending,spoke:t.dictated}):'')+
   (t.phase==='busy'?'<div class="thinking" role="status"><i></i><i></i><i></i><span id="live-wait">Verbinde mit deinem PC …</span></div>':'');
 feed.scrollTop=down?feed.scrollHeight:current;
 D.$('#live-count').textContent=t.answers+(t.answers===1?' Antwort':' Antworten');
}
function drawFoot(){
 const t=active,foot=D.$('#chat-foot');if(!foot||!t)return;
 const txt=t.mode==='text'||t.draft||ui.s.prefs.quiet;
 const input='<div class="composer"><textarea id="live-input" rows="2" lang="es" maxlength="275" autocomplete="off" spellcheck="false" aria-label="Deine Antwort" placeholder="Tu respuesta …">'+e(t.draft)+'</textarea>'+
   btn('live-send','',ic('Send',19),'btn primary send-btn','Antwort senden',t.draft.trim()?'':'disabled')+'</div>';
 let content='';
 if(t.phase==='busy')content=btn('live-cancel','','Abbrechen','btn secondary small');
 else if(t.phase==='recording')content='<div class="mic-in-progress"><span class="mic-time">0:00</span><meter min="0" max="1" value="0" aria-label="Lautstärke"></meter>'+
   btn('live-stop','',ic('Square',15,'filled')+'Stopp','btn primary small')+ib('live-cancelmic','','X','Verwerfen')+'</div>';
 else if(t.phase!=='idle')content='<div class="listening-state">'+ic('AudioLines',19)+'<span>'+(t.phase==='recognizing'?'Wörter werden erkannt …':t.phase==='askingMic'?'Mikrofon wird geöffnet …':'Spanische Worterkennung wird geladen …')+'</span>'+ib('live-cancelmic','','X','Abbrechen')+'</div>';
 else if(!t.items.length)content=btn('live-retry','',ic('RotateCw',15)+'Noch einmal versuchen','btn secondary small');
 else{
   if(txt)content=(t.dictated?'<p class="voice-check">Richtig verstanden? Du kannst den Text vor dem Senden ändern.</p>':'')+input;
   else content='<div class="speech-primary">'+btn('live-mic','',ic('Mic',21)+'Spanisch sprechen','btn primary')+
     btn('live-keyboard','',ic('Keyboard',18)+'Tippen','btn secondary')+'</div>';
   const extras=txt&&!ui.s.prefs.quiet?btn('live-mic','',ic('Mic',16)+(t.dictated?'Neu aufnehmen':'Sprechen'),'chat-help'):'';
   content+='<div class="chat-bottom">'+(extras||'<span class="chat-counter">'+(t.spoken?t.spoken+' gesprochen':'')+'</span>')+
    btn('live-done','',ic('CircleCheck',16)+'Beenden','chat-help')+'</div>';
 }
 foot.innerHTML=(t.error?'<p class="chat-error" role="alert">'+e(t.error)+'</p>':'')+content;
}
function award(t,spoken){
 const state=ui.s,day=D.day(),d=D.dayRecord(state,day);
 d.steps++;d.live=(d.live||0)+1;t.answers++;
 const elapsed=Math.max(0,Math.min(60000,t.elapsed||0));
 d.ms+=elapsed;t.ms+=elapsed;
 if(spoken){t.spoken++;d.spoken++}
 const key='live:'+t.scene;
 if(t.answers===1||t.day!==day){
   d.rounds++;
   const previous=state.done[key];state.done[key]={count:(previous?.count||0)+1,date:day,score:null,best:null};
   state.recent.unshift({key,date:day,ms:0,total:0,good:0,spoken:0});state.recent=state.recent.slice(0,40);
   t.day=day;
 }
 const current=state.recent.find(r=>r.key===key&&r.date===day);
 if(current){current.ms+=elapsed;current.live=(current.live||0)+1;if(spoken)current.spoken++}
 device.save();
}
function errorText(err){
 const map={offline:'Der PC ist gerade nicht erreichbar. Starte den Dilo-Tutor und prüfe das Internet.',
    busy_or_offline:'Der PC ist gerade belegt oder offline. Probiere es gleich noch einmal.',
    expired:'Die Sitzung ist abgelaufen. Prüfe, ob dein PC noch läuft.',
    failed:'Unsloth konnte keine Antwort erzeugen. Versuche es mit einem kürzeren Satz.',
    timeout:'Der PC braucht länger als erwartet. Du kannst es erneut versuchen.',
    sign_in:'Bitte melde dich erneut in Dilo an.'};
 return map[err.message]||'Die Verbindung zum PC wurde unterbrochen. Versuche es noch einmal.';
}
async function request(sentence){
 const t=active;if(!t||t.phase!=='idle')return;
 silence();t.error='';t.phase='busy';t.pending=sentence;
 t.elapsed=t.began?Math.round(performance.now()-t.began):0;
 const ctrl=t.controller=new AbortController();
 const messages=sentence?[...t.items.map(r=>r.es),sentence].slice(-14):[];
 drawFoot();drawFeed();
 const notify=phase=>{
   if(active===t&&D.$('#live-wait'))D.$('#live-wait').textContent=phase==='thinking'?(t.model!=='pc'&&!t.items.length?'Unsloth bereitet das Gespräch vor …':'Unsloth antwortet …'):phase==='waiting'?'Dein PC übernimmt …':'Verbinde erneut …';
 };
 try{
   const row=await D.talk.request({scene:t.scene,level:t.level,model:t.model,messages,words:t.words,voice:true},ctrl.signal,notify);
   if(active!==t||ctrl.signal.aborted)return;
   if(['schnell','gross'].includes(row.model))D.$('#live-model-info').innerHTML=ic('AudioWaveform',17)+'Unsloth · '+(row.model==='schnell'?'Qwen3.5 9B':'Qwen4 35B');
   if(row.audio){
     const bytes=Uint8Array.from(atob(row.audio),x=>x.charCodeAt(0));
     row.url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));delete row.audio;
   }
   if(sentence){
     t.items.push({mine:true,es:sentence,spoke:t.dictated});
     award(t,t.dictated);
   }
   t.items.push(row);t.draft='';t.dictated=false;
   read(row,null,false,true);
 }catch(err){
   if(active!==t)return;
   if(!ctrl.signal.aborted)t.error=errorText(err);
 }finally{
   if(active===t){
     t.pending='';t.controller=null;t.phase='idle';t.began=performance.now();
     drawFoot();drawFeed();
   }
 }
}
function cancelMic(){
 if(!active)return;
 active.micVersion++;D.talk.reset();cancelAnimationFrame(refreshId);
 active.phase='idle';drawFoot();
}
async function mic(){
 const t=active;if(!t||t.phase!=='idle')return;
 silence();const v=++t.micVersion;
 t.error='';
 try{
   if(!D.speech.ready){
     t.phase='loading';drawFoot();
     const ready=await D.pack.prepareSpeech();
     if(active!==t||t.micVersion!==v)return;
     if(!ready)throw Error('load');
   }
   t.phase='askingMic';drawFoot();
   if(!await D.talk.begin(stopMic)||active!==t||t.micVersion!==v)return;
   t.phase='recording';drawFoot();
   function step(){
     if(active!==t||t.phase!=='recording')return;
     const m=D.talk.meter();
     if(m){D.$('.mic-in-progress meter').value=m.level;D.$('.mic-time').textContent=D.clock(m.ms)}
     refreshId=requestAnimationFrame(step);
   }
   step();
 }catch(err){
   if(active!==t||t.micVersion!==v)return;
   t.phase='idle';t.mode='text';
   t.error=err.name==='NotAllowedError'?'Das Mikrofon ist gesperrt. Erlaube in den Website-Einstellungen den Zugriff oder tippe deine Antwort.':'Das Mikrofon oder die lokale Erkennung ist noch nicht verfügbar. Lade den Offlinekurs oder tippe deine Antwort.';
   drawFoot();
 }
}
async function stopMic(){
 const t=active;if(!t||t.phase!=='recording')return;
 const ver=t.micVersion;cancelAnimationFrame(refreshId);
 t.phase='recognizing';drawFoot();
 try{
   const result=await D.talk.end();
   if(active!==t||t.micVersion!==ver)return;
   if(!result)throw Error('quiet');
   t.dictated=true;t.draft=result.slice(0,275);t.mode='mic';
 }catch{
   if(active!==t||t.micVersion!==ver)return;
   t.error='Ich habe dich nicht sicher verstanden. Sprich etwas näher am Mikrofon oder nutze die Tastatur.';
 }finally{
   if(active===t&&t.micVersion===ver){t.phase='idle';drawFoot();D.$('#chat-feed').scrollTop=D.$('#chat-feed').scrollHeight}
 }
}
function done(){
 if(!active)return;
 const t=active;
 onClose();
 if(!t.answers){D.close();return}
 modal('Gespräch beendet','<div class="live-complete">'+ic('CircleCheck',34)+'<h3>'+e(title(t.scene))+'</h3>'+
 '<p>'+D.decl(t.answers,'Antwort','Antworten')+' · '+t.spoken+' gesprochen · '+D.clock(t.ms)+'</p>'+
 '<p class="footnote">Die Übung zählt zu deiner Lernzeit. Deine Gesprächsinhalte wurden verworfen.</p></div>'+
 '<div class="stack">'+btn('live-open',t.scene,'Weiter mit der KI','btn primary')+
 btn('nav','progress','Zum Fortschritt','btn secondary')+btn('close','','Fertig','btn ghost')+'</div>');
}
async function handle(a,v,el){
 if(a==='live-open'){pick(v);return}
 if(a==='live-level'){level=v;pick(selected);return}
 if(a==='live-check'){await check();return}
 if(a==='live-script'){D.sceneModal(v);return}
 if(a==='live-start'){if(available())launch();return}
 if(!active)return;
 const t=active;
 if(a==='live-send'&&t.draft.trim())return request(t.draft.trim().slice(0,275));
 if(a==='live-retry')return request('');
 if(a==='live-keyboard'){t.mode='text';drawFoot();D.$('#live-input')?.focus();return}
 if(a==='live-mic')return mic();
 if(a==='live-stop')return stopMic();
 if(a==='live-cancelmic')return cancelMic();
 if(a==='live-cancel'){t.controller?.abort();return}
 if(a==='live-done')return done();
 if(a==='live-read'||a==='live-slow'){if(t.phase==='idle')read(t.items[+v],el,a==='live-slow');return}
 if(a==='live-reveal'){
   const [id,which]=v.split('-'),key=which==='de'?'translation':'hint';
   const row=t.items[+id];if(!row)return;
   row[key]=!row[key];drawFeed(+id===t.items.length-1);
 }
}
document.addEventListener('input',ev=>{
 if(!active||ev.target.id!=='live-input')return;
 active.draft=ev.target.value;
 if(!active.draft.trim())active.dictated=false;
 D.$('[data-act="live-send"]').disabled=!active.draft.trim();
});
document.addEventListener('keydown',ev=>{
 if(!active||ev.target.id!=='live-input'||ev.key!=='Enter'||ev.shiftKey||ev.isComposing)return;
 ev.preventDefault();D.$('[data-act="live-send"]')?.click();
});
D.live={card,sceneButton,next,start,handle,onClose};
})(Dilo);
