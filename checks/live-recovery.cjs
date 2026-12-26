/* Real modal with a simulated stalled engine. A retry should leave learning and privacy intact. */
const {start,open,mobile,click,shot}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await start();
 try{
   const {p,errors}=await open(browser,mobile);
   await p.evaluate(async()=>{
     const d=Dilo,real=d.cloud.call;
     d.device.save=()=>true;
     d.ui.s=d.fresh();d.ui.s.prefs.quiet=true;d.ui.s.prefs.autoplay=false;
     d.cloud.call=(q,...args)=>q==='?what=tutor'?Promise.resolve({online:true,caps:['codex','phones','whisper','coach','adaptive']}):real(q,...args);
     await d.live.check();
     window.sent=[];
     d.talk.request=async payload=>{
       const {model,scene,messages,level,codexOK}=payload;
       sent.push({model,scene,messages,level,codexOK});
       if(!messages.length)return {es:'¿Qué ha pasado?',example:'No encuentro mi maleta.',reset:true,scene,model};
       if(model==='gross')throw Error('local_timeout');
       if(model==='codex')throw Error('codex_limit');
       return {es:'¿Qué color tiene?',de:'Welche Farbe hat er?',accepted:messages.at(-1),advance:true,attempt:true,scene,model};
     };
   });
   for(const [width,height,engine] of [[320,570,'gross'],[393,851,'codex'],[1366,800,'gross']]){
     await p.setViewportSize({width,height});
     await p.evaluate(()=>{window.sent=[];Dilo.ui.s.speaking=[]});
     await click(p,'live-open');
     await p.locator('#scene-choice').selectOption('maleta');
     await p.locator('#live-model').selectOption(engine);
     await click(p,'live-start');
     const draft='Es mi maleta naranja.';
     await p.locator('#live-input').fill(draft);
     await click(p,'live-send');await p.locator('[data-act=live-fast]').waitFor();
     assert.equal(await p.locator('#live-input').inputValue(),draft);
     assert.equal(await p.evaluate(()=>Dilo.ui.s.speaking.length),0);
     assert.equal(await p.evaluate(()=>sent.length),2);
     const overflow=await p.evaluate(()=>[Dilo.dialog,...document.querySelectorAll('.chat-info,.chat-error,#chat-foot,.chat-help')].some(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>3));
     assert(!overflow);
     if(width===320)await shot(p,'retry-320');
     await click(p,'live-fast');
     await p.waitForFunction(()=>document.querySelector('#live-count')?.innerText==='1 Antwort');
     const sent=await p.evaluate(()=>window.sent);
     assert.equal(sent.length,3);assert.equal(sent[2].model,'schnell');assert(!sent[2].codexOK);
     assert.deepEqual(sent[2].messages,sent[1].messages);
     assert.equal(await p.locator('#live-stage').innerText(),'Einfach');
     assert.equal(await p.locator('.own-line').count(),1);
     assert.equal(await p.evaluate(()=>Dilo.ui.s.speaking.length),1);
     await click(p,'live-done');
     const card=p.locator('.practice-result [data-act="one"]');
     const target=await card.getAttribute('data-v');
     await card.click();assert.equal(await p.evaluate(()=>Dilo.ui.run.key),'speak:'+target);
     await click(p,'pause');
     await click(p,'nav','home');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS stalled local model and Codex quota, explicit same-turn retry on Qwen 9B, no double count, targeted practice at 3 widths');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
