const {chromium}=require('playwright');
const {url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const profile=path.resolve('.build','test-profile-'+Date.now());
 const start=()=>chromium.launchPersistentContext(profile,{channel:'msedge',headless:true,locale:'de-DE'});
 let ctx=await start();
 const debug=[];
 async function open(){
   const p=ctx.pages()[0],errors=watch(p);debug.push(errors);
   p.setDefaultTimeout(7500);
   const started=Date.now();await p.goto(url);await p.waitForSelector('html[data-ready]');
   console.log('Opened in',Date.now()-started,'ms');return p;
 }
 try{
 let p=await open();
 console.log('Permissions API',await p.evaluate(async()=>{
    let idb;
    try{idb=await new Promise((ok,no)=>{const a=indexedDB.open('qa-folder',1);a.onerror=()=>no(a.error);a.onsuccess=()=>{a.result.close();ok('available')}})}catch(e){idb=e.message}
    return {folder:typeof showDirectoryPicker,location:location.protocol,secure:isSecureContext,idb};
 }));
 await p.locator('.hero-go').click();
 await p.locator('.mark').click();
 await p.locator('.next').click();await p.locator('.next').click();await p.locator('.next').click();
 await p.waitForSelector('.answers');
 await p.locator('.answer').first().click();await p.waitForSelector('.feedback');
 const expected=await p.evaluate(()=>[Dilo.ui.run.at,Dilo.ui.run.feedback,Dilo.ui.s.marks,Dilo.stats(Dilo.ui.s).answers]);
 await ctx.close();ctx=await start();p=await open();
 await p.locator('.hero-go').click();await p.waitForSelector('.feedback');
 assert.deepEqual(await p.evaluate(()=>[Dilo.ui.run.at,Dilo.ui.run.feedback,Dilo.ui.s.marks,Dilo.stats(Dilo.ui.s).answers]),expected);
 await p.locator('.next').click();
 await p.locator('[data-act=pause]').first().click();
 await p.evaluate(()=>localStorage.setItem('dilo.progress.v1','{partial'));
 await p.reload();await p.waitForSelector('html[data-ready]');
 assert((await p.locator('.warning').first().innerText()).includes('wiederhergestellt'));
 assert.equal(await p.evaluate(()=>Dilo.ui.s.pending['lesson:hola'].at),4);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dilo.progress.v1')).pending['lesson:hola'].at),4);
 await p.evaluate(()=>{localStorage.setItem('dilo.progress.v1','{partial');localStorage.setItem('dilo.progress.v1.backup','unreadable')});
 await p.reload();await p.waitForSelector('html[data-ready]');
 await p.locator('.hero-go').click();
 assert(await p.evaluate(()=>Dilo.device.blocked&&localStorage.getItem('dilo.progress.v1')==='{partial'&&!Dilo.ui.run));
 assert.equal(debug.flat().length,0);
 console.log('PASS browser restart with feedback, marks, recovery from partial save and write protection on two unreadable copies');
 }finally{await ctx.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
