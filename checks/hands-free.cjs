/* End-to-end voice tests against the isolated preview. See hands-free.py. */
const {start,open,mobile,click,shot,clean,state}=require('./site.cjs');
const {install,set,report}=require('./synthetic.cjs');
const assert=require('node:assert/strict');
const model=process.argv[2]||'schnell';
(async()=>{
 const b=await start();
 try{
   const {p,errors}=await open(b,mobile);
   await install(p);
   await p.evaluate(()=>{Dilo.ui.s.prefs.autoplay=true;Dilo.ui.s.prefs.quiet=false});
   await p.waitForFunction(()=>Dilo.live.whisper);
   const posts=[];
   p.on('request',req=>{
     if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData());
   });
   // Make sure long utterances reach the desktop. Silence may never be credited.
   assert.equal(await p.evaluate(async()=>{
     try{await Dilo.talk.transcribe(new Int16Array(240000),new AbortController().signal);return 'incorrect'}
     catch(error){return error.message}
   }),'no_speech');
   assert(posts.some(x=>x.length>640000));
   await click(p,'live-open');
   await p.locator('#scene-choice').selectOption('checkin');
   assert.equal(await p.locator('#live-style').inputValue(),'auto');
   await p.locator('#live-model').selectOption(model);
   if(model==='codex')assert((await p.locator('#live-notice').innerText()).includes('ChatGPT'));
   await shot(p,'auto-pick-'+model);
   await set(p,'Tengo una reserva.');
   const started=Date.now();
   const until=async predicate=>{
     await p.waitForFunction(predicate,null,{timeout:95000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
   };
   await click(p,'live-start');
   await until(()=>document.querySelector('.mic-in-progress,.chat-error'));
   console.log(model,'first listen',Date.now()-started);
   await shot(p,'auto-mic-'+model);
   await until(()=>document.querySelector('.own-line,.chat-error'));
   console.log('Own',Date.now()-started,await p.locator('.own-line').innerText());
   assert.match(await p.locator('.own-line').innerText(),/tengo una reserva/i);
   await set(p,'silent');
   await until(()=>document.querySelectorAll('.speech-bubble').length===2||document.querySelector('.chat-error'));
   const stamp=Date.now();
   console.log('Reply',stamp-started,await p.locator('.speech-bubble').last().innerText());
   await until(()=>document.querySelector('.mic-in-progress,.chat-error'));
   await click(p,'live-pause');
   assert.equal((await report(p)).calls,2);assert.equal((await report(p)).active,0);
   await click(p,'live-keyboard');
   await p.locator('#live-input').fill('Tengo un reserva para dos noches.');
   await click(p,'live-send');
   await until(()=>document.querySelectorAll('.speech-bubble').length===3||document.querySelector('.chat-error'));
   const tip=p.locator('.chat-tip').last();
   assert.match(await tip.innerText(),/tengo una reserva para dos noches/i);
   assert.match(await tip.innerText(),/weiblich/);
   await shot(p,'auto-fix-'+model);
   await click(p,'live-correction','4');
   await p.waitForSelector('[data-act=live-correction].playing');
   await p.waitForTimeout(300);
   const a=await report(p);assert.equal(a.overlap,0);
   console.log('Correction',await tip.innerText(),a);
   await click(p,'live-done');await clean(p);
   assert.equal(await p.evaluate(()=>/tengo un|tengo una|audio\/wav|blob:|transcript|pcm/i.test(JSON.stringify(localStorage))),false);
   assert(!posts.some(body=>/tengo un|tengo una|dos noches/i.test(body)));
   await click(p,'close');
   if(model!=='codex'){
     await click(p,'settings');
     await set(p,'Un café con leche, por favor.');
     await click(p,'test-mic');await p.waitForSelector('[data-act=test-recognize]');
     assert.match(await p.locator('[data-act=test-recognize]').innerText(),/Whisper/);
     await click(p,'test-recognize');await p.waitForSelector('.mic-heard');
     assert.match(await p.locator('.mic-heard').innerText(),/Whisper.*leche/);
     await shot(p,'whisper-settings');
     const sent=posts.filter(x=>x.includes('"op":"ask"')).length;
     await p.locator('#mic-engine').selectOption('browser');
     assert.equal(await p.evaluate(()=>Dilo.mic.path()),'browser');
     await click(p,'test-recognize');
     await p.waitForFunction(()=>document.querySelector('.mic-heard')?.innerText.includes('Browser'),null,{timeout:42000});
     assert.equal(posts.filter(x=>x.includes('"op":"ask"')).length,sent);
     await p.locator('#mic-engine').selectOption('auto');
     await click(p,'close');
     await p.evaluate(()=>Dilo.begin('cards:smart',{ids:['agua-1'],format:'flash'}));
     await set(p,'Agua con gas.');
     await click(p,'mic');
     await p.waitForSelector('.speech-result.adjust');
     assert.match(await p.locator('.speech-result').innerText(),/Whisper/);
     assert.match(await p.locator('.speech-hint').innerText(),/ohne/);
     await shot(p,'whisper-card');
     await set(p,'Agua sin gas.',.17);
     await click(p,'mic');await p.waitForSelector('.speech-result.positive');
     await click(p,'grade-auto');await p.waitForSelector('.finish');
     await click(p,'nav','home');
     await click(p,'nav','scenes');await click(p,'scene','terraza');
     await click(p,'start','scene:terraza');
     const cue=await p.evaluate(()=>Dilo.info(Dilo.stage()).es);
     await set(p,cue);
     await p.waitForSelector('.speech-result',{timeout:24000});
     console.log('Resumed',cue,await p.locator('.speech-result').innerText());
     assert.match(await p.locator('.speech-result').innerText(),/Whisper/);
     assert.equal(await p.locator('.speech-result.positive').count(),1);
     await shot(p,'whisper-scene');
     await click(p,'grade-auto');if(await p.locator('[data-act=pause]').count())await click(p,'pause');await clean(p);
   }
   assert.deepEqual(errors,[]);
   assert.equal((await report(p)).active,0);
   assert.equal((await report(p)).overlap,0);
   console.log('PASS',model,(await state(p)).stats);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
