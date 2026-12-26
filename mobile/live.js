/* Conversation text exists only in this modal. A round contributes time and speech,
   never a correct/incorrect score or credit for a scripted lesson. */
(function(D){
'use strict';
const {ui,btn,ic,ib,e,art,modal,toast,device,dialog}=D;
let status=null,checking=false,selected='mini',level='auto',model='pc',active=null,refreshId=0;
let proposed=null,offset=0,reviewLesson=null;
let style='auto',feedback='repeat';
const C=D.coaching;
const cap=name=>Boolean(available()&&status?.caps?.includes(name));
const automatic=()=>!ui.s.prefs.quiet&&ui.s.prefs.autoplay&&style==='auto'&&!D.mic.blocked();
function describe(){
 const notice=D.$('#live-notice');if(!notice)return;
 const pc=D.mic.path()==='whisper';
 const input=ui.s.prefs.quiet?'Du antwortest per Tastatur. ':D.mic.blocked()?D.mic.explanation(Error(D.mic.blocked()))+' ':automatic()?'Nach jeder Antwort öffnet sich das Mikrofon. Eine Sprechpause sendet deinen Satz. ':'Starte jede Aufnahme selbst. Du kannst den Text vor dem Senden ändern. ';
 const privacy=ui.s.prefs.quiet||D.mic.blocked()?'':pc&&cap('coach')?'Whisper versteht Deutsch und Spanisch. ':pc?(cap('phones')?'Whisper erkennt die Wörter. Dein PC prüft auch einzelne Laute. ':'Whisper erkennt deine Stimme am PC. '):'Der Ton bleibt auf diesem Gerät. ';
 const online=model==='codex';
 notice.textContent=input+privacy+(online?'Codex erhält den Gesprächstext und Lernwörter über dein ChatGPT-Konto. Das nutzt dein Codex-Kontingent.':'Dilo sendet die Daten verschlüsselt an deinen PC. Unsloth antwortet lokal.');
 if(!online&&pc&&automatic()&&cap('coach')){
   notice.textContent='Das Mikro startet automatisch. Eine Sprechpause sendet den Ton verschlüsselt an deinen PC. Dort erkennt Whisper Deutsch und Spanisch.';
 }
 const controls=D.$('#feedback-pick'),detail=D.$('#live-feedback-detail');
 if(controls)controls.hidden=available()&&!cap('coach')||selected==='digits';
 if(detail){
   detail.hidden=selected==='digits'&&cap('coach');
   detail.textContent=available()&&!cap('coach')?'Für den neuen Sprachcoach den Tutor auf dem PC neu starten.':feedback==='repeat'?'Bei einem Fehler hörst du den richtigen Satz und probierst es noch einmal.':'Du hörst die Korrektur. Das Gespräch läuft direkt weiter.';
 }
 const option=D.$('#live-model option[value="codex"]');
 if(option)option.disabled=!cap('codex');
 const msg=D.$('#codex-warning');if(msg)msg.hidden=!online||cap('codex');
}
const choices=[['mini','Meine Minirunde'],['digits','Zahlen von 1 bis 10'],['libre','Freies Gespräch'],['profe','Meine Lektion'],...D.scenarios.map(sc=>[sc.id,sc.title])];
const title=id=>choices.find(pair=>pair[0]===id)?.[1]||'Livechat';
function lesson(){
 if(reviewLesson)return reviewLesson;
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
 const needsUpdate=available()&&!cap('adaptive')&&D.byScene[proposed?.scene]?.chapter>8;
 const upgrade=D.$('#live-upgrade');if(upgrade)upgrade.hidden=!available()||cap('adaptive');
 if(begin){begin.disabled=!available()||needsUpdate||!!status?.busy||model==='codex'&&!cap('codex');begin.hidden=!available()}
 D.mic.refresh();describe();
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
 setInterval(()=>{if(!document.hidden&&!active)check()},20000);
 window.addEventListener('offline',()=>{status={online:false};updateStatus()});
 window.addEventListener('online',()=>check());
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden&&!active)check();
   if(document.hidden&&active&&!active.recap){
     active.handsFree=false;
     if(['recording','askingMic','recognizing','playing'].includes(active.phase))cancelMic();
     silence();active.began=0;
   }else if(active&&!active.recap){active.began=performance.now();drawFoot()}
 });
}
function card(){
 const p=C.plan();
 return '<div class="modes-bar">'+
   btn('live-open','mini',art(D.byScene[p.scene].image)+'<span class="route-preview"><span>'+ic('AudioWaveform',19)+'<strong>KI-Livechat</strong>'+badge()+'</span>'+
     '<small>'+e(p.goal)+'</small></span>','open-chat','KI-Livechat · '+p.goal)+
   btn('cloud-open','',ic('Download',16)+'<span data-pack-link>'+D.pack.brief()+'</span>','pack-link')+'</div>';
}
function sceneButton(id){
 return btn('live-open',id,ic('AudioWaveform',17)+'Mit KI spielen '+badge(),'btn soft small live-scene-button');
}
function next(id){
 return btn('live-open',id,ic('AudioWaveform',18)+(id==='profe'?'Lektion mit KI vertiefen':'Mit der KI weitersprechen'),'btn soft full section-space');
}
function roleDesc(id){
 if(id==='mini'){const p=C.plan();return (p.focus?'Nochmal üben · '+C.names[p.focus]:title(p.scene))+' · Fünf kurze Antworten. Frag jederzeit auf Deutsch nach.'}
 if(id==='digits')return 'Erst nachsprechen, dann ohne Vorsagen in gemischter Reihenfolge.';
 if(id==='libre')return 'Unterhalte dich mit Alba. Sprich über deinen Tag, deine Hobbys oder deine Reise.';
 if(id==='profe')return 'Vertiefe „'+lesson().title+'“. Lucía übt die neuen Ausdrücke mit dir.';
 return D.byScene[id].intro;
}
function offlinePractice(p){
 const [action,value]=!p?['numbers','']:D.byScene[p.scene]?['live-script',p.scene]:['one',p.target];
 return btn(action,value,ic('MessagesSquare',15)+'Ohne KI üben','btn small soft');
}
function openScript(id){
 let version=D.sceneVersion(ui.s,id);
 if(!ui.s.pending['scene:'+id]&&proposed?.scene===id){
   const matches=v=>D.sceneFor(id,v).turns.some(t=>t.card===proposed.target);
   if(!matches(version)&&matches(1-version))version=1-version;
 }
 D.sceneModal(id,version);
}
function pick(id,keep=false){
 if(!keep){
   reviewLesson=id?.startsWith('profe:')?D.byLesson[id.slice(6)]:null;
   if(reviewLesson)id='profe';
 }
 if(!choices.some(x=>x[0]===id))id=selected;
 if(!keep){offset=0;level='auto'}
 selected=id;device.silence();D.stopPreview?.();
 const p=proposed=C.plan(id,{level,offset,lesson:lesson()});
 const buttons=[['auto','Auto'],['basic','Einfach'],['normal','A1'],['plus','A2']];
 const heading=id==='mini'?(p.focus?'Nochmal üben · '+C.names[p.focus]:title(p.scene)):title(id);
 const reason=p?(p.auto?p.reason:'Selbst gewählt')+' · '+C.label(p.level):'';
 modal('KI-Livechat',
  '<div class="live-pick"><div class="chooser-hero">'+art(D.byScene[p?.scene]?.image||(id==='profe'?'cards':8))+
  '<div>'+badge()+'<h3>'+e(heading)+'</h3><p>'+e(p?.goal||roleDesc(id))+'</p></div></div>'+
  (p?'<div class="live-plan"><span>'+e(reason)+'</span>'+btn('live-variant','',ic('Shuffle',15)+'Andere Aufgabe','chat-help')+'</div>':'')+
  '<p id="live-upgrade" class="coach-choice" hidden>Starte den aktualisierten PC-Tutor für die neuen Situationen und das persönliche Training neu.</p>'+
  '<div id="pc-hint" class="pc-hint" '+(available()?'hidden':'')+'><strong>Deinen PC verbinden</strong><p>Öffne <b>Dilo Spanisch</b> auf dem Windows-Desktop oder <b>Dilo Tutor starten.cmd</b> im Spanisch-Ordner. Lass den PC mit dem Tutor-Fenster eingeschaltet und online.</p>'+
  '<div class="wrap-line">'+btn('live-check','','Erneut prüfen','btn small secondary')+
  offlinePractice(p)+'</div></div>'+
  '<label class="live-label" for="scene-choice">Gespräch</label><select class="live-select" id="scene-choice">'+
  choices.map(([key,name])=>'<option value="'+key+'"'+(key===selected?' selected':'')+'>'+e(name)+'</option>').join('')+'</select>'+
  (p?'<div class="live-label">Schwierigkeit</div><div class="tabs equal levels" role="group" aria-label="Schwierigkeit">'+buttons.map(([k,label])=>btn('live-level',k,label,'tab'+(level===k?' active':''),k==='auto'?'Automatisch nach deinem Lernstand':'','aria-pressed="'+(level===k)+'"')).join('')+'</div>':'')+
  '<div class="model-select" id="feedback-pick"><label for="live-feedback">Korrekturen</label><select id="live-feedback"><option value="repeat"'+(feedback==='repeat'?' selected':'')+'>Erst nachsprechen</option><option value="flow"'+(feedback==='flow'?' selected':'')+'>Im Gespräch weiter</option></select></div>'+
  '<p id="live-feedback-detail" class="coach-choice"></p>'+
  '<div class="model-select"><label for="live-model">KI-Modell</label><select id="live-model">'+[['pc','Wie am PC'],['schnell','Schnell · Qwen3.5 9B'],['gross','Groß · Qwen4 35B'],['codex','Codex · ChatGPT']].map(([key,name])=>'<option value="'+key+'"'+(key===model?' selected':'')+'>'+name+'</option>').join('')+'</select></div>'+
  '<p id="codex-warning" class="chat-error" hidden>Starte den aktuellen Tutor auf dem PC mit angemeldetem Codex.</p>'+
  (!ui.s.prefs.quiet&&ui.s.prefs.autoplay&&!D.mic.blocked()?'<div class="model-select"><label for="live-style">Sprachmodus</label><select id="live-style"><option value="auto"'+(style==='auto'?' selected':'')+'>Freisprechen</option><option value="manual"'+(style==='manual'?' selected':'')+'>Vor Senden prüfen</option></select></div>':'')+
  '<div class="live-privacy">'+ic('ShieldCheck',19)+'<p id="live-notice"></p></div>'+
  btn('live-start','',ic(ui.s.prefs.quiet?'MessageCircle':'Mic',18)+'Gespräch starten','btn primary full','',available()?(status.busy?'disabled':''):'disabled hidden')+'</div>','wide','live-choice');
 updateStatus();if(!checking)check();
}
document.addEventListener('change',ev=>{
 if(ev.target.id==='scene-choice')pick(ev.target.value);
 if(ev.target.id==='live-feedback'){feedback=ev.target.value;describe()}
 if(ev.target.id==='live-model'){model=ev.target.value;updateStatus()}
 if(ev.target.id==='live-style'){style=ev.target.value;describe()}
});
function silence(){
 device.silence();if(window.speechSynthesis)window.speechSynthesis.cancel();
}
function release(row){
 D.drill.release(row.coach);
 for(const url of [row.url,row.correction,row.german,row.sample,row.outro])if(url)URL.revokeObjectURL(url);
}
function onClose(){
 if(!active)return;
 const t=active;
 active=null;t.controller?.abort();t.micVersion++;D.mic.cancel();silence();
 cancelAnimationFrame(refreshId);
 D.drill.release(t.draftCoach);
 if(t.word)release(t.word.held);
 D.drill.release(t.reviewAudio);
 for(const row of t.items)release(row);
 if(t.answers>0)queueMicrotask(()=>{if(!active&&!ui.run&&!ui.last)D.render()});
 queueMicrotask(check);
}
function read(row,el=null,slow=false,auto=false,onEnd=null,language='es'){
 if(!row||row.mine||!active||document.hidden||auto&&(ui.s.prefs.quiet||!ui.s.prefs.autoplay))return false;
 silence();
 if(row.url)return device.play(row.url,el,slow?.72:ui.s.prefs.speed,auto,onEnd);
 const voice=window.speechSynthesis?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith(language)).sort((a,b)=>Number(b.lang==='es-ES')-Number(a.lang==='es-ES'))[0];
 if(!voice){if(!auto)toast('Für diesen Satz ist gerade keine Stimme verfügbar.');return false}
 const speech=new SpeechSynthesisUtterance(row.es);speech.voice=voice;speech.lang=voice.lang;speech.rate=slow?.68:.88*ui.s.prefs.speed;
 speech.onend=()=>onEnd?.(true);speech.onerror=()=>onEnd?.(false);
 speechSynthesis.speak(speech);return true;
}
async function playTurn(t,row){
 if(active!==t||document.hidden||ui.s.prefs.quiet||!ui.s.prefs.autoplay||row.stop)return;
 // Every clip in this turn shares a cancellation token. Only the last one may arm the microphone.
 const v=++t.micVersion;
 t.phase='playing';drawFoot();
 const valid=()=>active===t&&v===t.micVersion&&t.phase==='playing'&&!document.hidden;
 const queue=[];
 const clip=(value,language='es',required=false)=>queue.push({language,play:next=>read(value,null,false,true,next,language),required});
 if(row.cueClip)clip({url:'prompts/'+row.cueClip+'.mp3'},'de');
 if(row.word){
   const w=row.word;
   queue.push({play:next=>D.drill.play(w.coach,w.index,null,true,true,null,next),required:true});
 }else{
   const coach=t.items.at(-2)?.coach;
   if(coach?.kind==='sound'&&!row.teacher&&!row.wordReviewed&&!row.practice&&!row.summary)queue.push({play:next=>D.drill.play(coach,coach.first,null,true,true,null,next)});
   if(row.lead)clip({es:row.lead,url:row.german},'de',!!row.hideAnswer);
   const point=row.summary&&!row.practice?C.reviewPoint(t.guide):null;
   if(point?.es){
     const example=t.items[point.index];
     clip({es:point.es,url:example?.correction||(example?.es===point.es?example.url:null)});
   }else if(point?.word&&D.drill.known(point.word)){
     D.drill.release(t.reviewAudio);
     const coach=t.reviewAudio=D.drill.analyze(point.word,null,null,null,true);
     queue.push({play:next=>D.drill.play(coach,0,null,true,true,null,next)});
   }
   if(!row.practice&&row.tip&&(row.correction||row.why))clip({es:row.tip,url:row.correction});
   if(!row.hideAnswer)clip(row,'es',true);
   if(row.closing)clip({es:row.closing,url:row.outro},'de');
 }
 function ended(ok){
   if(!valid())return;
   t.phase='idle';
   if(!ok||!t.handsFree||t.finished){
     t.handsFree=false;
     if(!ok)t.error='Die Wiedergabe konnte nicht starten. Tippe auf den Lautsprecher oder antworte direkt.';
     drawFoot();return;
   }
   mic();
 }
 async function next(){
   if(!valid())return;
   if(!queue.length)return ended(true);
   const item=queue.shift();
   const who=D.$('#live-speaking');if(who)who.textContent=item.language==='de'?'Dein Coach spricht …':row.practice||row.word?'Hör genau hin …':t.role+' spricht …';
   let moved=false;
   const move=ok=>{if(!moved&&valid()){moved=true;if(ok===false&&item.required)ended(false);else next()}};
   try{if(!await item.play(move))move(false)}catch{move(false)}
 }
 next();
}
function topicWords(){
 const words=selected==='profe'?lesson().cards:[
   ...ui.s.marks.map(id=>D.byCard[id]),...D.due(ui.s),...lesson().cards];
 return [...new Set(words.filter(Boolean).slice(0,6).map(c=>c.es))];
}
function defaultLanguage(t){
 return t.guide.enabled&&D.mic.path()==='whisper'?'auto':'es';
}
function role(scene){
 return D.byScene[scene]?.role&&scene!=='final'?D.byScene[scene].role:scene==='libre'?'Alba':'Lucía';
}
function heading(t){
 const s=t.guide;
 D.$('#modal-heading').textContent=s.digits?'Zahlen üben':title(t.scene);
}
function chatInfo(t){
 return '<div class="chat-info"><span id="live-model-info">'+ic('AudioWaveform',17)+(model==='codex'?'Codex':'Unsloth')+' · '+e(t.role)+'</span>'+
   '<span id="live-stage" aria-live="polite" hidden></span><span id="live-count"></span></div>';
}
function launch(){
 const guide=C.session(selected,feedback,cap('coach'),proposed,cap('adaptive'));
 if(guide.adaptive)guide.routes=C.routes(level);
 active={scene:guide.scene,guide,level:proposed?.level||'basic',choiceLevel:level,model,role:role(guide.scene),handsFree:automatic(),language:'es',
   words:proposed?.cards.map(k=>D.byCard[k].es)||topicWords(),
   answers:0,items:[],spoken:0,ms:0,began:0,phase:'idle',draft:'',dictated:false,micVersion:0,error:'',mode:ui.s.prefs.quiet||D.mic.blocked()?'text':'mic'};
 active.language=defaultLanguage(active);
 modal(title(active.scene),chatInfo(active)+
   '<div id="chat-feed" role="log" aria-live="polite"></div><div id="chat-foot"></div>','chat-box','live');
 heading(active);request('');
}
function turn(row,i){
 if(row.mine)return '<div class="own-line"><div lang="'+(row.lang==='de'?'de':'es')+'">'+(row.spoke?ic('Mic',14):'')+e(row.es)+'</div></div>'+
   (row.spoke&&i===active.rewind?.at&&!active.finished?'<div class="rewind">'+btn('live-undo',i,ic('RotateCcw',14)+'Falsch verstanden?','chat-help')+'</div>':'')+
   (row.coach?'<div class="live-drill">'+D.drill.summary(row.coach,'row-'+i,row.coach===active.word?.coach)+'</div>':'');
 const s=active.guide,hide=row.hideAnswer&&!row.hint;
 const showExample=row.example&&(!s.solo||row.hint)&&!row.practice;
 const guide=C.guidance(row,i);
 return '<article class="partner-line'+(row.practice?' practice-turn':'')+'">'+guide+
   '<div class="speech-bubble"><div class="speaker-name">'+e(C.speaker(active,row))+
   (row.challenge?'<span class="live-challenge">'+ic('Sparkles',14)+'Zusatzaufgabe</span>':'')+'</div>'+
    (hide?'<p>'+e(row.de)+'</p>':'<p lang="es">'+(row.original&&row.tip===row.es?C.marked(row.es,row.original):e(row.es))+'</p>')+
    '<div class="chat-tools">'+(hide?btn('live-reveal',i+'-example',ic('Lightbulb',15)+'Lösung zeigen','chat-help'):
    ib('live-read',i,'Volume2','Anhören','iconbtn',19)+ib('live-slow',i,'Turtle','Langsam anhören','iconbtn',20))+
    (row.de&&!hide?btn('live-reveal',i+'-de',ic('Languages',15)+'Deutsch','chat-help','','aria-expanded="'+!!row.translation+'"'):'')+
    (showExample?btn('live-reveal',i+'-example',ic('Lightbulb',15)+'Beispiel','chat-help','','aria-expanded="'+!!row.hint+'"'):'')+'</div>'+
    (row.translation?'<p class="chat-de">'+e(row.de)+'</p>':'')+
    (showExample&&row.hint?'<div class="chat-hint"><b>Deine mögliche Antwort</b><span lang="es">'+e(row.example)+'</span>'+
     btn('live-example',i,ic('Volume2',15)+'Anhören','chat-help')+'</div>':'')+
   '</div></article>';
}
function drawFeed(down=true){
 if(!active)return;
 const feed=D.$('#chat-feed'),t=active;
 if(!feed)return;
 const current=feed.scrollTop;
 const open=!!feed.querySelector('.live-cues[open]');
 feed.innerHTML=C.intro(t.guide,roleDesc(t.scene))+t.items.map(turn).join('')+(t.showReview?C.review(t):'')+
   (t.pending?turn({mine:true,es:t.pending,spoke:t.dictated}):'')+
   (t.phase==='busy'?'<div class="thinking" role="status"><i></i><i></i><i></i><span id="live-wait">Verbinde mit deinem PC …</span></div>':'');
 if(open&&feed.querySelector('.live-cues'))feed.querySelector('.live-cues').open=true;
 feed.scrollTop=down?feed.scrollHeight:current;
 const stage=D.$('#live-stage'),p=t.guide.plan;
 stage.hidden=!p;
 if(p){
   stage.textContent=C.label(t.level);
   stage.title=(p.auto?'Automatisch angepasst':'Selbst gewählt')+' · '+stage.textContent;
   stage.setAttribute('aria-label','Schwierigkeit · '+stage.title);
 }
 D.$('#live-count').textContent=t.guide.mini&&!t.guide.extended&&!t.guide.digits?t.guide.step+' / 5':t.answers+(t.answers===1?' Antwort':' Antworten');
}
function drawFoot(){
 const t=active,foot=D.$('#chat-foot');if(!foot||!t||t.recap)return;
 const feed=D.$('#chat-feed');
 const stick=feed&&feed.scrollHeight-feed.scrollTop-feed.clientHeight<50;
 const txt=t.mode==='text'||t.draft||ui.s.prefs.quiet;
 const input='<div class="composer"><textarea id="live-input" rows="2" lang="'+(t.language==='auto'?'es':t.language)+'" maxlength="275" autocomplete="off" spellcheck="false" aria-label="Deine Antwort" placeholder="Tu respuesta …">'+e(t.draft)+'</textarea>'+
   btn('live-send','',ic('Send',19),'btn primary send-btn','Antwort senden',t.draft.trim()?'':'disabled')+'</div>';
 const route=t.phase==='recording'||t.phase==='recognizing'?t.route:D.mic.path();
 const lang=route==='whisper'?' · '+(t.language==='auto'?'ES + DE':t.language==='de'?'Deutsch':'Spanisch'):'';
 const engine=route==='whisper'?'Whisper am PC':'Browser';
 let content='',extras='';
 if(t.finished&&t.phase!=='playing'){
   foot.innerHTML='<div class="again-actions">'+btn('live-again','',ic('Repeat',16)+'Ohne Hilfe wiederholen','btn primary small')+
     btn('live-extend','','Weiterreden','btn soft small')+btn('live-done','','Beenden','chat-help')+'</div>';
   if(stick)feed.scrollTop=feed.scrollHeight;return;
 }
 if(t.phase==='busy'){
   content='<div class="live-actions">'+btn('live-cancel','','Abbrechen','btn secondary small')+
     (t.handsFree?btn('live-pause','',ic('Pause',16)+'Mikro pausieren','btn soft small'):'')+'</div>';
 }else if(t.phase==='playing'){
   content='<div class="listening-state">'+ic('Volume2',21)+'<span id="live-speaking">'+e(t.role)+' spricht …</span>'+
     (t.handsFree?btn('live-skip','',ic('Mic',17)+'Jetzt sprechen','btn soft small'):btn('live-pause','',ic('Square',15)+'Anhalten','btn soft small'))+'</div>';
 }else if(t.phase==='recording'){
   content='<div class="hearing-label"><b id="mic-message">Ich höre zu …</b><span>'+engine+lang+'</span></div>'+
     '<div class="mic-in-progress"><span class="mic-time">0:00</span><meter min="0" max="1" value="0" aria-label="Lautstärke"></meter>'+
     btn('live-stop','',ic('Square',15,'filled')+'Stopp','btn primary small')+ib('live-cancelmic','','X','Verwerfen')+'</div>';
 }else if(t.phase!=='idle'){
   content='<div class="listening-state">'+ic('AudioLines',19)+'<span>'+(t.phase==='recognizing'?engine+' erkennt deine Wörter …':'Mikrofon wird geöffnet …')+'</span>'+ib('live-cancelmic','','X','Abbrechen')+'</div>';
 }else if(t.word){
   content='<div class="speech-primary">'+btn('live-auto','',ic('Mic',18)+'Wort sprechen','btn primary')+
     btn('live-repeat-word','',ic('Volume2',17)+'Vorbild','btn secondary')+'</div>';
 }else if(!t.items.length){
   content=btn('live-retry','',ic('RotateCw',15)+'Noch einmal versuchen','btn secondary small');
 }else{
   if(txt)content=(t.draftCoach?D.drill.summary(t.draftCoach,'draft'):'')+(t.dictated?'<p class="voice-check">Richtig verstanden? Du kannst den Text vor dem Senden ändern.</p>':'')+input;
   else content='<div class="speech-primary">'+btn('live-mic','',ic('Mic',21)+(t.language==='auto'?'Sprechen':(t.language==='de'?'Deutsch':'Spanisch')+' sprechen'),'btn primary')+
     btn('live-keyboard','',ic('Keyboard',18)+'Tippen','btn secondary')+'</div>';
   if(!ui.s.prefs.quiet&&!D.mic.blocked()){
     if(txt)extras+=btn('live-mic','',ic('Mic',16)+(t.dictated?'Neu aufnehmen':'Sprechen'),'chat-help');
     if(!t.draft&&ui.s.prefs.autoplay)extras+=btn('live-auto','',ic('AudioWaveform',16)+'Freisprechen','chat-help');
     if(!t.draft&&route==='whisper')extras+=btn('live-lang','',ic('Languages',16)+(t.language==='auto'?'ES + DE':t.language==='de'?'DE':'ES'),'chat-help','Eingabesprache wechseln');
   }
 }
 if(t.handsFree&&['playing','recording','askingMic','recognizing'].includes(t.phase))extras=btn('live-pause','',ic('Pause',16)+'Pause','chat-help');
 if(t.phase==='recording'&&!t.handsFree)extras='<span class="chat-counter">Pause zum Prüfen</span>';
 if(t.phase==='recording'&&route==='whisper'&&!t.guide.enabled){
   extras+=btn('live-lang','',ic('Languages',15)+(t.language==='auto'?'ES + DE':t.language==='de'?'DE':'ES'),'chat-help','Eingabesprache wechseln');
 }
 if(t.items.length)content+='<div class="chat-bottom">'+(extras||'<span class="chat-counter">'+(t.spoken?t.spoken+' gesprochen':'')+'</span>')+
   btn('live-done','',ic('CircleCheck',16)+'Beenden','chat-help')+'</div>';
 const fallback=t.error&&t.phase==='idle'&&t.canSwitch&&(!t.items.length||t.draft.trim())?
   btn('live-fast','',ic('RotateCw',15)+'Mit Qwen 9B erneut senden','chat-help'):'';
 foot.innerHTML=C.shortcuts(t)+(t.error?'<div class="chat-error" role="alert">'+e(t.error)+fallback+'</div>':'')+content;
 if(stick)feed.scrollTop=feed.scrollHeight;
}
function currentRound(t){
 return t.roundId&&ui.s.recent.find(r=>r.roundId===t.roundId&&r.key==='live:'+t.scene&&r.date===D.day());
}
function award(t,spoken,row){
 const state=ui.s,day=D.day(),d=D.dayRecord(state,day);
 d.steps++;d.live=(d.live||0)+1;t.answers++;
 const elapsed=Math.max(0,Math.min(60000,t.elapsed||0));
 d.ms+=elapsed;t.ms+=elapsed;
 if(spoken){t.spoken++;d.spoken++}
 const key='live:'+t.scene;
 if(!currentRound(t)){
   d.rounds++;
   const previous=state.done[key];state.done[key]={count:(previous?.count||0)+1,date:day,score:null,best:null};
   t.roundId=D.cloud.uid();
   state.recent.unshift({key,roundId:t.roundId,date:day,ms:0,total:0,good:0,spoken:0});state.recent=state.recent.slice(0,40);
 }
 const current=currentRound(t);
 if(current){C.record(t.guide,current,row);C.store(t);current.ms+=elapsed;current.live=(current.live||0)+1;if(spoken)current.spoken++}
 device.save();
}
function errorText(err){
 const map={coach_missing:'Der PC-Tutor hat gewechselt. Starte die Unterhaltung neu.',offline:'Der PC ist gerade nicht erreichbar. Starte den Dilo-Tutor und prüfe das Internet.',
    busy_or_offline:'Der PC ist gerade belegt oder offline. Probiere es gleich noch einmal.',
    expired:'Die Sitzung ist abgelaufen. Prüfe, ob dein PC noch läuft.',
    codex_login:'Öffne Codex am PC und melde dich mit ChatGPT an.',
    codex_missing:'Codex wurde am PC nicht gefunden. Starte den Tutor nach der Anmeldung in Codex neu.',
    codex_limit:'Dein Codex-Kontingent ist aufgebraucht. Du kannst im KI-Livechat ein lokales Modell auswählen.',
    codex_timeout:'Die Antwort von Codex dauert zu lange. Versuche es erneut oder wähle ein lokales Modell.',
    failed:'Die KI konnte gerade keine Antwort erzeugen. Versuche es erneut.',
    local_timeout:'Das lokale Modell braucht zu lange. Versuche es erneut.',
    timeout:'Der PC braucht länger als erwartet. Du kannst es erneut versuchen.',
    sign_in:'Bitte melde dich erneut in Dilo an.'};
 return map[err.message]||(err.message.startsWith('codex_')?'Codex konnte nicht antworten. Prüfe die Anmeldung am PC oder wähle ein lokales Modell.':'Die Verbindung zum PC wurde unterbrochen. Versuche es noch einmal.');
}
function chatError(t,err){
 const current=t.model==='pc'?t.lastModel:t.model;
 t.canSwitch=['gross','codex'].includes(current)&&
   (['failed','timeout','local_timeout'].includes(err.message)||err.message.startsWith('codex_'));
 return errorText(err);
}
function transcript(t,result,pcm){
 t.dictated=true;t.draft=result.text.slice(0,275);t.mode='mic';t.route=result.engine;t.heard=result.language||t.language;
 D.drill.release(t.draftCoach);
 t.draftCoach=t.heard!=='de'&&!t.draft.includes('…')&&result.text.length<=275?
   D.drill.analyze(t.draft,result.sounds,pcm,null,true):null;
}
function remember(t){
 const recent=currentRound(t);
 t.rewind={guide:structuredClone(t.guide),at:t.items.length,scene:t.scene,level:t.level,
    focus:recent?.focus,repaired:recent?.repaired};
}
function rewind(t,byVoice=false){
 const saved=t.rewind;
 if(!saved||!['idle','playing','recording','askingMic'].includes(t.phase))return;
 const auto=t.handsFree;
 cancelMic();
 if(t.word){release(t.word.held);t.word=null}
 const [item,...rest]=t.items.splice(saved.at);
 if(!item)return;
 release(item);rest.forEach(release);
 const current=currentRound(t);
 if(current){
   if(saved.focus){current.focus=saved.focus;current.repaired=!!saved.repaired}
   else{delete current.focus;delete current.repaired}
   if(saved.guide.plan)D.skills.commit(ui.s,t.roundId,saved.guide.plan,saved.guide.progress);
   device.save();
 }
 t.scene=saved.scene;t.guide=saved.guide;t.level=saved.level;t.role=role(t.scene);
 t.rewind=null;t.replacing=!!item.counted;t.showReview=false;t.finished=false;
 D.drill.release(t.draftCoach);t.draftCoach=null;
 t.draft=byVoice?'':item.es;t.dictated=!byVoice;t.mode='mic';t.heard='';t.error='';
 t.language=defaultLanguage(t);
 heading(t);drawFeed();drawFoot();
 if(byVoice&&auto){t.handsFree=true;mic()}else if(!byVoice)D.$('#live-input')?.focus();
}
// An acoustic cue pauses one real partner turn. It is resumed exactly once, without
// posting a second order or ever treating a German voice command as a learner answer.
function complete(t,row){
 C.advance(t,row);t.scene=t.guide.scene;t.role=role(t.scene);row.role=t.role;
 if(!row.stop)t.items.push(row);
 if(row.stop==='pause')t.mode=ui.s.prefs.quiet?'text':'mic';
 heading(t);
}
function advanceWord(t,prompt='',speak=true){
 const w=t.word;if(!w||active!==t)return;
 const auto=t.handsFree;
 cancelMic();t.handsFree=auto&&speak;t.word=null;
 const row=w.held;
 row.wordReviewed=true;row.cueClip=prompt;
 if(prompt==='ok')w.coach.done.add(w.index);
 const item=w.coach.words[w.index];
 if(item){
   const list=t.guide.sounds;
   const earlier=list.findIndex(x=>x.word===item.word);
   if(earlier>=0)list.splice(earlier,1);
   list.unshift({word:item.word,letters:item.focus?.letters||'',solved:w.coach.done.has(w.index)});
   if(list.length>4)list.pop();
 }
 complete(t,row);
 t.began=performance.now();t.error='';
 drawFoot();drawFeed();
 if(speak)playTurn(t,row);
}
async function checkWord(t,pcm,ver,ctrl){
 const w=t.word;
 const result=await D.talk.rehearse(pcm,ctrl.signal);
 if(active!==t||t.micVersion!==ver||ctrl.signal.aborted||w!==t.word)return;
 t.phase='idle';t.controller=null;
 if(result.control==='pause')return cancelMic();
 if(result.control==='end')return done();
 if(result.control==='skip')return advanceWord(t);
 if(['slow','repeat'].includes(result.control))return playTurn(t,{word:w});
 const item=w.coach.words[w.index];
 const evaluation=D.sounds.inspect(item.word,result.sounds,{unit:true});
 if(evaluation.grade==='good')return advanceWord(t,'ok');
 if(++w.tries>=2)return advanceWord(t,'later');
 const clear=evaluation.grade==='adjust'||evaluation.grade==='different';
 w.feedback=clear?'Achte noch einmal auf den Laut':'Ich bin noch unsicher';
 drawFoot();
 playTurn(t,{word:w,cueClip:clear?'again':'uncertain'});
}
async function request(sentence,{pcm=null,action=''}={}){
 const t=active;if(!t||t.phase!=='idle')return;
 silence();t.error='';t.canSwitch=false;t.phase='busy';t.pending=sentence;t.showReview=false;
 t.elapsed=t.began?Math.round(performance.now()-t.began):0;
 const ctrl=t.controller=new AbortController(),s=t.guide;
 let messages=sentence?[...t.items.map(r=>r.es),sentence].slice(-14):[];
 if(s.enabled){
   messages=pcm?s.history:sentence||action?[...s.history,sentence||'…'].slice(-14):[];
 }
 drawFoot();drawFeed();
 let reply=null;
 const notify=phase=>{
   if(active===t&&D.$('#live-wait'))D.$('#live-wait').textContent=phase==='thinking'?(pcm?'Dein PC hört zu und antwortet …':t.model==='codex'?'Codex antwortet …':'Unsloth antwortet …'):phase==='waiting'?'Dein PC übernimmt …':'Verbinde erneut …';
 };
 try{
   const payload={scene:t.scene,level:t.level,model:t.model,codexOK:t.model==='codex',messages,words:t.words,voice:!ui.s.prefs.quiet};
   if(s.enabled){payload.coaching=C.payload(s,action);if(t.dictated&&t.heard)payload.heardLanguage=t.heard}
   if(pcm)Object.assign(payload,{mode:'live',language:t.language,phones:cap('phones')});
   const row=await D.talk.request(payload,ctrl.signal,notify,pcm);
   if(active!==t||ctrl.signal.aborted)return;
   if(pcm){
     transcript(t,row.input,pcm);delete row.input;sentence=t.draft;
     if(row.review){
       t.handsFree=false;t.error=row.failure?chatError(t,Error(row.failure)):'Bitte prüfe kurz, ob ich alles verstanden habe.';
       return;
     }
   }
   if(row.undo&&t.rewind){
     t.pending='';t.phase='idle';rewind(t,true);return;
   }
   if(row.model)t.lastModel=row.model;
   if(row.model==='codex')D.$('#live-model-info').innerHTML=ic('AudioWaveform',17)+'Codex · ChatGPT';
   if(['schnell','gross'].includes(row.model))D.$('#live-model-info').innerHTML=ic('AudioWaveform',17)+'Unsloth · '+(row.model==='schnell'?'Qwen3.5 9B':'Qwen4 35B');
   for(const [key,name] of [['audio','url'],['tipAudio','correction'],['leadAudio','german'],['exampleAudio','sample'],['closingAudio','outro']]){
     if(!row[key])continue;
     const bytes=Uint8Array.from(atob(row[key]),x=>x.charCodeAt(0));
     row[name]=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));delete row[key];
   }
   if(sentence&&t.dictated&&s.enabled&&!row.stop&&!row.reset)remember(t);
   else if(sentence||action)t.rewind=null;
   C.observe(t,row);
   if(sentence){
     const counted=!!(row.attempt||!s.enabled);
     t.items.push({mine:true,es:sentence,spoke:t.dictated,lang:t.heard,coach:t.draftCoach,counted});
     t.draftCoach=null;
     // Keep only the latest two recordings, in this modal's memory, for short word excerpts.
     const previous=t.items.filter(r=>r.coach).at(-3);
     if(previous){D.drill.release(previous.coach);previous.coach=null}
     if(counted&&!t.replacing)award(t,t.dictated,row);
     else if(counted&&t.replacing){
       const current=currentRound(t);
       if(current){C.record(s,current,row);C.store(t);device.save()}
     }
     t.replacing=false;
   }
   if(row.support&&currentRound(t)){C.store(t);device.save()}
   t.draft='';t.dictated=false;t.heard='';t.language=defaultLanguage(t);
   const sound=t.items.at(-1)?.coach;
   if(s.enabled&&s.style==='repeat'&&t.handsFree&&row.advance&&!row.tip&&!row.solved&&sound?.kind==='sound'&&cap('phones')){
     t.word={coach:sound,index:sound.first,tries:0,held:row};
     reply={word:t.word,cueClip:'listen'};
   }else{complete(t,row);reply=row}
 }catch(err){
   if(active!==t)return;
   t.handsFree=false;
   if(!ctrl.signal.aborted)t.error=pcm&&['quiet','no_speech','whisper_failed','whisper_missing'].includes(err.message)?D.mic.explanation(err):chatError(t,err);
 }finally{
   if(active===t&&t.controller===ctrl){
     t.pending='';t.controller=null;t.phase='idle';t.began=performance.now();
     drawFoot();drawFeed();if(reply)playTurn(t,reply);
   }
 }
}
function cancelMic(){
 const t=active;if(!t)return;
 t.handsFree=false;t.micVersion++;t.controller?.abort();t.controller=null;
 D.mic.cancel();cancelAnimationFrame(refreshId);silence();t.phase='idle';drawFoot();
}
async function mic(){
 const t=active;if(!t||t.phase!=='idle'||document.hidden||ui.s.prefs.quiet)return;
 silence();const v=++t.micVersion;
 t.error='';t.route=D.mic.path();
 function failed(err){
   if(active!==t||t.micVersion!==v)return;
   cancelMic();t.error=D.mic.explanation(err);drawFoot();
 }
 try{
   if(t.word&&t.route!=='whisper')throw Error('phones_missing');
   if(t.language==='de'&&t.route!=='whisper')throw Error('language');
   t.phase='askingMic';drawFoot();
   if(!await D.mic.open(stopMic,failed,{pause:t.word?1.08:t.guide.enabled?(t.level==='basic'?1.45:1.16):1.55})||active!==t||t.micVersion!==v)return;
   t.phase='recording';drawFoot();D.mic.warm(t.route);
   function step(){
     if(active!==t||t.phase!=='recording')return;
     const m=D.mic.meter();
     if(m){
       D.$('.mic-in-progress meter').value=m.level;
       D.$('.mic-time').textContent=D.clock(m.ms);
       if(m.speech)D.$('#mic-message').textContent=t.handsFree&&t.language!=='de'?'Sprechpause sendet':t.language==='de'?'Danach Text prüfen':'Sprich in Ruhe';
     }
     refreshId=requestAnimationFrame(step);
   }
   step();
 }catch(err){failed(err)}
}
async function stopMic(){
 const t=active;if(!t||t.phase!=='recording')return;
 const ver=t.micVersion;cancelAnimationFrame(refreshId);
 t.phase='recognizing';drawFoot();
 const ctrl=t.controller=new AbortController();
 try{
   const pcm=D.mic.take();
   if(t.word){await checkWord(t,pcm,ver,ctrl);return}
   if(t.guide.enabled&&t.handsFree&&t.route==='whisper'&&!document.hidden){
     t.phase='idle';t.controller=null;t.dictated=true;
     return request('',{pcm});
   }
   const result=await D.mic.recognize(pcm,t.route,ctrl.signal,true,t.language,cap('phones'));
   if(active!==t||t.micVersion!==ver||ctrl.signal.aborted)return;
   transcript(t,result,pcm);
   if(t.language==='de')t.handsFree=false;
   if(t.draft.includes('…')||result.text.length>275){
     t.handsFree=false;t.error='Ich habe nicht alles verstanden. Bitte prüfe den Text vor dem Senden.';
   }
 }catch(err){
   if(active!==t||t.micVersion!==ver)return;
   t.handsFree=false;t.error=D.mic.explanation(err);
 }
 if(active!==t||t.micVersion!==ver)return;
 t.phase='idle';t.controller=null;
 if(t.handsFree&&t.draft&&!document.hidden)return request(t.draft);
 drawFoot();D.$('#chat-feed').scrollTop=D.$('#chat-feed').scrollHeight;
 if(!t.error&&t.draftCoach?.kind==='sound'&&ui.s.prefs.autoplay){
   D.drill.play(t.draftCoach,t.draftCoach.first,null,true,true);
 }
}
function done(){
 if(!active)return;
 const t=active;
 if(!t.answers){D.close();return}
 if(t.word){release(t.word.held);t.word=null}
 t.handsFree=false;t.micVersion++;t.controller?.abort();t.controller=null;D.mic.cancel();silence();
 cancelAnimationFrame(refreshId);
 D.drill.release(t.draftCoach);t.draftCoach=null;
 for(const row of t.items){D.drill.release(row.coach);row.coach=null}
 t.finished=true;t.recap=true;t.phase='idle';t.rewind=null;
 modal('Gespräch beendet','<div class="live-complete">'+ic('CircleCheck',34)+'<h3>'+e(title(t.scene))+'</h3>'+
 '<p>'+D.decl(t.answers,'Antwort','Antworten')+' · '+t.spoken+' gesprochen · '+D.clock(t.ms)+'</p></div>'+
 (t.guide.enabled?C.review(t):'')+
 '<p class="footnote live-end-note">Deine Lernzeit zählt. Beim Schließen verschwindet der Gesprächsverlauf.</p>'+
 '<div class="stack">'+(t.guide.enabled?btn('live-again','',ic('Repeat',16)+'Ohne Hilfe wiederholen','btn primary'):'')+
 btn('live-open',t.scene,'Weiter mit der KI','btn secondary')+
 btn('nav','progress','Zum Fortschritt','btn secondary')+btn('close','','Fertig','btn ghost')+'</div>','','live-recap');
}
function cue(t,action){
 if(!t.guide.enabled||t.draft||!['idle','recording','askingMic','playing'].includes(t.phase))return;
 const auto=t.handsFree;
 cancelMic();t.handsFree=auto;
 return request('',{action});
}
async function handle(a,v,el){
 if(a==='live-open'){if(active)onClose();pick(v);return}
 if(a==='live-level'){level=v;pick(selected,true);D.$('[data-act="live-level"][data-v="'+v+'"]')?.focus({preventScroll:true});return}
 if(a==='live-variant'){offset++;pick(selected,true);D.$('[data-act="live-variant"]')?.focus({preventScroll:true});return}
 if(a==='live-check'){await check();return}
 if(a==='live-script'){openScript(v);return}
 if(a==='live-start'){if(!el.disabled&&available()&&!status.busy&&(model!=='codex'||cap('codex')))launch();return}
 if(!active)return;
 const t=active;
 if(a==='live-fast'&&t.phase==='idle'&&t.canSwitch&&(!t.items.length||t.draft.trim())){
   // Only retry a user-confirmed text. Never switch to a remote service on failure.
   t.model='schnell';
   return request(t.draft.trim().slice(0,275));
 }
 if(a==='live-send'&&t.draft.trim())return request(t.draft.trim().slice(0,275));
 if(a==='live-retry')return request('');
 if(a==='live-keyboard'){t.mode='text';drawFoot();D.$('#live-input')?.focus();return}
 if(a==='live-review-word'){
   const word=t.guide.sounds[+v]?.word;
   if(!word||!D.drill.known(word)||['busy','recognizing'].includes(t.phase))return;
   if(t.phase!=='idle')cancelMic();
   D.drill.release(t.reviewAudio);
   t.reviewAudio=D.drill.analyze(word,null,null,null,true);
   return D.drill.play(t.reviewAudio,0,el,true);
 }
 if(a==='live-next-word')return advanceWord(t);
 if(a==='live-repeat-word'&&t.word)return playTurn(t,{word:t.word});
 if(a==='live-undo'){if(+v===t.rewind?.at)rewind(t);return}
 if(a==='live-cue')return cue(t,v);
 if(a==='live-extend'){
   cancelMic();t.showReview=false;t.finished=false;
   t.guide.extended=true;t.handsFree=automatic();
   if(t.guide.digits){
     t.guide.digits=false;t.guide.mini=false;t.guide.history=[];t.guide.practice=null;
     t.guide.scene=t.scene='cuantos';t.role=role(t.scene);
     if(t.guide.adaptive){
       t.guide.plan=C.plan('cuantos',{level:t.choiceLevel});
       t.guide.progress=D.skills.track();t.roundId=null;t.level=t.guide.plan.level;
       t.words=t.guide.plan.cards.map(k=>D.byCard[k].es);
     }
     return request('');
   }
   drawFoot();drawFeed();
   if(t.handsFree)return mic();return;
 }
 if(a==='live-again'){
   cancelMic();t.showReview=false;t.finished=false;t.guide.solo=true;t.guide.extended=false;
   if(t.recap){
     t.recap=false;
     modal(title(t.scene),chatInfo(t)+
       '<div id="chat-feed" role="log" aria-live="polite"></div><div id="chat-foot"></div>','chat-box','live');
   }
   t.handsFree=automatic();t.mode=ui.s.prefs.quiet||D.mic.blocked()?'text':'mic';
   t.draft='';t.dictated=false;t.pending='';t.error='';
   return request('',{action:'again'});
 }
 if(a==='live-lang'){
   const order=t.guide.enabled?['auto','es','de']:['es','de'];
   t.language=order[(order.indexOf(t.language)+1)%order.length];drawFoot();
   toast(t.language==='auto'?'Deutsch und Spanisch automatisch erkennen.':t.language==='de'?'Stell deine Frage auf Deutsch.':'Sprich jetzt auf Spanisch.',1800);return;
 }
 if(a==='live-mic'){t.handsFree=false;return mic()}
 if(a==='live-auto'){t.handsFree=true;return mic()}
 if(a==='live-skip'){const auto=t.handsFree;cancelMic();t.handsFree=auto;return mic()}
 if(a==='live-pause'){t.handsFree=false;if(t.phase==='busy')drawFoot();else cancelMic();return}
 if(a==='live-stop')return stopMic();
 if(a==='live-cancelmic')return cancelMic();
 if(a==='live-cancel'){t.controller?.abort();return}
 if(a==='live-done')return done();
 if(['live-correction','live-guide','live-example'].includes(a)){
   if(['playing','recording','askingMic'].includes(t.phase))cancelMic();
   const row=t.items[+v];if(t.phase!=='idle'||!row)return;
   if(a==='live-guide')return read({es:row.lead,url:row.german},el,false,false,null,'de');
   if(a==='live-example')return read({es:row.example,url:row.sample},el);
   return read({es:row.tip,url:row.correction||(row.es===row.tip?row.url:null)},el);
 }
 if(a==='live-read'||a==='live-slow'){if(['playing','recording','askingMic'].includes(t.phase))cancelMic();if(t.phase==='idle')read(t.items[+v],el,a==='live-slow');return}
 if(a==='live-reveal'){
   const [id,which]=v.split('-'),key=which==='de'?'translation':'hint';
   const row=t.items[+id];if(!row)return;
   row[key]=!row[key];
   if(row[key]&&t.guide.plan&&+id===t.items.length-1&&!row.practice&&!t.finished&&!row.assistance){
     row.assistance=true;D.skills.help(t.guide.progress);t.level=D.skills.difficulty(t.guide.plan,t.guide.progress);
     if(currentRound(t)){C.store(t);device.save()}
   }
   drawFeed(+id===t.items.length-1);
 }
}
document.addEventListener('input',ev=>{
 if(!active||ev.target.id!=='live-input')return;
 if(active.draftCoach){
   D.drill.release(active.draftCoach);active.draftCoach=null;
   D.$('#chat-foot .drill-link, #chat-foot .drill-brief')?.remove();
 }
 active.draft=ev.target.value;
 if(!active.draft.trim())active.dictated=false;
 D.$('[data-act="live-send"]').disabled=!active.draft.trim();
});
document.addEventListener('keydown',ev=>{
 if(!active||ev.target.id!=='live-input'||ev.key!=='Enter'||ev.shiftKey||ev.isComposing)return;
 ev.preventDefault();D.$('[data-act="live-send"]')?.click();
});
function pauseForDrill(v){
 const t=active;if(!t)return null;
 if(['busy','recognizing'].includes(t.phase)){toast('Warte kurz, bis die Antwort da ist.');return null}
 const coach=v==='draft'?t.draftCoach:t.items[Number(v.slice(4))]?.coach;
 if(!coach)return null;
 if(t.phase!=='idle')cancelMic();else {t.handsFree=false;silence()}
 return coach;
}
function returnFromDrill(action){
 const t=active;if(!t)return;
 if(t.word&&t.word.coach.done.has(t.word.index)){
   t.handsFree=action==='resume';
   return advanceWord(t,'ok',t.handsFree);
 }
 drawFeed(false);drawFoot();
 if(action==='resume'&&t.phase==='idle'&&!t.draft&&!document.hidden){
   t.handsFree=true;t.language=defaultLanguage(t);mic();
 }
}
D.live={card,sceneButton,next,start,handle,onClose,check,pauseForDrill,returnFromDrill,
 get whisper(){return cap('whisper')},get phones(){return cap('phones')}};
})(Dilo);
