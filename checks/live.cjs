/* This uses a real Unsloth Tutor running in --demo mode. No live microphone input or real progress. */
const {start,open,mobile,desktop,click,clean,shot,state,pull}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start(['--autoplay-policy=no-user-gesture-required']);
 try{
   const {p,errors}=await open(b,mobile);
   const other=(await open(b,desktop)).p;
   const before=(await state(other)).stats;
   const posts=[];
   p.on('request',req=>{
     if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData());
   });
   await p.evaluate(()=>{
     // Another test may have synced keyboard practice on this disposable account.
     Dilo.ui.s.prefs.quiet=false;Dilo.ui.s.prefs.autoplay=true;
     window.audioChecks=[];
     const original=HTMLMediaElement.prototype.play;
     HTMLMediaElement.prototype.play=function(...args){
       const a=this;this.addEventListener('loadedmetadata',()=>window.audioChecks.push([a.src.slice(0,5),a.duration]),{once:true});
       return original.apply(this,args);
     };
     navigator.mediaDevices.getUserMedia=async()=>{
       const ctx=window.testAudio=new AudioContext({sampleRate:16000});
       await ctx.resume();
       const stem=Dilo.voiceMap.a['Un café con leche, por favor.'];
       const file=await fetch(await Dilo.pack.clip(stem));
       const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
       const target=ctx.createMediaStreamDestination(),input=ctx.createBufferSource();
       input.buffer=buffer;input.connect(target);window.ended=false;
       input.onended=()=>{window.ended=true};
       input.start(ctx.currentTime+.5);
       return target.stream;
     };
   });
   await click(p,'live-open');
   await p.locator('#scene-choice').selectOption('terraza');
   await p.waitForFunction(()=>Dilo.live.whisper);
   if(process.argv[2])await p.locator('#live-model').selectOption(process.argv[2]);
   if(await p.locator('#live-style').count())await p.locator('#live-style').selectOption('manual');
   assert((await p.locator('#live-notice').innerText()).includes('Whisper'));
   await p.waitForSelector('[data-act="live-start"]:not(:disabled)',{timeout:32500});
   await shot(p,'live-choice');
   const startChat=Date.now();
   await click(p,'live-start');
   async function answer(n){
     await p.waitForFunction(count=>document.querySelectorAll('.speech-bubble').length===count||document.querySelector('.chat-error'),n,{timeout:138000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
     await p.waitForTimeout(360);
     console.log('Turn',n,Math.round((Date.now()-startChat)/100)/10,await p.locator('.speech-bubble p[lang="es"]').last().innerText());
   }
   await answer(1);
   if(process.argv[2]&&process.argv[2]!=='pc')assert((await p.locator('#live-model-info').innerText()).includes(process.argv[2]==='schnell'?'Qwen3.5':process.argv[2]==='codex'?'Codex':'Qwen4'));
   await click(p,'live-reveal','0-de');
   await click(p,'live-reveal','0-example');
   await shot(p,'live-first');
   await click(p,'live-mic');
   await p.waitForFunction(()=>window.ended===true||document.querySelector('.chat-error'));
   await p.waitForTimeout(350);
   await click(p,'live-stop');
   const draft=p.locator('#live-input');await draft.waitFor();
   assert(posts.some(x=>x.length>51000&&!x.includes('café')));
   const trans=await draft.inputValue();console.log('Recognized',trans);assert(trans.includes('café')||trans.includes('cafe'));
   await shot(p,'live-review');
   await click(p,'live-send');await answer(2);
   await shot(p,'live-reply');
   await click(p,'live-keyboard');
   await draft.fill('Cambié de idea. Mejor un té verde y una naranja.');await click(p,'live-send');await answer(3);
   await click(p,'live-reveal','4-de');await shot(p,'live-3');
   await click(p,'live-read','4');
   await p.waitForTimeout(450);
   await click(p,'live-done');await shot(p,'live-done');
   await clean(p);await pull(other);
   const after=(await state(other)).stats;
   const playback=await p.evaluate(()=>window.audioChecks);
   const transcriptInStorage=await p.evaluate(()=>JSON.stringify(localStorage).includes('Cambié de idea'));
   console.log({before,after,playback,transcriptInStorage});
   assert(after.spoken===before.spoken+1);assert(after.rounds===before.rounds+1);
   assert(playback.some(v=>v[1]>.6));assert(!transcriptInStorage);
   assert(!posts.some(body=>body.includes('Cambié de idea')||body.includes('una naranja')));
   assert.deepEqual(errors,[]);
   await p.locator('dialog [data-act="nav"][data-v="progress"]').click();
   await click(p,'metric','live');
   const amount=await p.locator('.chart-summary b').innerText();
   assert(Number.parseInt(amount)>=2&&amount.includes('im KI-Chat'));
   await shot(p,'live-graph');
   console.log('PASS Whisper, manual review, voice reply and synced count via',process.argv[2]||'pc');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
