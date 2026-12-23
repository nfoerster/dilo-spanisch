const {start,url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE',viewport:{width:1366,height:800}});
 const errors=watch(p);
 const click=async(a,v)=>p.locator('dialog [data-act="'+a+'"][data-v="'+v+'"]').click();
 const pane=async name=>{await p.screenshot({path:'.build/'+name+'.png'})};
 p.setDefaultTimeout(7500);
 await p.goto(url);await p.waitForSelector('html[data-ready]');
 await p.evaluate(()=>{window.micCalls=0;navigator.mediaDevices.getUserMedia=async()=>{++window.micCalls;throw new Error('test')}});
 await p.locator('[data-act=short]').click();await click('preview','echo');
 await p.waitForSelector('#seconds');
 await click('preview-nav','play');
 const atPause=await p.locator('#seconds').innerText();await p.waitForTimeout(1400);
 assert.equal(await p.locator('#seconds').innerText(),atPause);
 await click('preview-nav','play');await p.waitForTimeout(500);
 await pane('mitsprechen');
 await p.waitForSelector('[data-act=preview-nav][data-v=confirm]',{timeout:100000});
 const stats=()=>p.evaluate(()=>Dilo.stats(Dilo.ui.s));
 assert.equal((await stats()).spoken,0);
 assert.equal(await p.evaluate(()=>window.micCalls),0);
 await pane('mitsprechen-fertig');
 await click('preview-nav','confirm');
 const end=await stats();
 assert.equal(end.spoken,5);assert.equal(end.scenes,0);assert(end.ms>35000);assert.equal(end.rounds,1);
 await p.evaluate(()=>Dilo.controlPreview('confirm'));
 assert.equal((await stats()).spoken,5);
 await click('preview-nav','back');await click('preview','echo');
 await click('preview-nav','next');await p.waitForSelector('#seconds');await click('preview-nav','next');
 await click('close','');await p.reload();await p.waitForSelector('html[data-ready]');
 assert.equal((await stats()).spoken,5);
 assert.equal((await stats()).rounds,1);
 assert.equal(errors.length,0);
 console.log('PASS real-time preview, timing, manual pause, spoken credit, no microphone, persistence and early exit',end);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
