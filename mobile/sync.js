/* Per-account local journal + optimistic D1 revisions. Never upload anonymous device data. */
(function(D){
'use strict';
const {ui,device,e,ic,btn,modal,toast}=D;
D.icons.SkipBack='<g transform="translate(24 0) scale(-1 1)">'+D.icons.SkipForward+'</g>';
const ACCOUNT='dilo.signed.scope',PREFIX='dilo.cloud.1.',auth='/signin-with-chatgpt?return_to=%2Flernen%2F';
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const copy=v=>structuredClone(v);
let key='',me='',journal=null,storageOK=true,syncing=null,timer,waiting=false,closed=false,network='checking',clash=null;
let lastStored='',visibleTime=0,staged=null,again=false,blockedReason='',backed=false;
D.folder={active:false,alertBox:()=>'',controls:()=>''};
function read(key){try{return localStorage.getItem(key)}catch{storageOK=false;return null}}
function write(key,value){
 try{localStorage.setItem(key,value);return true}catch{storageOK=false;return false}
}
function validScope(v){return typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)}
function fresh(){
 return {rev:0,saved:0,base:D.fresh(),local:D.fresh(),dirty:false,send:null,receipts:[],epoch:'',baseEpoch:'',stamp:''};
}
function loadJournal(){
 lastStored=read(key)||'';
 if(!lastStored)return fresh();
 try{
   const j=JSON.parse(lastStored);
   D.restore(j.base);D.restore(j.local);
   if(!Number.isSafeInteger(j.rev)||!Array.isArray(j.receipts))throw Error();
   if(j.send)D.restore(j.send.snapshot);
   return j;
 }catch{
   if(!write(key+'.unreadable',lastStored)){blockedReason='Der lokale Lernstand ist beschädigt. Bitte sichere die Daten dieses Browsers.';device.blocked=true}
   ui.banner='Eine beschädigte Kopie deines Lernstands wurde beiseitegelegt.';
   return fresh();
 }
}
function persist(){
 if(!key||!journal||closed)return;
 journal.stamp=uid();
 const str=JSON.stringify(journal);
 if(write(key,str)){storageOK=true;lastStored=str}
 if(!storageOK)ui.banner='Auf diesem Gerät ist kein Speicher frei. Sichere deinen Lernstand in den Einstellungen.';
}
function blockOther(){
 closed=true;device.conflict=true;
 ui.banner='Der Lernstand hat sich in einem anderen Tab geändert. Öffne Dilo nur einmal und lade diese Seite neu.';
 D.toast(ui.banner,13000);refresh();
}
function checkTab(){
 if(!key||closed)return;
 const raw=read(key);
 if(!raw||raw===lastStored)return;
 if(ui.run||D.dialog.open||journal.dirty||syncing){blockOther();return}
 journal=loadJournal();
 ui.s=journal.local;D.render?.();refresh();
}
async function call(query='',data=null,options={}){
 const init={method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',
   headers:{Accept:'application/json'},signal:options.signal||AbortSignal.timeout(options.ms||11000)};
 if(data){
   init.headers['x-dilo-app']='1';init.headers['x-dilo-scope']=me;init.headers['content-type']='application/json';
   init.body=JSON.stringify(data);
   if(options.keepalive&&new Blob([init.body]).size<58000)init.keepalive=true;
 }
 const resp=await fetch('/api/dilo'+query,init);
 if(resp.status===401)throw Error('sign_in');
 let item;try{item=await resp.json()}catch{throw Error('network')}
 if(!resp.ok&&!(resp.status===409&&data?.op==='save'&&item.scope)){
   const error=Error(item.error||'network');error.status=resp.status;throw error;
 }
 if(item.scope&&me&&item.scope!==me)throw Error('account_changed');
 return item;
}
function status(){
 if(closed)return ['CircleAlert','Neu laden','error'];
 if(!storageOK)return ['CircleAlert','Speicher prüfen','error'];
 if(clash)return ['CircleAlert','Stand prüfen','error'];
 if(network==='auth')return ['Lock','Anmelden','error'];
 if(!navigator.onLine||network==='offline')return ['CloudOff',journal?.dirty?'Lokal gespeichert':'Offline','local'];
 if(network==='large')return ['CircleAlert','Sicherung nötig','error'];
 if(network==='checking'||syncing&&journal?.dirty)return ['RefreshCw','Abgleich …',''];
 if(journal?.dirty)return ['HardDrive','Auf dem Gerät','local'];
 return ['CheckCheck','Synchronisiert','ok'];
}
function chip(){
 const [icon,label,cls]=status();
 return btn('cloud-open','',ic(icon,18)+'<span>'+label+'</span>','cloud-chip '+cls,'Geräte und Offlinekurs · '+label);
}
function refresh(){
 const [icon,label,cls]=status();
 document.querySelectorAll('.cloud-chip').forEach(node=>{
   node.className='cloud-chip '+cls;
   node.setAttribute('aria-label','Geräte und Offlinekurs · '+label);
   node.innerHTML=ic(icon,18)+'<span>'+label+'</span>';
 });
 document.querySelectorAll('[data-cloud-info]').forEach(node=>{node.innerHTML=details()});
}
function detailTime(value){
 if(!value)return 'Noch keine Änderungen';
 return 'Letzter Abgleich am '+new Date(value).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})+' Uhr';
}
function desc(s){
 const t=D.stats(s),last=D.newest(s),when=s.updated?new Date(s.updated).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'medium'}):'';
 const where=last?D.nameFor(last.key)+' · Schritt '+(last.at+1)+' von '+last.tasks.length:s.recent[0]?D.nameFor(s.recent[0].key):'';
 return (where?'<b>'+e(where)+'</b><br>':'')+D.decl(t.lessons,'Lektion','Lektionen')+' · '+D.decl(t.seen,'Karte','Karten')+' · '+t.spoken+' gesprochen'+(when?'<br>'+e(when)+' Uhr':'');
}
function details(){
 const [icon,label]=status();
 if(closed)return '<p>'+e(ui.banner)+'</p>'+btn('cloud-reload','','Neu laden','btn secondary small');
 if(clash)return '<h3>Beide Geräte haben Änderungen</h3><p class="footnote">Dieselbe Übung wurde auf beiden Geräten geändert oder eine Sicherung wurde eingelesen. Wähle einen Stand für beide Geräte. Die andere Kopie kannst du vorher sichern.</p>'+
    [['device','Auf diesem Gerät',journal.local],['remote','Zuletzt synchronisiert',clash.snapshot]].map(([v,name,s])=>
     '<div class="cloud-pick"><b>'+name+'</b><p class="footnote">'+desc(s)+'</p><div class="wrap-line">'+btn('cloud-use',v,'Übernehmen','btn secondary small')+
     btn('cloud-backup',v,ic('Download',16)+'Sichern','btn soft small')+'</div></div>').join('');
 if(network==='auth')return '<p>Bitte melde dich erneut mit demselben ChatGPT-Konto an. Deine Änderungen bleiben bis dahin hier gespeichert.</p><a class="btn secondary small" href="'+auth+'">Anmelden</a>';
 return '<div class="cloud-row"><strong>'+ic(icon,19)+label+'</strong>'+btn('cloud-sync','',ic('RefreshCw',15)+'Abgleichen','btn secondary small','Jetzt abgleichen',syncing?'disabled':'')+'</div>'+
    '<p class="footnote">'+(network==='large'?'Die Daten sind zu groß für den Abgleich. Sichere sie über die Einstellungen.':journal?.dirty&&network==='offline'?'Deine Änderungen warten auf eine Internetverbindung.':detailTime(journal?.saved))+'</p>'+
    (backed?btn('cloud-backup','other',ic('Download',16)+'Vorherige Kopie sichern','btn soft small'):'');
}
function settings(){
 return '<div class="pref"><b>Handy und PC</b><div class="wrap-line section-space">'+chip()+btn('cloud-open','',ic('Smartphone',16)+'<span data-pack-link>'+D.pack.brief()+'</span>','btn secondary small')+'</div></div>';
}
function show(){
 modal('Geräte und Offlinekurs','<div class="cloud-settings"><section data-cloud-info>'+details()+'</section>'+
  '<section data-pack>'+D.pack.section()+'</section>'+
  '<section><h3>Auf dem zweiten Gerät</h3><p class="footnote">Öffne denselben Link in Chrome und melde dich mit deinem ChatGPT-Konto an. Dilo gleicht Lektionen, offene Übungen und deinen Gesprächsfortschritt automatisch ab. Die eigenständige Datei Dilo.html bleibt getrennt.</p>'+
  '<div class="cloud-address">'+btn('cloud-share','',ic('Copy',16)+'Link kopieren','btn secondary small')+btn('settings','',ic('Upload',16)+'Lernstand einlesen','btn soft small')+'</div></section>'+
  '<section><h3>Deine Daten</h3><p class="footnote">Dein Fortschritt liegt in diesem Browser und in deiner privaten Dilo-Datenbank. Die heruntergeladenen Übungen und die letzte Kopie bleiben auf dem Gerät. Verwende dafür ein eigenes Browserprofil.</p></section></div>','','cloud');
 D.pack.inspect().catch(()=>{});
}
function unpack(row){
 const state=copy(row.snapshot||D.fresh());
 const meta=state._sync??{};delete state._sync;
 D.restore(state);
 return {state,epoch:typeof meta.epoch==='string'?meta.epoch:'',receipts:Array.isArray(meta.receipts)?meta.receipts.slice(-96):[]};
}
function setBase(row,remote){
 journal.base=copy(remote.state);journal.saved=row.saved;journal.rev=row.rev;
 journal.baseEpoch=remote.epoch;journal.receipts=remote.receipts;
}
function applyRemote(row,initial=false){
 if(row.same)return;
 const remote=unpack(row),s=remote.state;
 if(row.rev<journal.rev){if(!row.snapshot)return;throw Error('revision')}
 if(row.rev===journal.rev&&journal.rev>0)return;
 if(journal.send&&remote.receipts.includes(journal.send.change)){
   const flight=journal.send;
   journal.base=flight.snapshot;journal.baseEpoch=flight.epoch;
   journal.dirty=journal.local.updated!==flight.snapshot.updated;
 }
 journal.send=null;
 if(!row.rev&&journal.dirty)return;
 if(journal.dirty){
   try{
     if(remote.epoch!==journal.baseEpoch||journal.epoch!==journal.baseEpoch)throw Error('choice');
     const merged=D.merge(journal.base,journal.local,s);
     if(ui.run)merged.pending[ui.run.key]=ui.run;
     journal.local=merged;
   }catch{
     clash={...row,snapshot:s,remote};
     if(!initial)D.toast('Beide Geräte haben Änderungen. Öffne „Stand prüfen“ für den Abgleich.',6500);
     persist();return;
   }
 }else{
   if(!initial&&ui.run){staged=row;return}
   journal.local=copy(s);journal.epoch=remote.epoch;
 }
 setBase(row,remote);persist();
 if(!initial){ui.s=journal.local;if(!ui.run&&!ui.last&&!D.dialog.open&&document.activeElement?.id!=='search')D.render?.()}
}
function failed(error){
 if(['sign_in','account_changed'].includes(error.message)||[401,403].includes(error.status))network='auth';
 else if(error.status===413)network='large';
 else network='offline';
}
async function load(){
 let row=null;
 if(navigator.onLine){
   try{row=await call('',null,{ms:6500});network='ok'}catch(err){failed(err)}
 }else network='offline';
 me=row?.scope||((network!=='auth'&&read(ACCOUNT))||'');
 if(!validScope(me)){
   me='';blockedReason=network==='auth'?'Melde dich an, um deinen persönlichen Kurs zu öffnen.':'Öffne Dilo das erste Mal mit Internetverbindung, damit der Lernstand diesem Gerät zugeordnet wird.';
   device.blocked=true;
   return D.fresh();
 }
 key=PREFIX+me;write(ACCOUNT,me);journal=loadJournal();backed=Boolean(read(key+'.other'));
 if(row&&row.rev){
   try{applyRemote(row,true)}catch{network='offline';blockedReason='Der synchronisierte Lernstand konnte nicht gelesen werden. Der vorige Stand bleibt erhalten.';device.blocked=true}
 }
 persist();
 return journal.local;
}
function save(){
 if(device.blocked||device.conflict||!journal||closed)return;
 if(read(key)!==lastStored&&storageOK){blockOther();return}
 ui.s.updated=Math.max(Date.now(),ui.s.updated+1);
 journal.local=ui.s;journal.dirty=true;persist();refresh();
 clearTimeout(timer);timer=setTimeout(()=>sync(),320);
}
async function runSync(foreground,leaving){
 if(!me||device.blocked||closed||clash)return;
 if(!navigator.onLine){network='offline';return}
 if(!journal.dirty){
   if(ui.run||(!foreground&&(D.dialog.open||ui.last)))return;
   const update=await call('?rev='+journal.rev);
   if(closed)return;
   network='ok';applyRemote(update);
   if(!journal.dirty)return;
 }
 for(let step=0;step<4;step++){
   if(!journal.dirty||closed||clash)return;
   const flight=journal.send??={change:uid(),snapshot:copy(journal.local),epoch:journal.epoch,rev:journal.rev};
   persist();
   const receipts=[...journal.receipts.slice(-95),flight.change];
   const state={...flight.snapshot,_sync:{epoch:flight.epoch,receipts}};
   const row=await call('',{op:'save',rev:flight.rev,change:flight.change,snapshot:state},{keepalive:leaving});
   if(closed)return;
   network='ok';
   if(row.change===flight.change){
     setBase(row,{state:flight.snapshot,epoch:flight.epoch,receipts});
     journal.send=null;journal.dirty=journal.local.updated!==flight.snapshot.updated;
     persist();
   }else applyRemote(row);
   if(leaving)return;
 }
}
function sync(foreground=false,leaving=false){
 if(syncing){if(journal?.dirty)again=true;return syncing}
 syncing=runSync(foreground,leaving).catch(failed).finally(()=>{
   syncing=null;refresh();
   if(again){again=false;if(journal?.dirty&&network==='ok')sync()}
 });
 refresh();return syncing;
}
function beforeImport(){
 if(!journal||closed||clash||device.blocked){toast('Bitte schließe zuerst den Geräteabgleich ab.');return false}
 backed=write(key+'.other',JSON.stringify(ui.s));
 journal.epoch=uid();return true;
}
function start(){
 D.pack.start();
 if(blockedReason){
   D.app.innerHTML='<main class="cloud-sign"><img src="assets/mark.svg" width="56" alt=""><h1>Dilo</h1><p>'+e(blockedReason)+'</p>'+
    (network==='auth'?'<a class="btn primary" href="'+auth+'">Mit ChatGPT anmelden</a>':btn('cloud-reload','','Erneut versuchen','btn primary'))+
    (journal?btn('backup','','Lokale Kopie sichern','btn secondary'):'')+'</main>';return;
 }
 if(journal.dirty)sync();
 window.addEventListener('storage',evt=>{if(evt.key===key)checkTab()});
 window.addEventListener('online',()=>{network='checking';sync(true)});
 window.addEventListener('offline',()=>{network='offline';refresh()});
 function returnToApp(){if(document.hidden||Date.now()-visibleTime<1200)return;visibleTime=Date.now();checkTab();sync(true)}
 window.addEventListener('focus',returnToApp);
 window.addEventListener('pageshow',ev=>{if(ev.persisted)returnToApp()});
 const flush=()=>{if(journal.dirty)sync(false,true)};
 window.addEventListener('pagehide',flush);
 document.addEventListener('visibilitychange',()=>document.hidden?flush():returnToApp());
 setInterval(()=>{if(!document.hidden&&!closed&&(network!=='large'||!journal.dirty))sync()},14000);
}
function exportCopy(data){
 const link=document.createElement('a');link.download='Dilo-Sicherung-'+D.day()+'.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),8000);
}
async function handle(a,v){
 if(a==='cloud-open'){show();return}
 if(a==='cloud-sync'){await sync(true);if(!clash)toast(status()[1]);return}
 if(a==='cloud-pack'){await D.pack.download();return}
 if(a==='cloud-install'){await D.pack.install();return}
 if(a==='cloud-update'){D.pack.update();return}
 if(a==='cloud-share'){
   const url=location.origin+'/lernen/';
   try{await navigator.clipboard.writeText(url);toast('Link kopiert. Öffne ihn auf deinem zweiten Gerät.')}
   catch{modal('Dein Dilo-Link','<p class="cloud-url">'+e(url)+'</p>')}
   return;
 }
 if(a==='cloud-reload'){location.reload();return}
 if(a==='cloud-backup'){
   const data=v==='other'?read(key+'.other'):v==='device'?journal.local:clash?.snapshot;
   if(data)exportCopy(D.restore(data));
   return;
 }
 if(a==='cloud-use'&&clash){
   const keep=v==='device',other=keep?clash.snapshot:journal.local;
   if(!write(key+'.other',JSON.stringify(other))){toast('Bitte sichere zuerst beide Stände. Auf dem Gerät fehlt Speicher.');return}
   backed=true;setBase(clash,clash.remote);
   if(!keep)journal.local=copy(clash.snapshot);
   journal.epoch=keep?uid():clash.remote.epoch;journal.dirty=keep;journal.send=null;clash=null;
   ui.s=journal.local;persist();D.close();D.render();await sync(true);
 }
}
device.load=load;device.save=save;
function nav(key,label){
 const names={home:'Heute',path:'Kurs',words:'Wörter',grammar:'Regeln',scenes:'Dialoge',progress:'Verlauf'};
 return '<span class="wide-name">'+label+'</span><span class="small-name">'+names[key]+'</span>';
}
D.cloud={nav,chip,handle,start,settings,call,uid,sync,beforeImport,
 get nameKey(){return validScope(me)&&network!=='auth'?'dilo.display-name.v1.'+me:''},
 get state(){return {rev:journal?.rev,dirty:journal?.dirty,clash:!!clash,network,account:!!me}}};
})(Dilo);
