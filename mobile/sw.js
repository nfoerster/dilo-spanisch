/* Cache only the static learning application. Account, progress and live chat requests are always network-only. */
const shell='dilo-shell-'+config.version,media='dilo-media-'+config.mediaTag;
const localURL=path=>new URL(path,self.location.origin).href;
async function courseFile(path){
 const page=path==='/lernen/';
 const integrity=page?'':config.integrity[path];
 if(!page&&!integrity)throw Error('Prüfsumme fehlt');
 // Individual edges can still return an older file immediately after a deploy.
 // Never activate a mixed shell, even when every request returns HTTP 200.
 for(let attempt=0;;attempt++){
   try{
     const r=await fetch(localURL(path),{cache:'reload',credentials:'same-origin',integrity,redirect:'error'});
     if(!r.ok||r.type==='opaque')throw Error('Kursdatei fehlt');
     if(page){
       const html=await r.clone().text();
       if(!html.includes('id="dilo-credits"')||!html.includes('<meta name="dilo-version" content="'+config.version+'">'))
         throw Error('Kursversion fehlt');
     }
     return r;
   }catch(error){
     if(attempt>=2)throw error;
     await new Promise(resolve=>setTimeout(resolve,attempt===0?500:1500));
   }
 }
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(shell);
   let pos=0;
   async function load(){
     while(pos<config.core.length){
       const path=config.core[pos++];
       await cache.put(localURL(path),await courseFile(path));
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
   // Use the same key as cache.put for these versioned single-representation
   // assets. A font request adds Origin, and dev servers can emit Vary: Origin.
   ev.respondWith((async()=>await (await caches.open(shell)).match(localURL(path))||fetch(req))());
 }else if(config.media.includes(path)){
   ev.respondWith((async()=>await (await caches.open(media)).match(req)||fetch(req))());
 }else if(req.mode==='navigate'&&(path==='/'||path==='/lernen'||path==='/lernen/index.html')){
   ev.respondWith(fetch(req).catch(()=>Response.redirect(localURL('/lernen/'))));
 }
});
