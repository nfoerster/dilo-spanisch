/* A nickname is a browser preference, never a lesson result or a conversation prompt. */
'use strict';
const assert=require('node:assert/strict');
const {start,url,watch}=require('./browser.cjs');
const {click,open,desktop,mobile,shot,pull,clean}=require('./site.cjs');
const hosted=process.argv.includes('--site');
(async()=>{
 const b=await start();
 try{
   const first=hosted?await open(b,desktop):{p:await b.newPage(desktop)};
   const {p}=first,errors=first.errors||watch(p);
   const name='María-José';
   const leaks=[];
   p.on('request',req=>{
     if(req.url().includes(name)||req.postData()?.includes(name))leaks.push(req.method());
   });
   if(!hosted){await p.goto(url);await p.waitForSelector('html[data-ready]')}
   await p.evaluate(()=>document.fonts.ready);
   const greeting=()=>p.locator('.welcome').innerText();
   const edit=async()=>{
     await click(p,'settings');
     await click(p,'display-name');
     const input=p.locator('#display-name');
     await input.waitFor();
     return input;
   };
   assert.equal(await greeting(),'¡Hola!');
   if(!hosted)await shot(p,'public-start');
   const field=await edit();
   await field.fill('<b>Alex</b>');await click(p,'save-name');
   assert.match(await p.locator('#name-error').innerText(),/Buchstaben/);
   await field.fill('  '+name+'  ');await field.press('Enter');
   assert.equal(await greeting(),'¡Hola, María-José!');
   assert.equal(await p.locator('.avatar').innerText(),'M');
   assert(!await p.evaluate(n=>JSON.stringify(Dilo.ui.s).includes(n)||Dilo.summary(Dilo.ui.s).includes(n),name));
   await p.reload();await p.waitForSelector('html[data-ready]');
   assert.equal(await greeting(),'¡Hola, María-José!');
   if(hosted){
     await pull(p);await clean(p);
     const other=await open(b,mobile);
     assert.equal(await other.p.locator('.welcome').innerText(),'¡Hola!');
     assert(await p.evaluate(n=>Object.keys(localStorage).filter(k=>!k.startsWith('dilo.display-name.')).every(k=>!localStorage.getItem(k).includes(n)),name));
     await other.ctx.close();
   }
   await (await edit()).fill('W'.repeat(18));await click(p,'save-name');
   for(const width of [320,360,393,680,768,910,1150,1440]){
     await p.setViewportSize({width,height:730});
     assert(await p.evaluate(()=>{
       const header=document.querySelector('.topline'),name=header.querySelector('.welcome');
       const stats=header.querySelector('.top-stats');
       return document.documentElement.scrollWidth<=innerWidth+1&&name.scrollWidth<=name.clientWidth+1&&
         name.getBoundingClientRect().right<=stats.getBoundingClientRect().left+1;
     }), 'greeting overflow at '+width);
     assert(await p.locator('.welcome').evaluate(el=>el.clientHeight<parseFloat(getComputedStyle(el).fontSize)*3),'more than two lines at '+width);
     if(width===320)await shot(p,hosted?'name-mobile-pwa':'name-mobile');
   }
   await p.setViewportSize({width:320,height:640});
   const short=await edit();
   await short.fill('Lin');await p.locator('#dialog [data-act="settings"]').click();
   await p.locator('#dialog [data-act="close"]').first().click();
   assert.match(await greeting(),/W{18}/);
   await (await edit()).fill('');await click(p,'save-name');
   assert.equal(await greeting(),'¡Hola!');
   assert.deepEqual(errors,[]);assert.deepEqual(leaks,[]);
   console.log('PASS',hosted?'PWA':'offline','local nickname, validation, reload, no state or report leak, compact layout, cancel and clear');
 }finally{await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
