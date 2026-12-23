/* Cache only the static learning application. Account, progress and live chat requests are always network-only. */
const shell='dilo-shell-'+config.version,media='dilo-media-'+config.mediaTag;
const localURL=path=>new URL(path,self.location.origin).href;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(shell);
   let pos=0;
   async function load(){
     while(pos<config.core.length){
       const path=config.core[pos++], url=localURL(path);
       const r=await fetch(url,{cache:'reload',credentials:'same-origin'});
       if(!r.ok||r.redirected||r.type==='opaque'||(r.headers.get('content-type')?.includes('text/html')&&path!=='/lernen/'))throw Error('Kursdatei fehlt');
       if(path==='/lernen/'&&!(await r.clone().text()).includes('id="dilo-credits"'))throw Error('Anmeldung erforderlich');
       await cache.put(url,r);
     }
   }
   await Promise.all(Array.from({length:5},load));
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   await self.clients.claim();
   for(const name of await caches.keys()){
     if(name.startsWith('dilo-shell-')&&name!==shell)await caches.delete(name);
   }
 })());
});
self.addEventListener('message',ev=>{
 if(ev.data?.type==='update')eventually(ev,self.skipWaiting());
 if(ev.data?.type==='version')ev.source?.postMessage({type:'version',version:config.version});
});
function eventually(ev,task){ev.waitUntil(task)}
self.addEventListener('fetch',ev=>{
 const req=ev.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.search)return;
 const path=url.pathname;
 if(config.core.includes(path)){
   ev.respondWith((async()=>await (await caches.open(shell)).match(req)||fetch(req))());
 }else if(config.media.includes(path)){
   ev.respondWith((async()=>await (await caches.open(media)).match(req)||fetch(req))());
 }else if(req.mode==='navigate'&&(path==='/'||path==='/lernen'||path==='/lernen/index.html')){
   ev.respondWith(fetch(req).catch(()=>Response.redirect(localURL('/lernen/'))));
 }
});
