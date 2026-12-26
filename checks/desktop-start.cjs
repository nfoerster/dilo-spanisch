/* Independent Chrome app window, fresh test profile and local Sites sign-in only. */
const {chromium}=require('playwright');
const {url,origin}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 assert.equal(origin,'http://127.0.0.1:49193');
 const context=await chromium.launchPersistentContext('',{channel:'chrome',headless:true,
   args:['--app='+url,'--window-size=1280,820'],viewport:null});
 try{
   const course=p=>p.url()===url;
   let p=context.pages().find(course);
   if(!p){
     const pending=context.pages().map(page=>page.waitForURL(url,{timeout:15000}).then(()=>page));
     pending.push(context.waitForEvent('page',{timeout:15000,predicate:course}));
     p=await Promise.any(pending);
   }
   await p.waitForSelector('html[data-ready]');
   assert(await p.evaluate(()=>matchMedia('(display-mode:standalone)').matches));
   const login=p.locator('.cloud-sign a');
   if(await login.count()){
     assert.equal(new URL(await login.getAttribute('href'),url).origin,origin);
     await login.click();
   }
   await p.waitForSelector('.hero-go',{timeout:18000});
   const info=await p.evaluate(()=>({title:document.title,account:Dilo.cloud.state.account,
     lessons:Dilo.lessons.length,scenes:Dilo.scenarios.length,live:!!document.querySelector('[data-act=live-open]')}));
   assert(info.account&&info.lessons===48&&info.scenes===25&&info.live);
   await p.reload();
   await p.waitForSelector('.hero-go');
   assert(await p.evaluate(()=>Dilo.cloud.state.account));
   console.log('PASS Chrome --app, local sign-in and restart',info);
 }finally{await context.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
