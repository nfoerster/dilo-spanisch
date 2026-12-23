const {start,url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE',viewport:{width:1366,height:840}}),errors=watch(p),requests=[];
 p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
 p.setDefaultTimeout(13000);
 const click=async(a,v)=>p.locator('[data-act="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().click();
 await p.goto(url);await p.waitForSelector('html[data-ready]');
 await p.evaluate(()=>{
   window.testClip='Un café con leche, por favor.';
   navigator.mediaDevices.getUserMedia=async()=>{
      const ctx=window.gen=new AudioContext({sampleRate:16000});
      await ctx.resume();
      const stem=Dilo.voiceMap.a[window.testClip],data=await fetch(Dilo.asset('voices/'+stem+'.mp3'));
      const buf=await ctx.decodeAudioData(await data.arrayBuffer());
      const dest=ctx.createMediaStreamDestination(),input=ctx.createBufferSource();
      input.buffer=buf;input.connect(dest);
      input.start(ctx.currentTime+.32);window.ended=false;input.onended=()=>window.ended=true;
      return dest.stream;
   };
   Dilo.ui.s.prefs.autoplay=false;
   Dilo.begin('scene:terraza');
 });
 const collect=async ()=>{
   await click('mic');
   await p.waitForFunction(()=>Dilo.device.recorder.phase==='listening');
   const processor=await p.evaluate(()=>Dilo.device.recorder.processor.constructor.name);
   await p.waitForFunction(()=>window.ended);await p.waitForTimeout(330);await click('mic-stop');
   await p.waitForFunction(()=>Dilo.device.recorder.phase==='ready');
   const text=await p.evaluate(()=>Dilo.device.recorder.text);
   console.log('Recorded with',processor,'recognized',text);return text;
 };
 assert.equal(await collect(),'un café con leche por favor');
 await p.waitForSelector('.speech-result.positive');
 await p.waitForTimeout(200);await p.screenshot({path:'.build/web-speaking.png'});
 await click('replay');await p.waitForSelector('[data-act=replay].playing');
 await p.locator('.also summary').click();await p.locator('.also [data-act=audio]').first().click();
 await p.waitForSelector('.also button.playing');
 await click('grade','good');
 assert.deepEqual(await p.evaluate(()=>[Dilo.device.recorder.url,Dilo.device.recorder.stream,Dilo.device.recorder.text,Dilo.ui.run.spoken]),[null,null,null,1]);
 assert.equal(await p.evaluate(()=>/café con leche|audio\/wav|blob:|transcript|pcm/.test(JSON.stringify(localStorage))),false);
 await p.evaluate(async()=>{
    await gen.close();
    document.querySelector('[data-act=pause]').click();
    Dilo.begin('speak:agua-1',{ids:['agua-1']});
    window.testClip='Agua con gas.';
 });
 assert.equal(await collect(),'agua con gas');
 await p.waitForSelector('.speech-hint');
 assert((await p.locator('.speech-hint').innerText()).includes('ohne'));
 await p.screenshot({path:'.build/speech-contrast.png'});
 await click('grade','again');await p.evaluate(()=>gen.close());
 assert.equal(errors.length,0);assert.equal(requests.length,0);
 console.log('PASS simulated recording to local browser recognition, alternatives, replay, contrast and release. No external requests.');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
