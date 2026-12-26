/* Upgrade an isolated PWA profile with the 27 media chunks shipped in version 6. */
const {start,open,mobile,click}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
   const {p,errors,ctx}=await open(b,mobile);
   const failedAssets=[];
   p.on('requestfailed',request=>{
     const pathname=new URL(request.url()).pathname;
     if(pathname.startsWith('/lernen/'))failedAssets.push([pathname,request.failure()?.errorText]);
   });
   const amounts=await p.evaluate(async()=>{
     const d=Dilo;
     await navigator.serviceWorker.ready;
     const cache=await caches.open('dilo-media-3fa65dd321b2b0');
     const old=d.catalog.files.filter(f=>!f.path.startsWith('packs/ton-')||Number(f.path.match(/(\d+)\.bin/)[1])<15);
     const legacy=old.reduce((sum,f)=>sum+f.bytes,0);
     const extra=d.catalog.files.reduce((sum,f)=>sum+f.bytes,0)-legacy;
     for(const f of old){
       const data=await (await fetch(f.path)).arrayBuffer();
       await cache.put(f.path,new Response(data));
     }
     // An old, unrelated chunk with the correct byte length must still fail validation.
     const newFile=d.catalog.files.find(f=>f.path==='packs/ton-15.bin');
     await cache.put(newFile.path,new Response(new ArrayBuffer(newFile.bytes)));
     await caches.delete('dilo-media-'+d.catalog.mediaTag);
     return {legacy,extra,files:old.length};
   });
   assert.equal(amounts.files,27);assert.equal(amounts.legacy,59760916);
   await ctx.setOffline(true);
   await p.reload();await p.waitForSelector('html[data-ready]');
   assert.equal(await p.evaluate(async()=>{
     const family='16px "DM Sans"';
     const faces=await document.fonts.load(family);
     return faces.length>0&&document.fonts.check(family);
   }),true,'Offline font must load from the installed app');
   const checked=await p.evaluate(async()=>{
     await Dilo.pack.inspect();
     const cache=await caches.open('dilo-media-'+Dilo.catalog.mediaTag);
     return [(await cache.keys()).length,!!(await cache.match('packs/ton-15.bin')),Dilo.pack.ready(),Dilo.pack.section()];
   });
   assert.deepEqual(checked.slice(0,3),[27,false,false]);
   assert.match(checked[3],/noch [0-9]+ MB/i);
   const downloads=new Set();
   p.on('response',r=>{if(/packs\/|vosk\.js/.test(r.url()))downloads.add(r.url())});
   await ctx.setOffline(false);
   await p.locator('.mobile-top .cloud-chip').click();await click(p,'cloud-pack');
   await p.waitForFunction(()=>Dilo.pack.ready(),null,{timeout:45000});
   assert.equal(downloads.size,await p.evaluate(()=>Dilo.catalog.files.length)-27);
   assert([...downloads].every(path=>/ton-/.test(path)));
   assert.deepEqual(failedAssets,[]);
   assert.deepEqual(errors,[]);
   console.log('PASS offline upgrade, old chunks verified, only new media fetched',amounts);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
