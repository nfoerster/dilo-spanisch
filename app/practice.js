(function(D){
'use strict';
const {ui,e,es,ic,act,btn,ib,art,mark,pill,progress,quietToggle,time,clock,byScene,byLesson,app,play,device,brand}=D;
const stage=()=>ui.run.tasks[ui.run.at];
const guided=()=>ui.guided&&ui.run?.mode==='scene'&&!ui.s.prefs.quiet;
function correctAloud(){
 const t=stage(),rec=device.recorder;
 if(!rec.text||!ui.s.prefs.autoplay||ui.s.prefs.quiet)return;
 const target=D.info(t).es,match=D.compare(rec.text,[target,...D.alternatives(t)]);
 if(rec.coach?.kind){D.drill.play(rec.coach,rec.coach.first,null,true,true);return}
 if(!match.exact){
   const owner=Array.from(document.querySelectorAll('#work-card [data-act="audio"]')).find(el=>el.dataset.v==='a|'+match.example);
   device.say(match.example,'a',owner,Math.min(ui.s.prefs.speed,.88),true);
 }
}
function autoGrade(){
 if(device.recorder.verified)return 'good';
 const t=stage(),result=D.compare(device.recorder.text,[D.info(t).es,...D.alternatives(t)]);
 return result.exact?'good':result.score>=.7?'hard':'again';
}
const privacy=()=>'<p class="mic-privacy">'+ic('ShieldCheck',14)+'<span data-mic-route>'+e(D.mic.label())+'</span></p>';
const prompts={learn:'Hören & nachsprechen',hear:'Hörverstehen',rule:'Grammatik',gap:'Grammatik üben',read:'Lesen',say:'Selbst sprechen',flash:'Lernkarte',select:'Bedeutung wählen',turn:'Im Gespräch',number:'Zahlen hören'};
function taskType(t){
 if(t.retry)return 'Noch einmal';
 if(t.warmup)return 'Zum Aufwärmen';
 if(ui.s.prefs.quiet&&['hear','learn','number','say','turn'].includes(t.k))return t.k==='learn'?'Kennenlernen':t.k==='turn'?'Im Gespräch':'Zuordnen';
 return prompts[t.k];
}
function hearTools(text,role='a',compact=false){
 return `<div class="hear-tools">${btn('audio',role+'|'+text,ic('Volume2',compact?17:19)+(compact?'':'Anhören'),'btn soft'+(compact?' compact':' small'),'Auf Spanisch anhören')}
 ${btn('slow',text,ic('Turtle',compact?17:19)+(compact?'':'Langsam'),'btn secondary'+(compact?' compact':' small'),'Langsam anhören','data-role="'+role+'"')}</div>`;
}
const tip=(content,cls='')=>`<div class="tip ${cls}">${ic('Lightbulb',19)}<span>${e(content)}</span></div>`;
function nextButton(label='Weiter'){
 return btn('continue','',label+ic('ArrowRight',18),'btn primary next');
}
function doneLabel(){
 return ui.run.at===ui.run.tasks.length-1?'Abschließen':'Weiter';
}
function voiceControls(){
 const r=device.recorder,rec=r.phase==='listening',wait=r.phase==='waiting';
 if(wait)return `<div class="recorder"><span class="wait-label">Mikrofon wird geöffnet …</span>${btn('mic-stop','','Abbrechen','btn small secondary')}</div>`;
 if(rec)return `<div class="voice-area"><div class="recorder recording" aria-live="polite">
 ${btn('mic-stop','',ic('Square',15,'filled')+'Stopp','btn stop')}
 <div class="pulse" id="voice-level" aria-hidden="true">${Array.from({length:16},(_,i)=>'<i style="--h:'+(7+Math.round(16*Math.abs(Math.sin(i*2.9))))+'px"></i>').join('')}</div>
 <span id="voice-timer">0:00</span><small> / 0:15</small>${ib('mic-cancel','','X','Aufnahme verwerfen','iconbtn',17)}</div><p class="mic-privacy" id="voice-state">Ich höre zu. Sprich jetzt auf Spanisch.</p></div>`;
 if(r.phase==='processing')return `<div class="recorder"><span class="wait-label">${r.route==='whisper'?'Whisper prüft deinen Satz am PC …':'Wörter werden hier erkannt …'}</span>${btn('mic-cancel','','Abbrechen','btn small secondary')}</div>`;
 const recorded=r.phase==='ready';
 return `<div class="voice-area">${r.error?'<p role="status" class="recorder-error">'+ic('MicOff',17)+e(r.error)+'</p>':''}<div class="recorder">
 ${recorded?btn('replay','',ic('Play',15,'filled')+'Meine Aufnahme','btn soft small'):''}
 ${btn('mic','',ic('Mic',recorded?16:19)+(recorded?'Neu aufnehmen':'Antwort aufnehmen'),recorded?'btn small secondary':'btn primary record-go')}
 ${!recorded&&stage().k!=='learn'?btn('reveal','',ic('Eye',17)+(stage().k==='flash'?'Antwort zeigen':'Ohne Mikrofon'),'btn secondary selfcheck'):''}</div></div>`;
}
function comparison(answers){
 const r=device.recorder;
 if(!r.url)return '';
 if(!r.text)return r.message?'<p class="record-message">'+e(r.message)+'</p>':'';
 const result=D.compare(r.text,answers);
 const sound=r.coach?.kind==='sound'&&!r.coach.done.has(r.coach.first);
 const advice=sound?'':D.speechHint(r.text,result);
 const label=sound?(result.exact?'Wortlaut richtig · Ein Laut fällt auf':'Hör dir das markierte Wort an'):result.exact?'¡Muy bien! Der Wortlaut stimmt.':r.text.includes('…')?'Nicht alles erkannt':'Versuch es noch einmal';
 return `<div class="speech-result ${result.exact&&!sound?'positive':'adjust'}" role="status">
 <div class="transcript">${ic(result.exact&&!sound?'CircleCheck':'AudioLines',18)}<div><b>${label}</b><p>${r.route==='whisper'?'Whisper':'Der Browser'} hat ${es('„'+r.text+'“')} erkannt.</p></div></div>
 ${result.exact?'':'<p class="model-words">Beispiel: <span lang="es">'+result.example.split(/\s+/).map((w,i)=>'<span class="'+(result.hit[i]?'hit':'miss')+'">'+e(w)+'</span>').join(' ')+'</span></p>'}
 ${advice?'<p class="speech-hint">'+ic('Lightbulb',17)+'<span>'+e(advice)+'</span></p>':''}
 ${D.drill.summary(r.coach)}
 </div>`;
}
function scoreButtons(){
 return `<div class="ratings">
 ${btn('grade','again',ic('RotateCcw',17)+'Noch üben','btn grade-again')}
 ${btn('grade','hard',ic('Minus',16)+'Unsicher','btn grade-hard')}
 ${btn('grade','good',ic('Check',18)+'Gewusst','btn grade-good')}</div>`;
}
function learnCard(t,c,quiet){
 const recorded=device.recorder.phase==='ready';
 const num=c.num!==undefined;
 return `<div class="learn-body">
 <div class="focus-word"><h2 lang="es">${e(c.es)}</h2><p>${e(c.de)}</p></div>
 ${!quiet?hearTools(c.es):''}${tip(c.tip)}
 ${!quiet?`<div class="try-it"><p>${recorded?'Deine Aufnahme':'Sprich es einmal laut nach.'}</p>
 ${device.recorder.phase==='idle'?btn('mic','',ic('Mic',17)+'Aufnehmen','btn secondary small') :voiceControls()}</div>
 ${comparison([c.es])}${!recorded?privacy():''}`:''}
 </div>
 <div class="work-foot"><small>${num?'Zählen':'Karte '+(byLesson[c.lesson].cards.indexOf(c)+1)+' von 6'}</small>
 ${device.recorder.busy?'<small>Mikrofon aktiv</small>':nextButton(doneLabel())}</div>`;
}
function rule(l,quiet){
 const g=l.rule;
 return `<div class="rule-body"><h2>${e(g.name)}</h2><p>${e(g.body)}</p>
 <div class="example flex"><div class="flex1"><b lang="es">${e(g.es)}</b><p>${e(g.de)}</p></div>${quiet?'':play(g.es)}</div></div>
 <div class="work-foot"><small>Probiere es gleich aus.</small>${nextButton('Zur Aufgabe')}</div>`;
}
function question(t,quiet,hideAudio=false){
 const {turn,scene,es:text,de}=D.info(t),r=ui.run;
 if(!turn)return `<div class="speak-cue"><p>${t.k==='flash'?'Was heißt das auf Spanisch?':quiet?'Was passt dazu?':'Wie sagst du das auf Spanisch?'}</p><h2>${e(de)}</h2></div>`;
 const sc=scene||byLesson[t.id],who=scene?.id==='final'?(t.i<2?'Rezeption':t.i<4?'Alba':'Kellnerin'):scene?.role||'Gesprächspartnerin';
 const help=ui.translated;
 const unveil=quiet||r.feedback||ui.showText||!scene||scene.level==='Basis'||!ui.s.prefs.autoplay;
 return `<div class="dialogue-cue">
 <div class="talker">
   <div class="person">${art(sc.image||D.chapters[sc.chapter-1].image)}<div><b>${e(who)}</b><small>${e(sc.title)}</small></div></div>
   ${!quiet&&!hideAudio?hearTools(turn.say,'b',true):''}
 </div>
 <div class="other-bubble">${unveil?es(turn.say):btn('unhide','',ic('Eye',16)+'Text zeigen','link')}
 ${help||r.feedback?'<p>'+e(turn.meaning)+'</p>':btn('translate','',ic('Languages',15)+'Übersetzen','translate')}</div>
 <div class="you-bubble"><span class="eyebrow">Du bist dran</span><h2>${e(de)}</h2></div>
 </div>`;
}
function speaking(t,quiet){
 const {turn,es:text}=D.info(t),r=ui.run,rec=device.recorder;
 const also=D.alternatives(t),flash=t.k==='flash',show=ui.revealed||rec.phase==='ready',busy=rec.busy;
 const checked=show&&rec.text&&!busy,guide=guided()&&!ui.hideModel;
 const example=show||guide;
 const answer=example?`<div class="reveal-answer ${guide?'guided':''}">
 <div class="split"><div><small>${guide?'Sprich nach':'Beispielantwort'}</small><h3 lang="es">${e(text)}</h3></div>${!quiet&&!busy?hearTools(text,'a',true):''}</div>
 ${also.length&&show?`<details class="also"><summary>Auch möglich · ${also.length===1?'eine weitere Antwort':also.length+' weitere Antworten'}</summary>
    ${also.map(line=>'<div class="split">'+es(line)+(quiet?'':play(line,'a','audio-btn','Alternative anhören',17))+'</div>').join('')}</details>`:''}
 </div>`:'';
 let actions='';
 if(quiet)actions=!show?btn('reveal','',ic('Eye',18)+'Antwort zeigen','btn primary'):'';
 else if(!show||rec.url||busy)actions=voiceControls();
 else actions=btn('mic','',ic('Mic',17)+'Mit Mikrofon probieren','btn secondary small');
 const hint=turn?.hint||text.replace(/^[¡¿]/,'').split(' ')[0].slice(0,3)+'…';
 const grading=checked?`<div class="auto-result">
 ${btn('grade-auto','',autoGrade()==='good'?doneLabel()+ic('ArrowRight',17):'Zum Wiederholen vormerken'+ic('Repeat',16),'btn primary full')}
 <details class="grade-override"><summary>Selbst bewerten</summary>${scoreButtons()}</details></div>`:
 `<div class="rate-yourself"><div class="rate-intro"><b>Wie sicher warst du?</b>
 ${!quiet&&!r.recorded?'<label class="spoken-check"><input id="spoke" type="checkbox" '+(ui.spoke?'checked':'')+'> Laut gesagt</label>':''}</div>
 ${scoreButtons()}</div>`;
 return `<div class="speak-card ${turn?'scenario-turn':''}">${question(t,quiet,busy)}
  ${!show&&!busy&&guided()?'<div class="hint-area">'+btn('model-toggle','',ic('Eye',16)+(guide?'Ohne Vorlage sprechen':'Vorlage zeigen'),'link')+'</div>':''}
  ${!show&&!busy&&!flash&&!guided()?'<div class="hint-area">'+(r.helped?'<span class="hint-label">'+ic('Lightbulb',16)+es(hint)+'</span>':btn('hint','',ic('Lightbulb',16)+'Anfang zeigen','link'))+'</div>':''}
  ${answer}
  ${rec.phase==='ready'?comparison([text,...also]):''}
  <div class="speak-actions">${actions}</div>
  ${show&&!busy?grading:''}
  ${!show&&!busy&&!quiet?privacy():''}
 </div>`;
}
function quiz(t,quiet){
 const r=ui.run,f=r.feedback, {c,l,turn,es:text,de}=D.info(t);
 const opts=D.labels(t,quiet,(r.seed+r.at*9973)>>>0);
 let body='',why='',audioClip=null,lang='de';
 if(t.k==='gap'){
   body=`<div class="quiz-head"><p>Welche Antwort passt?</p><h2>${e(l.rule.gap).replace('___','<span class="blank">…</span>')}</h2></div>`;
   why=l.rule.why;lang='es';
 }else if(t.k==='read'){
   body=`<div class="quiz-head read-head"><div class="reading">${es(l.read.es)}${quiet?'':play(l.read.es)}</div><h2>${e(l.read.question)}</h2></div>`;
   why=l.read.de;
 }else if(t.k==='turn'){
   body=question(t,true);lang='es';why=turn.meaning;
 }else if(t.k==='say'||(quiet&&t.k==='number')){
   body=question(t,true);lang='es';why=c.tip;
 }else if((t.k==='hear'||t.k==='number')&&!quiet){
   body=`<div class="quiz-head listening-head"><h2>${t.k==='number'?'Welche Zahl hörst du?':'Was bedeutet das?'}</h2>
   <div class="listen-row">${btn('audio','a|'+text,ic('Volume2',29)+'<span>Abspielen</span>','btn big-play')}${btn('slow',text,ic('Turtle',18)+'Langsam','btn secondary small')}</div>
   ${ui.showText||f?'<div class="answer-script">'+es(text)+'</div>':btn('unhide','',ic('Eye',15)+'Text einblenden','translate')}</div>`;
   why=c.tip;
 }else{
   body=`<div class="quiz-head"><p>Was bedeutet das?</p><h2 lang="es">${e(text)}</h2></div>`;why=c.tip;
 }
 const list=opts.map((o,i)=>{
   const chosen=f&&f.choice===i, right=f&&o.right,bad=chosen&&!right;
   return btn('answer',i,'<span class="key-number">'+(i+1)+'</span><span lang="'+lang+'">'+e(o.text)+'</span>'+(right?ic('CircleCheck',20):bad?ic('CircleX',20):''),'answer'+(right?' right':'')+(bad?' wrong':''),'',f?'disabled':'');
 }).join('');
 const ok=f?.grade==='good';
 return `<div class="quiz">${body}<div class="answers">${list}</div>
 ${f?`<div class="feedback ${ok?'correct':'wrong'}" role="status">${ic(ok?'CircleCheck':'Lightbulb',21)}<div>
 <b>${ok?'¡Muy bien!':('Richtig ist „'+e(opts.find(o=>o.right).text)+'“.')}</b>
 <p>${e(why)}</p></div></div>`:''}</div>${f?'<div class="work-foot end">'+nextButton(doneLabel())+'</div>':''}`;
}
function refreshTask(){
 if(!ui.run)return;
 const r=ui.run,t=stage(),{c,l,turn,scene}=D.info(t);
 const quiet=r.feedback?.quiet??ui.s.prefs.quiet;
 const onFlash=t.k==='flash',talk=onFlash||(!quiet&&['turn','say'].includes(t.k));
 const name=taskType(t);
 const icon={learn:'Layers',hear:'Headphones',rule:'BookOpen',gap:'BookOpen',read:'BookText',say:'Mic',turn:'MessagesSquare',flash:'Layers',select:'Languages',number:'Headphones'}[t.k];
 const body=t.k==='learn'?learnCard(t,c,quiet):t.k==='rule'?rule(l,quiet):talk?speaking(t,quiet):quiz(t,quiet);
 const box=document.getElementById('work-card');
 box.innerHTML=`<div class="work-head"><span class="task-type">${ic(quiet&&['hear','number','say'].includes(t.k)?'BookText':icon,17)}${name}</span>${c&&c.lesson?mark(c.id):''}</div>${body}`;
 if(!ui.run||ui.run!==r)return;
 if(r.feedback&&!talk)box.querySelector('.next')?.focus({preventScroll:true});
}
function screen(){
 const r=ui.run,t=stage(),{scene}=D.info(t);
 const done=(r.at+(r.feedback?1:0));
 const title=D.nameFor(r.key),chapter=D.routeChip(r.key);
 app.innerHTML=`<main class="work">
 <header class="work-top">
 ${ib('pause','','X','Pausieren und zurück','iconbtn bordered',21)}
 <div class="work-progress">${progress(done/r.tasks.length*100)}<b>${r.at+1} / ${r.tasks.length}</b></div>
 ${quietToggle(true)}
 </header>
 <section class="work-layout">
 <div class="work-title"><div><div class="eyebrow">${chapter}</div><h1>${e(title)}</h1></div>
 <div class="session-clock">${ic('Clock',16)}<span id="session-time">${clock(r.ms)}</span></div></div>
 <section id="work-card" class="panel work-card" tabindex="-1" aria-label="Aufgabe ${r.at+1} von ${r.tasks.length}"></section>
 <div class="work-options">${btn('pause','',ic('Pause',15)+'Später fortsetzen','link dim')}${btn('speed','',ic('CircleGauge',17)+'Tempo '+String(ui.s.prefs.speed).replace('.',',')+'×','link dim','',''+(ui.s.prefs.quiet?'disabled':''))}</div>
 </section></main>`;
 refreshTask();
}
function automatic(){
 const r=ui.run;if(!r||r.feedback||ui.s.prefs.quiet||!ui.s.prefs.autoplay)return;
 const t=stage(),{turn,es:text}=D.info(t);
 if(!['learn','hear','number','turn'].includes(t.k))return;
 const clip=turn?.say||text,role=turn?'b':'a';
 const owner=Array.from(document.querySelectorAll('#work-card [data-act="audio"]')).find(el=>el.dataset.v===role+'|'+clip);
 if(!guided()||!turn||!ui.autoListen){device.say(clip,role,owner,ui.s.prefs.speed,true);return}
 // Playback and recording never overlap. Any interruption cancels the automatic hand-off.
 const generation=device.recorder.gen;
 const valid=()=>ui.run===r&&stage()===t&&generation===device.recorder.gen&&guided()&&
   !document.hidden&&!D.dialog.open&&!ui.revealed&&!ui.hideModel&&!device.recorder.busy;
 const answer=Array.from(document.querySelectorAll('#work-card [data-act="audio"]')).find(el=>el.dataset.v==='a|'+text);
 device.say(clip,role,owner,ui.s.prefs.speed,true,ok=>{
   if(!ok||!valid())return;
   device.say(text,'a',answer,ui.s.prefs.speed,true,ok=>{
     if(ok&&valid())device.startMic();
   });
 });
}
function finish(r){
 const s=ui.s,scene=r.mode==='scene'?D.sceneFor(r.ref,r.tasks[0].version):null,goal=s.prefs.goal;
 const nextKey=D.next(s),grade=r.total?Math.round(r.good/r.total*100):null;
 const ended=scene?.ending;
 const less=r.mode==='lesson'?byLesson[r.ref]:null;
 const againKey=r.mode==='redo'||(r.key==='cards:today'&&!D.due(s).length)?'cards:smart':r.key;
 let suggest=less||scene?nextKey:null;
 if(suggest===r.key)suggest=null;
 const misses=r.missed.map(i=>r.tasks[i]).filter((t,i,arr)=>arr.findIndex(u=>u.k===t.k&&u.id===t.id&&u.i===t.i)===i);
 const rows=misses.slice(0,4).map(t=>{
   const {es:text,l,de}=D.info(t);
   const answer=text||(t.k==='read'?l.read.es:l.rule.es),meaning=de||(t.k==='read'?l.read.de:l.rule.de);
   return '<div class="retry-line"><div class="row-copy"><b lang="es">'+e(answer)+'</b><small>'+e(meaning)+'</small></div>'+(s.prefs.quiet?'':play(answer))+'</div>';
 }).join('');
 const nickname=device.nickname();
 app.innerHTML=`<main class="work"><section class="finish panel"><div class="finish-trophy">${ic('Trophy',34)}</div>
 <h1>${grade!==null&&grade<60?'Weiter so':'¡Muy bien'}${nickname?', '+e(nickname):''}!</h1>
 <p>${e(D.nameFor(r.key))} · Runde abgeschlossen</p>
 ${ended?'<div class="farewell"><div><b lang="es">'+e(ended[0])+'</b><p>'+e(ended[1])+'</p></div>'+(s.prefs.quiet?'':play(ended[0],'b'))+'</div>':''}
 <div class="finish-stats"><div><strong>${clock(r.ms)}</strong><small>Lernzeit</small></div><div><strong>${r.total?r.good+'/'+r.total:r.tasks.length}</strong><small>${r.total?'Sicher':'Schritte'}</small></div><div><strong>${r.spoken}</strong><small>Gesprochen</small></div></div>
 <div class="finish-goal"><div class="split"><b>Tagesziel</b><span>${Math.floor(D.daily(s).ms/60000)} / ${goal} Min.</span></div>${progress(D.daily(s).ms/(goal*600))}</div>
 ${rows?'<div class="retry-box"><h3>Noch einmal ansehen</h3>'+rows+'</div>':''}
 <div class="finish-actions">
 ${rows?btn('redo','',ic('Repeat',17)+'Unsicheres wiederholen','btn primary full'):suggest?btn('start',suggest,'Weiter · '+e(D.nameFor(suggest))+ic('ArrowRight',17),'btn primary full'):btn('start',againKey,ic('RotateCcw',17)+'Noch eine Runde','btn primary full')}
 ${btn('nav','home',ic('House',17)+'Zur Übersicht','btn secondary full')}
 </div>
 ${D.live&&(less||scene)?D.live.next(less?'profe':r.ref):''}
 ${rows&&suggest?D.inline('start',suggest,'Nächste Station'):(!rows&&suggest?btn('start',againKey,ic('Repeat',16)+'Runde wiederholen','link'):'')}
 </section></main>`;
 if(ended)device.say(ended[0],'b',app.querySelector('.farewell .audio-btn'),s.prefs.speed,true);
}
Object.assign(D,{stage,refreshTask,screen,automatic,finish,autoGrade,correctAloud});
})(Dilo);
