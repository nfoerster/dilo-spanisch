/* Test a complete voice-only round. Each newly opened stream receives the next artificial utterance. */
const {start,open,mobile,click,shot,clean}=require('./site.cjs');
const {install,report}=require('./synthetic.cjs');
const assert=require('node:assert/strict');
const model=process.argv[2]||'schnell';
const lines=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
(async()=>{
 const b=await start();
 const {p,errors}=await open(b,mobile);
 try{
   await install(p);
   await p.evaluate(lines=>{
     Dilo.ui.s.prefs.autoplay=true;Dilo.ui.s.prefs.quiet=false;
     sim.turns=[];sim.clips=0;
     const get=navigator.mediaDevices.getUserMedia;
     navigator.mediaDevices.getUserMedia=async constraints=>{
       sim.source=lines.length?'data:audio/mpeg;base64,'+lines.shift():'silent';
       sim.turns.push({start:Math.round(performance.now()),clips:sim.played});
       return get(constraints);
     };
   },lines);
   await p.waitForFunction(()=>Dilo.live.whisper);
   const posts=[];
   p.on('request',req=>{if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData())});
   await click(p,'live-open');
   await p.locator('#scene-choice').selectOption('checkin');
   await p.locator('#live-model').selectOption(model);
   await click(p,'live-start');
   // No clicks, input events or direct app calls while the conversation is in progress.
   await p.waitForFunction(()=>(document.querySelectorAll('.own-line').length===6&&document.querySelector('[data-act=live-auto]'))||document.querySelector('.chat-error'),null,{timeout:185000});
   await shot(p,'oral-'+model);
   const it=await p.evaluate(()=>({
     turns:sim.turns,answers:document.querySelector('#live-count').innerText,
     mine:[...document.querySelectorAll('.own-line')].map(e=>e.innerText),
     feedback:[...document.querySelectorAll('.partner-line')].map(e=>e.innerText.replaceAll('\n',' ').slice(0,125)),
     error:document.querySelector('.chat-error')?.innerText
   }));
   console.log(JSON.stringify(it));
   assert.equal(it.error,undefined);
   assert.match(it.mine[0],/was hei/i);
   assert.match(it.mine[1],/un reserva/i);
   assert.match(it.mine[2],/una reserva/i);
   assert.match(it.mine[3],/tengo una reserva/i);
   assert.match(it.mine[4],/wie war ich/i);
   assert.match(it.mine[5],/pause/i);
   assert.match(it.feedback[2],/weiblich/);
   assert.match(it.feedback[3],/ganzen Satz/);
   assert.match(it.feedback[4],/so passt es/);
   assert.equal(it.answers,'3 Antworten');
   assert.match(it.feedback[5],/Artikel.*geklappt/i);
   assert.equal(it.turns.length,6);
   for(let i=1;i<4;i++)assert(it.turns[i].clips>=it.turns[i-1].clips+2);
   assert(it.turns[5].clips>=it.turns[4].clips+3);
   assert.equal(posts.filter(x=>x.includes('"op":"ask"')).length,7);
   assert.equal((await report(p)).overlap,0);
   assert.equal((await report(p)).active,0);
   await click(p,'live-done');await clean(p);
   await click(p,'close');
   assert.equal(await p.evaluate(()=>/tengo un|una reserva|audio\/mpeg|blob:|transcript|pcm/i.test(JSON.stringify(localStorage))),false);
   assert.deepEqual(errors,[]);
   console.log('PASS six consecutive voice turns including a German interruption, two-stage repair, spoken review and pause',await report(p));
 }catch(e){await shot(p,'oral-failure');throw e}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
