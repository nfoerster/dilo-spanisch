/* A CDN may return a mix of old and new HTTP 200 responses during deployment.
   Exercise the actual service worker in Chromium, using only an ephemeral loopback server. */
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs');
const {createHash}=require('node:crypto'),{once}=require('node:events');
const {start}=require('./browser.cjs');
const source=fs.readFileSync(require.resolve('../mobile/sw.js'),'utf8');
const page='/lernen/',lesson=page+'lesson.js';
const code=v=>'window.lesson='+v+';';
const app=v=>'<meta name="dilo-version" content="'+v+'"><div id="dilo-credits"></div>';
let version=1,stale='',attempts=0;
function worker(){
 const digest=createHash('sha256').update(code(version)).digest('base64');
 const config={version:String(version),core:[page,lesson],integrity:{[lesson]:'sha256-'+digest},media:[],mediaTag:'fixture'};
 return 'const config='+JSON.stringify(config)+';\n'+source;
}
const server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':'text/html');
 if(req.url==='/')return res.end('<title>Version check</title>');
 if(req.url==='/sw.js')return res.end(worker());
 if(req.url===page)return res.end(app(stale==='html'?1:version));
 if(req.url===lesson){
   attempts++;
   return res.end(code(stale==='js'||(stale==='once'&&attempts===1)?1:version));
 }
 res.writeHead(404);res.end();
});
async function update(p){
 return p.evaluate(async()=>{
   const r=await navigator.serviceWorker.ready;
   const installing=new Promise(resolve=>{
     r.addEventListener('updatefound',()=>{
       const w=r.installing;
       const done=()=>{if(['installed','redundant'].includes(w.state))resolve(w.state)};
       w.addEventListener('statechange',done);done();
     },{once:true});
   });
   await r.update();
   return Promise.race([installing,new Promise((_,fail)=>setTimeout(()=>fail(Error('No install result')),12000))]);
 });
}
const view=p=>p.evaluate(async files=>Promise.all(files.map(async path=>(await fetch(path)).text())),[page,lesson]);
(async()=>{
 const b=await start();
 try{
   server.listen(0,'127.0.0.1');await once(server,'listening');
   const p=await b.newPage();
   await p.goto('http://127.0.0.1:'+server.address().port+'/');
   await p.evaluate(()=>navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(()=>true));
   await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
   assert.deepEqual(await view(p),[app(1),code(1)]);
   for(const failure of ['js','html']){
     version++;stale=failure;attempts=0;
     assert.equal(await update(p),'redundant');
     if(stale==='js')assert.equal(attempts,3);
     await p.context().setOffline(true);
     assert.deepEqual(await view(p),[app(1),code(1)]);
     await p.context().setOffline(false);
   }
   version++;stale='once';attempts=0;
   assert.equal(await update(p),'installed');
   assert.equal(attempts,2);
   await p.evaluate(async()=>{
     const r=await navigator.serviceWorker.ready;
     await new Promise(resolve=>{
       navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true});
       r.waiting.postMessage({type:'update'});
     });
   });
   await p.waitForFunction(()=>navigator.serviceWorker.controller.state==='activated');
   await p.context().setOffline(true);
   assert.deepEqual(await view(p),[app(version),code(version)]);
   assert.deepEqual(await p.evaluate(()=>caches.keys()),['dilo-shell-'+version]);
   console.log('PASS rejected old script and old HTML, prior version available offline, transient mismatch recovered on retry');
 }finally{
   await b.close();server.close();server.closeAllConnections();
 }
})().catch(err=>{console.error(err);process.exitCode=1});
