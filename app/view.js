(function(D){
'use strict';
const app=document.getElementById('app'),dialog=document.getElementById('dialog');
const ui=D.ui={s:D.fresh(),page:'home',chapter:1,gramChapter:1,sub:'all',search:'',wordCh:0,sceneMode:'all',range:7,metric:'ms',run:null,last:null,banner:'',modal:null,saved:false,showDay:null};
const $=q=>document.querySelector(q);
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ic=(name,size=20,cls='')=>D.cloud&&['ArrowRight','ChevronRight','ChevronLeft'].includes(name)?'':`<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D.icons[name]||D.icons.Circle}</svg>`;
const act=(a,v='',label='')=>`data-act="${a}" data-v="${e(v)}"${label?' aria-label="'+e(label)+'" title="'+e(label)+'"':''}`;
const btn=(a,v,html,cls='btn',label='',extra='')=>`<button type="button" class="${cls}" ${act(a,v,label)} ${extra}>${html}</button>`;
const ib=(a,v,icon,label,cls='iconbtn',size=20)=>btn(a,v,ic(D.cloud?({ArrowRight:'BookOpen',ChevronLeft:'SkipBack',ChevronRight:'SkipForward'}[icon]||icon):icon,size),cls,label);
const es=t=>`<span lang="es">${e(t)}</span>`;
const art=(n,cls='')=>`<img draggable="false" class="art ${cls}" src="${D.asset('assets/'+(typeof n==='number'?'viaje-'+n:n)+'.webp')}" alt="">`;
const mark=id=>btn('mark',id,ic('Bookmark',19,D.ui.s.marks.includes(id)?'filled':''),'iconbtn mark'+(D.ui.s.marks.includes(id)?' marked':''),D.ui.s.marks.includes(id)?'Von der Merkliste entfernen':'Auf die Merkliste');
const play=(text,role='a',cls='audio-btn',label='Anhören',size=20)=>btn('audio',role+'|'+text,ic('Volume2',size),cls,label+' · '+text);
const pill=(v,cls='')=>`<span class="pill ${cls}">${v}</span>`;
const inline=(a,v,label)=>btn(a,v,label+ic('ArrowRight',17),'link');
const progress=(p,cls='')=>`<div class="track ${cls}" role="progressbar" aria-valuenow="${Math.max(0,Math.min(100,Math.round(p)))}" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.max(0,Math.min(100,p))}%"></span></div>`;
const ring=(p,size=24)=>`<svg width="${size}" height="${size}" class="ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" stroke="#dfebe7" fill="none" stroke-width="5"/><circle cx="20" cy="20" r="16" stroke="currentColor" fill="none" stroke-width="5" pathLength="100" stroke-dasharray="${Math.min(100,p)} 100" transform="rotate(-90 20 20)" stroke-linecap="round"/>${p>=100?'<path d="m13 20 5 5 9-10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3"/>':''}</svg>`;
const dateFmt=(date,opts={day:'numeric',month:'short'})=>D.dateOf(date).toLocaleDateString('de-DE',opts);
const time=ms=>ms<60000?Math.floor(ms/1000)+' Sek.':ms<3600000?Math.floor(ms/60000)+' Min.':Math.floor(ms/3600000)+' Std. '+Math.floor(ms/60000)%60+' Min.';
const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
const decl=(n,one,many)=>n+' '+(n===1?one:many);
const starburst=`<svg class="sun-doodle" viewBox="0 0 52 50" fill="none" aria-hidden="true"><circle cx="26" cy="25" r="12" fill="#ffb632"/><g stroke="#ff9d1c" stroke-width="3.1" stroke-linecap="round"><path d="m25.4 3 .3 5.2m1 34 .2 4.7M4 26.4l5.5-.3m33-1.6 5.6-.4M10.8 9.5l4.3 4.3M37.7 37l4 4.4m-31.6-.6 3.9-4m23.7-24.2 3.6-4.1"/></g><path fill="#ffbd36" d="M37 18q-5-8-15-5c-10 3-10 18-3 22 9 6 22-1 18-17"/></svg>`;
const flag=`<svg class="flag" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#e94a42"/><path fill="#ffce39" d="M1.61 6h20.78a12 12 0 0 1 0 12H1.61a12 12 0 0 1 0-12Z"/><rect x="6" y="10" width="4.3" height="5" rx="1" fill="#cc4b39"/><path stroke="#fff1d2" stroke-width=".8" d="M8 10v4m-3-4v4m6-4v4M6.5 12h3"/><path fill="#c94c30" d="M5.5 8h5L9 9.5H7Z"/></svg>`;
const flame=`<svg width="22" height="24" viewBox="0 0 24 26" aria-hidden="true"><path fill="#ff782d" d="M12.1 1c.9 6.7-6.3 8-5.8 13.1-1.4-1-2.2-2.6-2-4.1C-2.1 21.3 7 25 12 25 23.8 25 24.9 12.9 17.8 7c.4 2.4-.2 3.1-1.3 3.7C17.9 5.4 14.4 2.1 12.1 1Z"/><path fill="#ffbf35" d="M12.3 12c.5 3.8-4.6 5.3-4.6 8.5 0 2.7 2.1 4.5 4.6 4.5 6.3-.1 6-7.8 0-13Z"/></svg>`;
const pages=[['home','House','Heute'],['path','Route','Lernpfad'],['words','Layers','Vokabeln'],['grammar','BookOpen','Grammatik'],['scenes','MessagesSquare','Gespräche'],['progress','ChartNoAxesCombined','Fortschritt']];
const brand=`<span class="brand"><img src="${D.asset('assets/mark.svg')}" width="44" height="44" alt="">Dilo</span>`;
function shell(main){
 const s=ui.s,st=D.stats(s),d=D.daily(s),g=s.prefs.goal;
 const name=D.device.nickname(),initial=Array.from(name)[0]?.toLocaleUpperCase('de')||'D';
 return `<a class="skip" href="#content">Zum Inhalt</a>
 <div class="mobile-top">${btn('nav','home',brand,'brand-link','Dilo – Heute')}${D.cloud?.chip()||''}${ib('settings','','Settings','Einstellungen')}</div>
 <aside class="sidebar">
   ${btn('nav','home',brand,'brand-link','Dilo – Heute')}
   <nav aria-label="Hauptnavigation">${pages.map(([key,icon,title])=>btn('nav',key,ic(icon,21)+(D.cloud?.nav(key,title)||'<span>'+title+'</span>')+(key==='words'&&st.due?'<b class="badge">'+st.due+'</b>':''),'nav-item'+(ui.page===key?' active':''),D.cloud?title:'',ui.page===key?'aria-current="page"':'')).join('')}</nav>
   <div class="side-foot">
     ${D.cloud?.chip()||''}
     ${btn('settings','',ic('Settings',21)+'Einstellungen','nav-item')}
     <div class="profile"><span class="avatar">${e(initial)}${flag}</span><div><b>${e(name||'Mein Kurs')}</b><small>Reisespanisch</small></div></div>
   </div>
 </aside>
 <main id="content" class="content" tabindex="-1"><div class="wrap">
 <header class="topline">
   <h1>${ui.page==='home'?'<span class="welcome" lang="es">¡Hola'+(name?', '+e(name):'')+'!</span> '+starburst:pages.find(x=>x[0]===ui.page)[2]}</h1>
   <div class="top-stats">${btn('nav','progress',flame+'<span>'+decl(st.streak,'Tag','Tage')+'</span>','summary-btn','Lernserie anzeigen')}
   <i></i>${btn('goal','',ring(d.ms/(g*600),23)+'<span>'+Math.floor(d.ms/60000)+' / '+g+' Min.</span>','summary-btn','Tagesziel anpassen')}</div>
 </header>
 ${ui.banner?'<div class="warning">'+ic('CircleAlert')+e(ui.banner)+'</div>':''}
 ${D.folder.alertBox()}
 ${main}
 </div></main>`;
}
function quietToggle(compact=false){
 const on=ui.s.prefs.quiet;
 return btn('quiet','',ic(on?'VolumeX':'Volume2',17)+'<span>Leise üben</span><i class="toggle"></i>','quiet-toggle'+(compact?' compact':'')+(on?' on':''),'','role="switch" aria-checked="'+on+'" title="Ohne Ton und ohne Sprechen üben"');
}
function routeChip(key){
 const [mode,id]=key.split(':');let label='';
 if(mode==='lesson'){const l=D.byLesson[id];label='Kapitel '+l.chapter+' <i></i> Lektion '+l.number}
 else if(mode==='scene'){const sc=D.byScene[id];label='Kapitel '+sc.chapter+' <i></i> '+(id==='final'?'Finale':'Gespräch')}
 else label='Deine Übung';
 return label;
}
function hero(){
 const s=ui.s,p=D.newest(s),key=p?.key||D.next(s)||'cards:smart', [mode,id]=key.split(':');
 const l=mode==='lesson'?D.byLesson[id]:null, sc=mode==='scene'?D.sceneFor(id,D.sceneVersion(s,id)):null, done=!p&&!D.next(s);
 const title=done?'Im Gespräch bleiben':D.nameFor(key);
 const intro=p?'Schritt '+(p.at+1)+' von '+p.tasks.length+' · Mach genau da weiter, wo du aufgehört hast.':
    done?'Festige deine Reisewörter in einer kurzen Runde.':l?l.intro:sc?.intro;
 return `<section class="hero">
   <div class="hero-copy"><div class="eyebrow">${done?'Lernpfad geschafft':routeChip(key)}</div>
   <h2 class="${title.length>20?'long':''}">${e(title)}</h2>
   <p>${e(intro)}</p>
   <div class="hero-actions">${btn('start',key,ic('Play',17,'filled')+(p?'Weiterlernen':done?'Wiederholen':l?'Lektion starten':'Gespräch starten'),'btn primary hero-go')}<span>${ic('Clock',16)}${p?'ca. '+Math.max(1,Math.ceil((p.tasks.length-p.at)*.27)):l?'4':sc?'3':'2'} Min.</span></div>
   </div>
 </section>`;
}
function quick(){
 const s=ui.s,nd=D.due(s).length,n=s.prefs.size,on=s.prefs.quiet;
 const items=[
  ['cards','Vokabeln',nd?nd+' fällig':n+' Lernkarten',nd?'cards:today':'cards:smart'],
  ['talk',on?'Dialog üben':'Sprechen',on?'Antwort wählen':'Kurzer Dialog','short-dialog'],
  ['listen',on?'Lesetraining':'Hörtraining',on?'4 kurze Texte':n+' Hörfragen',on?'read:ch'+D.nextLesson(s).chapter:'listen:smart']
 ];
 return `<section class="quick"><div class="section-head"><h2>Schnell üben</h2>${quietToggle()}</div>
 <div class="shortcuts">${items.map(([a,t,m,id])=>btn(id==='short-dialog'?'short':'start',id,art(a)+'<span><b>'+t+'</b><small>'+m+'</small></span>'+ic('ChevronRight',20),'shortcut shortcut-'+a)).join('')}</div></section>`;
}
function chart(home=false){
 const s=ui.s,n=home?7:ui.range,metric=home?'ms':ui.metric;
 const days=D.dates(n),rows=days.map(k=>D.daily(s,k));
 const growth=metric==='growth';
 const units={ms:'Min.',growth:'Karten bis dahin',answers:'Antworten',spoken:'gesprochen',new:'neue Karten',live:'im KI-Chat'};
 const v=rows.map((d,i)=>growth?D.seenBy(s,days[i]):(d[metric]||0)/(metric==='ms'?60000:1));
 const highest=Math.max(metric==='ms'?s.prefs.goal:4,...v);
 const top=highest<=5?5:highest<=10?10:Math.ceil(highest/5)*5;
 const labels=[5,4,3,2,1,0].map(x=>top*x/5);
 const total=v.reduce((a,b)=>a+b,0),selected=home?null:ui.showDay;
 const current=selected&&days.includes(selected)?D.daily(s,selected):null;
 const value=growth?decl(v.at(-1),'Lernkarte','Lernkarten'):metric==='ms'&&total>0&&total<1?time(total*60000):(metric==='ms'?Math.floor(total):total)+' '+units[metric];
 const growthPoints=v.map((count,i)=>[(i+.5)*1000/n,200-count*200/top]);
 const poly=growthPoints.map(x=>x.join(',')).join(' ');
 const delta=v.at(-1)-D.seenBy(s,D.shift(days[0],-1));
 return `<div class="chart ${home?'home-chart':'big-chart'}">
  <div class="chart-summary"><b>${value}</b><span>${growth?'+'+delta+' ':''}in ${n} Tagen</span></div>
  <div class="plot ${n>14?'dense':''} ${growth?'growth':''}" aria-label="Diagramm für ${n} Tage">
   <div aria-hidden="true" class="gridlines">${labels.map(l=>'<div><span>'+l+'</span></div>').join('')}</div>
   ${growth?`<svg class="curve" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="tint" x1="0%" x2="0%" y1="0%" y2="100%"><stop offset="0" stop-color="#35b995" stop-opacity=".25"/><stop offset="1" stop-color="#35b995" stop-opacity=".03"/></linearGradient></defs>
    <polygon points="${growthPoints[0][0]},200 ${poly} ${growthPoints.at(-1)[0]},200" fill="url(#tint)"/>
    <polyline points="${poly}" fill="none" stroke="#087866" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
   </svg>`:''}
   <div class="columns">${days.map((k,i)=>{
     const short=dateFmt(k,{weekday:'short'}).replace('.',''), dt=dateFmt(k,{weekday:'short',day:'numeric',month:'short'});
     const desc=metric==='ms'?(rows[i].ms?time(rows[i].ms):'0 Min.'):v[i]+' '+units[metric];
     const label=n===7?short:n===14?D.dateOf(k).getDate():i%5===0||i===n-1?dateFmt(k,{day:'2-digit',month:'2-digit'}):'';
     return btn('inspect-date',k,`<span class="meter" style="--pct:${v[i]*100/top}%"><i></i></span><span class="axis">${label}</span><span class="chart-tooltip">${dt} · ${desc}</span>`,
      'column'+(i===n-1?' today':'')+(selected===k?' chosen':'')+(v[i]?' has-value':''),'','aria-label="'+e(dt+' · '+desc)+'"');
   }).join('')}</div>
  </div>
  ${current?`<div class="day-detail"><b>${dateFmt(selected,{weekday:'long',day:'numeric',month:'long'})}</b>${growth?'<span>'+D.seenBy(s,selected)+' insgesamt</span><span>+'+current.new+' neu</span>':'<span>'+time(current.ms)+'</span><span>'+decl(current.answers,'Antwort','Antworten')+'</span><span>'+current.spoken+' gesprochen</span>'+(current.live?'<span>'+current.live+' im KI-Chat</span>':'')+'<span>'+current.new+' neu</span>'}${ib('close-day','','X','Tag ausblenden','iconbtn',16)}</div>`:''}
 </div>`;
}
function dailyCard(){
 const s=ui.s;
 const dd=D.dateOf(D.day());
 const k=Math.floor(Date.UTC(dd.getFullYear(),dd.getMonth(),dd.getDate())/86400000);
 const choice=D.startPhrases[(k+11)%D.startPhrases.length];
 return `<section class="panel daily-card"><div class="panel-head"><h2>Satz des Tages</h2>${mark(choice.card)}</div>
 <div class="daily-phrase">${es(choice.es)}</div><p>${e(choice.de)}</p>
 <div class="daily-bottom">${btn('audio','a|'+choice.es,ic('Volume2',17)+'Anhören','btn soft small')}${ib('card',choice.card,'ArrowRight','Lernkarte ansehen','iconbtn bordered',17)}</div>
 ${art('cafe')}</section>`;
}
function home(){
 const s=ui.s,overdue=D.sceneDue(s)[0];
 return hero()+(D.live?.card()||'')+quick()+`<div class="home-bottom"><section class="panel learning-time">
 <div class="panel-head"><h2>Deine Lernzeit</h2>${inline('nav','progress','Fortschritt')}</div>
 ${chart(true)}</section>${dailyCard()}</div>`+
 (overdue?btn('start','scene:'+overdue.id,ic('Repeat',19)+'<span>Zum Wiederholen · '+e(overdue.title)+'</span>'+ic('ChevronRight'),'notice-row'):'')+
 (Object.keys(s.pending).length>1?pausedList(true):'');
}
function pausedList(skipFirst=false){
 const paused=Object.values(ui.s.pending).sort((a,b)=>b.updated-a.updated).slice(skipFirst?1:0);
 if(!paused.length)return '';
 return `<section class="paused"><h2>${skipFirst?'Weitere offene Übungen':'Offene Übungen'}</h2><div class="list panel">${paused.map(r=>`<div class="row"><button ${act('start',r.key)}>${ic('CirclePlay',21)} <span class="row-copy"><b>${e(D.nameFor(r.key))}</b><small>Schritt ${r.at+1} von ${r.tasks.length}</small></span>${ic('ChevronRight',18)}</button>${ib('discard',r.key,'X','Runde verwerfen','iconbtn',17)}</div>`).join('')}</div></section>`
}
const empty=(icon,title,sub,action='')=>`<div class="empty">${ic(icon,32)}<strong>${e(title)}</strong><p>${e(sub)}</p>${action}</div>`;
function toast(text,ms=3200){
 const el=$('#notice');el.textContent=text;el.classList.add('visible');
 clearTimeout(ui.toastTimer);ui.toastTimer=setTimeout(()=>el.classList.remove('visible'),ms);
}
function modal(title,body,cls='',mode='normal'){
 D.mic?.discardTest();
 if(!dialog.open){ui.focusBefore=document.activeElement;dialog.showModal()}
 dialog.className=cls;ui.modal=mode;
 dialog.innerHTML=`<div class="modal-head"><h2 id="modal-heading">${e(title)}</h2>${ib('close','','X','Schließen')}</div><div class="modal-body">${body}</div>`;
 dialog.scrollTop=0;dialog.querySelector('button')?.focus({preventScroll:true});
}
function close(){
 D.mic?.discardTest();
 D.live?.onClose();
 D.stopPreview?.();
 if(!dialog.open)return;
 dialog.close(); ui.modal=null;dialog.innerHTML='';
 if(ui.focusBefore?.isConnected)ui.focusBefore.focus({preventScroll:true});
}
Object.assign(D,{app,dialog,$,e,ic,act,btn,ib,es,art,mark,play,pill,inline,progress,ring,dateFmt,time,clock,decl,flag,pages,brand,shell,quietToggle,routeChip,chart,home,pausedList,empty,toast,modal,close});
})(Dilo);
