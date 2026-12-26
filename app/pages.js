(function(D){
'use strict';
const {ui,e,ic,act,btn,ib,art,es,play,mark,pill,inline,progress,ring,dateFmt,time,decl,quietToggle,chart,pausedList,empty,modal,chapters,lessons,cards,scenarios,byCard,byScene,byLesson}=D;
const lead=(text,right='')=>`<div class="page-lead"><p>${text}</p>${right}</div>`;
const tabs=(action,items,current,cls='tabs')=>`<div class="${cls}">${items.map(([id,text])=>btn(action,id,text,'chip'+(String(id)===String(current)?' active':''),'','aria-pressed="'+(String(id)===String(current))+'"')).join('')}</div>`;
const launch=(key,name='Starten',cls='btn primary small')=>btn('start',key,ic('Play',14,'filled')+(ui.s.pending[key]?'Fortsetzen':name),cls);
const counted=(n,total)=>Math.round(n/total*100);
const meta=key=>{const s=ui.s,r=s.pending[key],done=s.done[key];return r?'Schritt '+(r.at+1)+' von '+r.tasks.length:done?'Geübt am '+dateFmt(done.date):''};
const subtitle=(a,b)=>`<div class="section-head"><h2>${a}</h2>${b||''}</div>`;
const chSelect=(active,action)=>`<div class="chapter-list panel">${chapters.map(ch=>{
 const keys=ch.lessons.map(l=>'lesson:'+l.id).concat('scene:'+ch.scenes[0].id);
 if(ch.id===8)keys.push('scene:final');
 const count=keys.filter(k=>ui.s.done[k]).length;
 return btn(action,ch.id,`<span class="ch-icon">${ic(count===keys.length?'CircleCheck':ch.icon,19)}</span><span class="row-copy"><small>Kapitel ${ch.id}</small><b>${e(ch.title)}</b></span>${action==='chapter'?'<span class="ch-result">'+count+'/'+keys.length+'</span>':ic('ChevronRight',16)}`,'chapter-select'+(ch.id===active?' active':''),'','aria-pressed="'+(ch.id===active)+'"');
}).join('')}</div>`;
function pathPage(){
 const s=ui.s,ch=chapters[ui.chapter-1], st=D.stats(s);
 const block=[...ch.lessons.map(l=>('lesson:'+l.id)),'scene:'+ch.scenes[0].id];
 if(ch.id===8)block.push('scene:final');
 const next=D.next(s);
 const list=block.map((key,i)=>{
   const [mode,id]=key.split(':'),item=byLesson[id]||byScene[id],scene=mode==='scene';
   const done=s.done[key],active=s.pending[key]||key===next;
   const desc=meta(key)||(scene?(id==='final'?'Die ersten acht Kapitel verbinden':'Gespräch · '+item.turns.length+' Antworten'):'6 Lernkarten · 4 Min.');
   return btn('start',key,`<span class="path-dot">${done?ic('Check',20):scene?ic('MessagesSquare',19):i+1}</span><span class="row-copy"><b>${e(item.title)}</b><small>${e(desc)}</small></span>${active?'<span class="recommended">'+(s.pending[key]?'Fortsetzen':'Starten')+' '+ic('ArrowRight',17)+'</span>':ic(done?'RotateCcw':'ChevronRight',18)}`,'step-row'+(done?' complete':'')+(active?' current':''));
 }).join('');
 const pct=counted(st.path,D.path.length);
 return lead('Vom ersten Hallo bis zum freien Antworten im Urlaub.',quietToggle())+
 `<div class="journey-summary panel">${ic('Route',21)}<b>${st.path} von ${D.path.length} Stationen</b>${progress(pct)}<strong>${pct} %</strong>${next?inline('start',next,'Nächste Station'):inline('nav','progress','Zum Fortschritt')}</div>
  <div class="course-grid">${chSelect(ch.id,'chapter')}
    <div class="chapter-details"><section class="panel module">
     <div class="chapter-cover">${art(ch.image)}<span class="location">${ic('MapPin',15)} ${ch.place}</span></div>
     <div class="module-title"><div class="eyebrow">Kapitel ${ch.id}</div><h2>${ch.title}</h2><p>${ch.goal}</p></div>
     <div class="steps">${list}</div>
    </section>
    <div class="next-chapter">${ch.id>1?btn('chapter',ch.id-1,ic('ChevronLeft',17)+'Zurück','link'):''}${ch.id<chapters.length?inline('chapter',ch.id+1,'Kapitel '+(ch.id+1)):inline('nav','scenes','Weitere Gespräche')}</div>
    </div>
  </div>`+pausedList();
}
function wordPool(){
 const {s,sub,wordCh,search}=ui;
 const term=D.norm(search);
 return cards.filter(c=>{
   if(wordCh&&c.chapter!==wordCh)return false;
   if(term&&!D.norm(c.es+' '+c.de).includes(term))return false;
   if(sub==='stars')return s.marks.includes(c.id);
   if(sub==='due')return s.terms[c.id]?.due<=D.day();
   if(sub==='seen')return Boolean(s.terms[c.id]);
   if(sub==='weak')return s.terms[c.id]?.miss>0&&s.terms[c.id]?.stage<3;
   return true;
 });
}
function wordList(){
 const pool=wordPool(),s=ui.s;
 return `<div class="word-list-head"><span>${decl(pool.length,'Lernkarte','Lernkarten')}</span>
 ${pool.length?btn('deck','',ic('Play',13,'filled')+'Auswahl üben','btn small soft'):''}</div>
 <div class="word-rows panel">${pool.length?pool.map(c=>{
    const status=D.status(s,c.id);
    return `<div class="word-row">${play(c.es)}<button class="word-entry" ${act('card',c.id)}>
      <b lang="es">${e(c.es)}</b><span>${e(c.de)}</span>${pill(status,status==='Fällig'?'gold':status==='Gefestigt'||status==='In Übung'?'':'gray')}</button>${mark(c.id)}</div>`;
 }).join(''):empty('Layers',ui.sub==='due'?'Nichts fällig':'Keine passenden Karten',ui.sub==='stars'?'Mit dem Lesezeichen merkst du dir eine Karte für später.':'Wähle ein anderes Kapitel oder ändere deinen Filter.',btn('clear-words','','Alle anzeigen','btn soft small'))}</div>`;
}
function wordsPage(){
 const s=ui.s,due=D.due(s).length;
 return lead('Wörter und ganze Sätze zum Hören, Merken und Nachsprechen.',quietToggle())+
 `<div class="word-actions">
 ${btn('start',due?'cards:today':'cards:smart',art('cards')+'<span><b>'+(due?'Jetzt wiederholen':'Karten üben')+'</b><small>'+(due?decl(due,'Karte fällig','Karten fällig'):'Kurze Runde mit '+s.prefs.size+' Karten')+'</small></span>'+ic('ArrowRight',19),'action-tile')}
 ${btn('numbers','',ic('Hash',28)+'<span><b>Zahlentrainer</b><small>Von 0 bis 100</small></span>'+ic('ArrowRight',19),'action-tile numbers')}
 </div>
 <div class="filter-row">
 <label class="search">${ic('Search',19)}<input type="search" id="search" placeholder="Deutsch oder Spanisch suchen" autocomplete="off" aria-label="Lernkarten durchsuchen" value="${e(ui.search)}"></label>
 <select id="word-ch" aria-label="Kapitel filtern"><option value="0">Alle Kapitel</option>${chapters.map(ch=>'<option value="'+ch.id+'"'+(ui.wordCh===ch.id?' selected':'')+'>'+ch.id+' · '+e(ch.title)+'</option>').join('')}</select>
 </div>
 ${tabs('words-filter',[['all','Alle'],['due','Fällig'+(due?' · '+due:'')],['seen','Gelernt'],['weak','Noch unsicher'],['stars',ic('Bookmark',15)+'Merkliste'+(s.marks.length?' · '+s.marks.length:'')]],ui.sub)}
 <div id="wordlist">${wordList()}</div>`;
}
function cardModal(id){
 const c=byCard[id];if(!c)return;
 const s=ui.s,t=s.terms[id],context=byLesson[c.lesson];
 ui.card=id;
 modal('Lernkarte',`<div class="flash-preview"><div class="split"><div class="eyebrow">Kapitel ${c.chapter} <i></i> ${e(context.title)}</div>${mark(id)}</div>
 <h2 lang="es">${e(c.es)}</h2><p>${e(c.de)}</p>
 <div class="wrap-line">${play(c.es)}${btn('slow',c.es,ic('Turtle',18)+'Langsam','btn small secondary')}${s.prefs.quiet?'':btn('drill-card',id,ic('AudioLines',16)+'Wörter üben','btn small soft')}</div></div>
 <div class="tip">${ic('Lightbulb')}<span>${e(c.tip)}</span></div>
 <div class="spaced split"><small>${D.status(s,id)}${t?' · '+t.good+' von '+t.attempts+' sicher':''}</small><small>${t?'Wiederholung '+(t.due<=D.day()?'heute':dateFmt(t.due)):''}</small></div>
 <div class="wrap-line">${btn('one',id,ic('Mic',18)+(s.prefs.quiet?'Abfragen':'Selbst sprechen'),'btn primary flex1')}${btn('start','lesson:'+c.lesson,'Zur Lektion','btn secondary')}</div>`,'','card');
}
function numberModal(){
 const range=ui.numRange||'1-10',s=ui.s;
 const opts=[['1-10','1 – 10'],['0-20','0 – 20'],['21-50','21 – 50'],['51-100','51 – 100'],['0-100','0 – 100']];
 const [lo,hi]=range.split('-').map(Number);
 const ready=D.numbers.filter(n=>n.num>=lo&&n.num<=hi&&s.terms[n.id]?.due<=D.day()).length;
 modal('Zahlentrainer',`<p>${ready?decl(ready,'Zahl ist','Zahlen sind')+' in diesem Bereich fällig. Fällige Zahlen kommen beim Abfragen zuerst.':'Fang mit eins bis zehn an. Wenn das klappt, probiere größere Zahlen.'}</p>
 ${tabs('number-range',opts,range)}
 <div class="stack small section-space">
 ${launch('numbers:'+range+'-say',s.prefs.quiet?'Zahl zuordnen':'Zahlen sagen','btn primary')}
 ${!s.prefs.quiet?launch('numbers:'+range+'-hear','Zahlen hören','btn secondary'):''}
 ${launch('numbers:'+range+'-count','Der Reihe nach zählen','btn secondary')}
 </div><div class="number-samples">${[lo,Math.floor((lo+hi)/2),hi].map(n=>btn('audio','a|'+D.numbers[n].es,'<strong>'+n+'</strong><span lang="es">'+D.numbers[n].es+'</span>'+ic('Volume2',17),'num-sample')).join('')}</div>`,'','numbers');
}
function grammarPage(){
 const ch=chapters[ui.gramChapter-1];
 return lead('Eine Regel, ein Beispiel und eine kurze Aufgabe pro Lektion.',quietToggle())+
 `<section class="course-grid grammar-grid">${chSelect(ch.id,'gram-chapter')}
 <div class="grammar-panel">
 <div class="panel gram-overview"><div class="eyebrow">Kapitel ${ch.id}</div><h2>${e(ch.title)}</h2>
 <div class="wrap-line">${launch('grammar:ch'+ch.id,'Alle vier Fragen')}${btn('start','read:ch'+ch.id,ic('BookText',16)+'Lesetraining','btn small secondary')}</div></div>
 <div class="panel rule-list">${ch.lessons.map((l,i)=>btn('rule',l.id,'<span class="number-dot">'+(i+1)+'</span><span class="row-copy"><b>'+e(l.rule.name)+'</b><small lang="es">'+e(l.rule.es)+'</small></span>'+ic(ui.s.done['grammar:'+l.id]?'CircleCheck':'ChevronRight',20),'rule-row')).join('')}</div>
 <div class="tip">${ic('Lightbulb')}<span>Im Lesetraining findest du kurze Texte aus dem Reisealltag. Du wählst die passende Antwort aus.</span></div>
 </div></section>`;
}
function ruleModal(id){
 const l=byLesson[id],g=l.rule;
 modal(g.name,`<p>${e(g.body)}</p><div class="example flex"><div class="flex1"><b lang="es">${e(g.es)}</b><p>${e(g.de)}</p></div>${play(g.es)}</div>
 <div class="wrap-line section-space">${launch('grammar:'+id,'Regel üben','btn primary flex1')}${btn('start','lesson:'+id,'Ganze Lektion','btn secondary')}</div>`);
}
function scenePage(){
 const s=ui.s,over=D.sceneDue(s).map(z=>z.id);
 const list=scenarios.filter(z=>ui.sceneMode==='all'||(ui.sceneMode==='repeat'?over.includes(z.id):z.level===ui.sceneMode));
 return lead('Hör zu und antworte auf Spanisch. Hilfen kannst du bei Bedarf einblenden.',quietToggle())+
 (D.live?.card()||'')+
 `<div class="split scene-controls">${tabs('scene-mode',[['all','Alle'],['Basis','Basis'],['Vertiefung','Vertiefung'],['repeat',ic('Repeat',16)+'Fällig · '+over.length],['Finale','Finale']],ui.sceneMode)}${btn('random','',''+ic('Shuffle',17)+'Zufällig','link','',''+(list.length?'':'disabled'))}</div>
 <div class="scenes">${list.map(sc=>{
  const key='scene:'+sc.id,r=s.pending[key],done=s.done[key];
  return `<button ${act('scene',sc.id)} class="scene-card panel">
  <div class="scene-img">${art(sc.image)}<span class="location">${ic('MapPin',14)} ${chapters[sc.chapter-1].place}</span>${r||done?pill(r?'Pausiert':over.includes(sc.id)?'Fällig':ic('Check',14)+'Geübt',r||over.includes(sc.id)?'gold':''):''}</div>
  <div class="scene-body"><div class="eyebrow">Kapitel ${sc.chapter} <i></i> ${sc.level}</div>
  <h3>${e(sc.title)}</h3><div class="split"><small>${r?'Schritt '+(r.at+1)+' von '+r.tasks.length:sc.turns.length+' Antworten'}</small>${ic('ArrowRight',18)}</div></div></button>`;
 }).join('')}</div>
 ${list.length?'':empty('MessagesSquare','Alle Gespräche sind aktuell','Schwierige Gespräche kommen früher zurück. Du kannst jedes Gespräch auch sofort noch einmal üben.',btn('scene-mode','all','Alle Gespräche','btn soft small'))}`;
}
function sceneModal(id,version=D.sceneVersion(ui.s,id)){
 D.stopPreview?.();
 const sc=D.sceneFor(id,version),key='scene:'+id;ui.sceneId=id;ui.alt=version;
 modal(sc.title,`<div class="modal-illustration">${art(sc.image)}</div>
 <div class="split spaced">${pill('Kapitel '+sc.chapter+' · '+sc.level)}<small>${sc.turns.length} Antworten · ca. ${Math.ceil(sc.turns.length/2)} Min.</small></div>
 ${ui.s.pending[key]?pill('Pausiert · Schritt '+(ui.s.pending[key].at+1)):''}
 <p class="scene-intro">${e(sc.intro)}</p>
 ${!ui.s.pending[key]&&ui.s.done[key]?btn('scene-change',id,ic('Shuffle',16)+(version?'Vertrauten Ablauf wählen':'Andere Situation üben'),'btn small soft'):''}
 ${ui.s.prefs.quiet?'<p class="footnote">Lies die Frage und wähle deine Antwort aus.</p>':
 '<div class="guided-note">'+ic('Mic',18)+'<div><b>Mit Rückmeldung zu jedem Satz</b><p>'+(ui.s.prefs.autoplay?'Nach dem Beispiel geht das Mikrofon an. Sprich nach und mach dann eine kurze Pause.':'Tippe auf „Antwort aufnehmen“ und sprich den Beispielsatz nach.')+'</p><small data-mic-route>'+e(D.mic.label())+'</small></div></div>'}
 <div class="split section-space">${quietToggle(true)}${btn('start',key,ic(ui.s.prefs.quiet?'BookOpen':'Mic',17)+(ui.s.prefs.quiet?(ui.s.pending[key]?'Fortsetzen':'Los geht’s'):'Mitsprechen'),'btn primary')}</div>
 <div class="wrap-line scene-extras">
 ${ui.s.prefs.quiet?'':btn('preview','',ic('Headphones',17)+'Beide Rollen anhören','btn soft small')}
 ${D.live?.sceneButton(id)||''}</div>`,'','scene');
 D.live?.check();
}
function reviewModal(){
 const today=D.day(),plan=D.reviewPlan(ui.s,today);
 const days=plan.map((group,i)=>{
   const label=group.date===today?'Heute':group.date===D.shift(today,1)?'Morgen':dateFmt(group.date,{weekday:'short',day:'numeric',month:'short'});
   const count=[group.cards.length?decl(group.cards.length,'Karte','Karten'):'',group.scenes.length?decl(group.scenes.length,'Gespräch','Gespräche'):''].filter(Boolean).join(' · ');
   return `<details class="review-group" ${i===0?'open':''}>
     <summary><b>${label}</b><span>${count}</span>${ic('ChevronDown',16)}</summary>
     ${group.scenes.map(sc=>btn('scene',sc.id,ic('MessagesSquare',17)+e(sc.title)+ic('ArrowRight',15),'link plan-talk')).join('')}
     ${group.cards.length?btn('plan-cards',group.date,ic('Layers',17)+(group.date===today?'Karten wiederholen':'Schon jetzt üben'),'btn small soft full'):''}
     ${group.cards.map(c=>'<div class="review-row"><div><b lang="es">'+e(c.es)+'</b><small>'+e(c.de)+'</small></div>'+play(c.es)+'</div>').join('')}
   </details>`;
 }).join('');
 modal('Wiederholungsplan',`<p>Bei sicheren Antworten wächst der Abstand von einem Tag auf 3, 7, 14, 30 und schließlich 60 Tage. Unsichere Karten kommen früher wieder. Versäumte Karten bleiben für heute vorgemerkt.</p>
   ${days||empty('CalendarDays','Dein Plan entsteht beim Lernen.','Nach den ersten Karten und Gesprächen siehst du hier deine nächsten Termine.',inline('nav','home','Zum Start'))}
   <p class="footnote">Gespräche wiederholst du nach 1, 3 oder 7 Tagen. Der Zahlentrainer plant eigene Wiederholungen.</p>`,'','review');
}
const metrics={ms:'Lernzeit',growth:'Wortschatz',answers:'Antworten',spoken:'Gesprochen',new:'Neue Karten'};
function progressPage(){
 const s=ui.s,st=D.stats(s), activities=D.dates(ui.range),study=activities.filter(k=>D.daily(s,k).steps>0);
 const total=key=>activities.reduce((n,k)=>n+D.daily(s,k)[key],0),value=total('answers')?Math.round(total('good')/total('answers')*100)+' %':'–';
 return lead('Deine Übungszeit und deine Fortschritte im Reisekurs.',btn('backup','',ic('Download',16)+'Lernstand sichern','btn secondary small'))+
 `<div class="stat-grid">${[['BookOpen',st.lessons+' / '+lessons.length,'Lektionen'],['Layers',st.seen+' / '+cards.length,'Karten gesehen'],['MessagesSquare',st.scenes+' / '+scenarios.length,'Gespräche'],['Clock',time(st.ms),'Lernzeit gesamt']].map(([icon,no,desc])=>`<div class="panel stat"><div class="stat-icon">${ic(icon,20)}</div><div><b>${no}</b><small>${desc}</small></div></div>`).join('')}</div>
 <section class="panel large-stats">
 <div class="split"><h2>Dein Verlauf</h2><select id="range" aria-label="Zeitraum">${[7,14,30].map(n=>'<option value="'+n+'"'+(n===ui.range?' selected':'')+'>Letzte '+n+' Tage</option>').join('')}</select></div>
 ${tabs('metric',Object.entries(D.live||Object.values(s.days).some(d=>d.live)?{...metrics,live:'KI-Livechat'}:metrics),ui.metric)}${chart()}
 <div class="facts"><span><strong>${study.length}</strong> ${study.length===1?'Lerntag':'Lerntage'}</span><span><strong>${value}</strong> sicher beantwortet</span><span><strong>${total('spoken')}</strong> gesprochen</span></div>
 <p class="footnote">${ui.metric==='live'?'Hier zählen deine abgeschickten Antworten im KI-Gespräch. Die Wartezeit auf die KI zählt nicht zur Lernzeit.':ui.metric==='growth'?'Die Kurve zeigt, wie viele verschiedene Karten du bis zum jeweiligen Tag gesehen hast. Jede Karte zählt nur einmal.':'„Sicher“ umfasst richtige Antworten und deine Selbsteinschätzung. „Gesprochen“ zählt Aufgaben mit Aufnahme oder bestätigtem Sprechen.'} Wähle einen Tag für die Details.</p>
 </section>
 <div class="progress-duo">
 <section class="panel padded"><div class="panel-head"><h2>Wortschatz</h2>${inline('nav','words','Üben')}</div>
 <div class="word-stat"><b>${st.stable}</b><span>von ${cards.length} Karten gefestigt</span></div>
 ${progress(st.stable/cards.length*100)}
 <p class="footnote">Eine Karte gilt nach drei erfolgreichen Lerntagen als gefestigt. Lernkarten aus dem Zahlentrainer zählen separat.</p>
 <div class="split spaced review-actions">${btn('plan','',ic('CalendarDays',17)+'Wiederholungsplan','link')}${st.due?launch('cards:today',st.due+' fällig','btn soft small'):'<span>Keine Karten fällig</span>'}</div>
 </section>
 <section class="panel padded"><div class="panel-head"><h2>Dein Tagesziel</h2>${inline('goal','','Ändern')}</div>
 <div class="goal-body">${ring(D.daily(s).ms/(s.prefs.goal*600),70)}<div><b>${time(D.daily(s).ms)}</b><p>von ${s.prefs.goal} Minuten heute</p></div></div>
 <p class="footnote">Gezählt wird die aktive Zeit in Übungen. Pausen und die Zeit in den Menüs bleiben außen vor.</p></section>
 </div>
 ${D.coaching?.profile()||''}
 ${subtitle('Letzte Runden')}${s.recent.length?`<div class="panel list">${s.recent.slice(0,8).map(x=>`<div class="row history-row">${ic('CircleCheck',20)}<div class="row-copy"><b>${e(D.nameFor(x.key))}</b><small>${dateFmt(x.date)} · ${time(x.ms)}</small></div>${x.total?pill(x.good+'/'+x.total+' sicher',x.good/x.total<.7?'gold':''):pill(x.key.startsWith('live:')?(x.live||x.spoken||1)+' im Chat':x.key.startsWith('echo:')?x.spoken+' gesprochen':'Gezählt','gray')}</div>`).join('')}</div>`:empty('History','Hier erscheinen deine abgeschlossenen Runden.','Schon nach der ersten Übung siehst du, wie lange du gelernt hast.',inline('nav','home','Zum Start'))}
 ${pausedList()}`;
}
function goalModal(){
 modal('Dein Tagesziel',`<p>Wie viele Minuten möchtest du an einem Lerntag üben?</p>${tabs('set-goal',[3,5,10,15].map(n=>[n,n+' Min.']),ui.s.prefs.goal,'tabs equal')}<p class="footnote">Eine Lektion dauert ungefähr drei bis fünf Minuten. Eine Pause kostet dich keinen Lernfortschritt.</p>
 ${btn('close','','Fertig','btn primary full section-space')}`,'','goal');
}
function changeName(){
 const name=D.device.nickname();
 modal('Anzeigename',`<label class="name-field" for="display-name"><b>Wie soll Dilo dich begrüßen?</b>
 <input id="display-name" value="${e(name)}" maxlength="18" placeholder="z. B. María" autocomplete="off" spellcheck="false" aria-describedby="name-hint name-error" enterkeyhint="done"></label>
 <p class="footnote" id="name-hint">Optional, bis zu 18 Zeichen. Der Name bleibt in diesem Browser. Das Feld leeren, um ihn zu entfernen. Die Rollen im Kurs behalten ihre Beispielnamen.</p>
 <p id="name-error" role="alert"></p>
 <div class="wrap-line section-space">${btn('save-name','','Speichern','btn primary')}${btn('settings','','Abbrechen','btn secondary')}</div>`,'','name');
 const input=D.$('#display-name');
 input.focus();
 input.addEventListener('keydown',evt=>{
   if(evt.key==='Enter'&&!evt.isComposing){evt.preventDefault();D.$('[data-act="save-name"]').click()}
 });
}
function settings(){
 const p=ui.s.prefs;
 modal('Einstellungen',`<div class="preferences">
 <div class="pref"><b>Tagesziel</b>${tabs('set-goal',[3,5,10,15].map(n=>[n,n+' Min.']),p.goal,'tabs equal')}</div>
 <div class="pref"><b>Karten pro kurzer Übung</b>${tabs('set-size',[3,5,10].map(n=>[n,n+' Karten']),p.size,'tabs equal')}</div>
 <div class="pref"><b>Sprechtempo</b>${tabs('set-speed',[.75,.85,1,1.1].map(n=>[n,String(n).replace('.',',')+'×']),p.speed,'tabs equal')}</div>
 <div class="pref split"><b>Leise üben</b>${btn('quiet','',`<i class="toggle"></i>`,'quiet-toggle'+(p.quiet?' on':''),'Leise üben','role="switch" aria-checked="'+p.quiet+'"')}</div>
 <div class="pref split"><b>Automatisch vorspielen</b>${btn('autoplay','',`<i class="toggle"></i>`,'quiet-toggle'+(p.autoplay?' on':''),'Automatisch vorspielen','role="switch" aria-checked="'+p.autoplay+'"')}</div>
 ${D.mic.panel()}
 ${D.cloud?.settings()||''}
 ${!D.cloud||D.cloud.nameKey?'<div class="pref split"><b>Anzeigename</b>'+btn('display-name','',D.device.nickname()?'Ändern':'Festlegen','btn secondary small')+'</div>':''}
 <div class="pref"><b>Lernstand</b><p class="footnote">${D.cloud?'Die Sicherung enthält deinen Lernstand und die Statistik. Gesprächsinhalte und Aufnahmen bleiben draußen.':'Dilo speichert automatisch in diesem Browser. Sichere deinen Stand vor einem Browserwechsel oder dem Löschen der Browserdaten.'}</p>
 <div class="wrap-line section-space">${btn('backup','',ic('Download',16)+'Sichern','btn secondary small')}${btn('restore','',ic('Upload',16)+'Einlesen','btn secondary small')}${btn('report','',ic('FileText',16)+'Lernbericht','btn secondary small')}</div>${D.folder.controls()}</div>
 ${document.getElementById('dilo-credits')?'<details class="credits"><summary>Quellen und Lizenzen</summary><pre>'+e(document.getElementById('dilo-credits').textContent)+'</pre></details>':''}</div>
 ${btn('close','','Fertig','btn primary full section-space')}`,'wide','settings');
 D.mic.initPanel();
}
Object.assign(D,{lead,tabs,launch,pathPage,wordsPage,wordList,wordPool,cardModal,numberModal,grammarPage,ruleModal,scenePage,sceneModal,progressPage,reviewModal,settings,changeName,goalModal});
})(Dilo);
