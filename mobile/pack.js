/* Reusable, resumable downloads. Every binary chunk is checked before caching. */
(function(D){
'use strict';
const {files,mediaTag,index}=D.catalog, cacheName='dilo-media-'+mediaTag;
const total=files.reduce((t,p)=>t+p.bytes,0), checked=new Set(), pending=new Map(), voices=new Map();
let busy=false, flag='',shell=false,registration=null,invite=null,canStore=Boolean(window.caches&&navigator.serviceWorker&&window.crypto?.subtle);
const bytes=()=>files.reduce((n,f)=>n+(checked.has(f.path)?f.bytes:0),0);
const ready=()=>shell&&checked.size===files.length;
const mb=n=>(n/1e6).toFixed(n<1000000?1:0).replace('.',',')+' MB';
let importing=null;
async function verified(buf,item){
 if(buf.byteLength!==item.bytes)return false;
 const digest=await crypto.subtle.digest('SHA-256',buf);
 return Array.from(new Uint8Array(digest),c=>c.toString(16).padStart(2,'0')).join('')===item.tag;
}
// Reuse a previous installation offline. Only copy exact matches from Dilo
// media caches. Never cache or inspect an account, chat or progress request.
async function reuse(cache){
 const before=(await caches.keys()).filter(k=>k!==cacheName&&/^dilo-media-[a-f0-9]{14}$/.test(k)).reverse();
 for(const name of before){
   const old=await caches.open(name);
   for(const item of files){
     if(checked.has(item.path))continue;
     const stored=await old.match(item.path);
     if(!stored)continue;
     const buf=await stored.arrayBuffer();
     if(await verified(buf,item)){
       await cache.put(item.path,new Response(buf,{headers:{'Content-Type':item.path.endsWith('.js')?'text/javascript':'application/octet-stream'}}));
       checked.add(item.path);
     }
   }
 }
}
function refresh(){
  document.querySelectorAll('[data-pack]').forEach(node=>{node.innerHTML=section()});
  document.querySelectorAll('[data-pack-link]').forEach(node=>{node.textContent=brief()});
}
function brief(){
 return busy?'Lädt · '+Math.floor(bytes()/total*100)+' %':ready()?'Offline bereit':!canStore?'Offlinekurs prüfen':'Offlinekurs laden';
}
async function inspect(){
 if(!canStore)return;
 const cache=await caches.open(cacheName);
 const found=new Set((await cache.keys()).map(k=>new URL(k.url).pathname));
 for(const f of files)if(found.has('/lernen/'+f.path))checked.add(f.path);else checked.delete(f.path);
 if(checked.size<files.length){
   importing??=reuse(cache).catch(()=>{flag='Prüfe den Speicherplatz, um den Offlinekurs zu vervollständigen.'});
   await importing;
 }
 refresh();
}
async function fetchFile(item){
 if(importing)await importing;
 const cache=canStore?await caches.open(cacheName):null;
 if(cache){
   const cached=await cache.match(item.path);
   if(cached){
     const blob=await cached.blob();
     if(blob.size===item.bytes){checked.add(item.path);return blob}
     await cache.delete(item.path);
   }
 }
 checked.delete(item.path);
 const response=await fetch(item.path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(90000)});
 if(!response.ok||response.redirected)throw Error('download');
 const buf=await response.arrayBuffer();
 if(buf.byteLength!==item.bytes)throw Error('length');
 if(!await verified(buf,item))throw Error('integrity');
 const body=new Blob([buf],{type:item.path.endsWith('.js')?'text/javascript':'application/octet-stream'});
 if(cache){
   try{
     await cache.put(item.path,new Response(body));
     checked.add(item.path);refresh();
   }catch{flag='Speicherplatz knapp. Gib auf dem Gerät etwas Platz frei.'}
 }
 return body;
}
function part(path){
 if(!pending.has(path))pending.set(path,fetchFile(files.find(f=>f.path===path)).finally(()=>pending.delete(path)));
 return pending.get(path);
}
async function clip(name){
 if(voices.has(name))return voices.get(name);
 const [partID,offset,count]=index[name];
 const blob=await part('packs/ton-'+partID+'.bin');
 if(voices.has(name))return voices.get(name);
 const url=URL.createObjectURL(blob.slice(offset,offset+count,'audio/mpeg'));
 if(voices.size>=45){
   const key=voices.keys().next().value;
   URL.revokeObjectURL(voices.get(key));voices.delete(key);
 }
 voices.set(name,url);return url;
}
async function model(){
 const chunks=[];
 for(const item of files.filter(x=>x.path.includes('/es-')))chunks.push(await part(item.path));
 return new Blob(chunks,{type:'application/gzip'});
}
async function prepareSpeech(){
 if(!D.speech.supported)return false;
 await part('offline/vosk.js');
 return Boolean(await D.speech.warm());
}
async function download(){
 if(busy||!canStore)return;
 flag='';busy=true;refresh();
 try{
   if(!navigator.onLine)throw Error('offline');
   await inspect();
   let index=0,stopped=false;
   const list=files.filter(f=>!checked.has(f.path));
   async function load(){
     while(!stopped&&index<list.length){
       const item=list[index++];
       try{await part(item.path)}catch{stopped=true}
     }
   }
   await Promise.all([load(),load(),load()]);
   if(stopped)throw Error('offline');
   if(!shell){
     await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(Error('shell')),15000))]);
     shell=true;
   }
   await inspect();
   if(ready()){
     navigator.storage?.persist?.().catch(()=>{});
     for(const name of await caches.keys())if(name.startsWith('dilo-media-')&&name!==cacheName)await caches.delete(name);
     D.toast('Dein Kurs ist auf diesem Gerät offline verfügbar.');
   }
 }catch(err){
   flag=err.message==='shell'?'Die App wird noch vorbereitet. Öffne Dilo erneut, sobald du Internet hast.':'Der Download pausiert. Prüfe Internet und Speicherplatz. Die fertigen Pakete bleiben erhalten.';
 }finally{busy=false;refresh()}
}
function section(){
 const done=ready(), standalone=matchMedia('(display-mode: standalone)').matches;
 return '<div class="cloud-row"><strong>'+D.ic(done?'PackageCheck':'Download',19)+(done?'Offlinekurs bereit':'Offlinekurs')+'</strong><span>'+mb(bytes())+' / '+mb(total)+'</span></div>'+
 (!canStore?'<p class="footnote">Hier ist keine dauerhafte Offline-Installation möglich. Öffne den Link direkt in Chrome oder Edge.</p>':
   (done?'<p class="footnote">Lektionen, Dialoge, alle Hörbeispiele und die Worterkennung sind auf diesem Gerät gespeichert. Für den KI-Livechat brauchst du Internet und deinen PC.</p>':
    '<p class="footnote">'+(bytes()?'Noch '+mb(total-bytes())+' für den kompletten Offlinekurs. Gespeicherte Pakete werden weiterverwendet.':'Lade die Hörbeispiele und die spanische Worterkennung einmal über WLAN. Dann kannst du auch im Flugmodus sprechen und üben.')+'</p>'+
    D.progress(bytes()/total*100)+D.btn('cloud-pack','',D.ic('Download',17)+(busy?'Wird geladen …':bytes()?'Download fortsetzen':'Offlinekurs laden'),'btn secondary small pack-action','',busy?'disabled':'')))+
   (flag?'<p class="footnote cloud-alert">'+D.e(flag)+'</p>':'')+
   (!standalone?'<div class="install-site">'+(invite?D.btn('cloud-install','',D.ic('Smartphone',18)+'Als App installieren','btn soft small'):'<p class="footnote">Am PC kannst du Dilo über das Installationssymbol in der Adressleiste installieren. Auf Android wähle in Chrome ⋮ und „Zum Startbildschirm hinzufügen“.</p>')+'</div>':'')+
   (registration?.waiting?D.btn('cloud-update','','Neue Version laden','btn secondary small'):'');
}
function start(){
 if(!canStore)return;
 navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(async r=>{
   registration=r;
   r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',refresh));
   await inspect();
   await navigator.serviceWorker.ready;
   shell=true;refresh();
 }).catch(()=>{canStore=false;refresh()});
}
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();invite=ev;refresh()});
window.addEventListener('appinstalled',()=>{invite=null;refresh()});
async function install(){
 if(!invite)return;
 await invite.prompt();invite=null;refresh();
}
function update(){
 if(!registration?.waiting)return;
 navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
 registration.waiting.postMessage({type:'update'});
}
D.pack={clip,model,start,section,brief,ready,download,install,inspect,prepareSpeech,update};
})(Dilo);
