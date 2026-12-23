const {start,url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE',viewport:{width:1366,height:768}});
 p.setDefaultTimeout(4500);const errors=watch(p);
 const go=(a,v)=>p.locator('[data-act="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().click();
 const screen=async name=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);await p.screenshot({path:'.build/'+name+'.png',fullPage:true})};
 await p.goto(url);await p.waitForSelector('html[data-ready]');
 await screen('overview');
 for(let v of ['path','grammar','words','scenes','progress']){
   await go('nav',v);await screen('page-'+v);
 }
 await go('nav','home');await go('start','lesson:hola');await screen('lesson-1');
 await go('continue');await go('continue');await go('continue');
 await screen('lesson-question');
 const at=()=>p.evaluate(()=>Dilo.ui.run?.at);
 await go('answer',0);await screen('lesson-answer');await go('pause');await p.reload();await p.waitForSelector('html[data-ready]');
 await go('start','lesson:hola');assert.equal(await at(),3);await go('continue');
 for(let i=0;i<30&&await at()!==undefined;i++){
   const k=await p.evaluate(()=>Dilo.stage().k);
   if(k==='turn'||k==='say'||k==='flash'){
     await screen('lesson-'+k);await go('reveal');await screen('reveal-'+k);await go('grade','good');
   }else if(['learn','rule'].includes(k)){await go('continue')}
   else{
     const answer=await p.evaluate(()=>{const D=Dilo,r=D.ui.run;return D.labels(D.stage(),false,r.seed+r.at*9973).findIndex(o=>o.right)});
     await go('answer',answer);await go('continue');
   }
 }
 assert.equal(await at(),undefined);await screen('lesson-done');
 await go('nav','home');await screen('after');
 await go('short');await screen('scene-modal');await p.locator('dialog .primary').click();await screen('talking');
 await go('reveal');await screen('compare');
 assert.equal(errors.length,0);console.log('First lesson, pause + feedback, reload, scenario OK');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
