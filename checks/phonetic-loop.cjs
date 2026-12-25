/* A confirmed sound mismatch invites a single-word retry before continuing the scene. */
const {start,open,mobile,click,shot,clean}=require('./site.cjs');
const {install,report}=require('./synthetic.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
require('../app/course.js');require('../app/word-index.js');
const asUrl=b=>'data:audio/mpeg;base64,'+b.toString('base64');
const fixture=file=>asUrl(fs.readFileSync('checks/fixtures/'+file+'.mp3'));
const clip=word=>{
 const [offset,length]=Dilo.wordIndex[word];
 return asUrl(fs.readFileSync('app/offline/palabras.bin').subarray(offset,offset+length));
};
(async()=>{
 const b=await start();
 const {p,errors}=await open(b,mobile);
 try{
   await install(p);
   await p.evaluate(lines=>{
     Dilo.ui.s.prefs.autoplay=true;Dilo.ui.s.prefs.quiet=false;
     const get=navigator.mediaDevices.getUserMedia;
     navigator.mediaDevices.getUserMedia=async constraints=>{
       sim.source=lines.shift()||'silent';
       return get(constraints);
     };
   },[fixture('cafe-lese'),fixture('lese'),clip('leche')]);
   await p.waitForFunction(()=>Dilo.live.phones);
   const posts=[];
   p.on('request',req=>{if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData())});
   await click(p,'live-open');
   await p.locator('#scene-choice').selectOption('terraza');
   await click(p,'live-start');
   async function listen(n){
     await p.waitForFunction(n=>window.sim.calls>=n&&document.querySelector('.mic-in-progress')||document.querySelector('.chat-error'),n,{timeout:60000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
   }
   await listen(2);
   assert.match(await p.locator('.word-interlude strong').innerText(),/leche/);
   assert.equal(await p.locator('.partner-line').count(),1);
   await shot(p,'word-loop');
   await listen(3);
   await shot(p,'word-again');
   assert.equal(await p.locator('.word-interlude').count(),1);
   assert.equal(await p.locator('.own-line').count(),1);
   await listen(4);await click(p,'live-pause');
   await shot(p,'word-continued');
   assert.equal(await p.locator('.word-interlude').count(),0);
   assert.equal(await p.locator('.own-line').count(),1);
   assert.equal(await p.locator('.partner-line').count(),2);
   assert.match(await p.locator('.drill-done').innerText(),/leche/);
   assert.equal(await p.locator('#live-count').innerText(),'1 Antwort');
   await click(p,'live-done');await clean(p);
   assert.match(await p.locator('.live-review').innerText(),/Aussprache.*Verbessert/);
   await click(p,'live-review-word');await p.waitForSelector('[data-act=live-review-word].playing');
   await click(p,'close');
   assert.equal((await report(p)).overlap,0);
   assert.equal((await report(p)).active,0);
   assert.equal(posts.filter(x=>x.includes('"op":"ask"')).length,4);
   assert(!posts.some(body=>/leche|lese|audio\/mpeg|drill/i.test(body)));
   assert.deepEqual(errors,[]);
   console.log('PASS automatic sound correction with one wrong then one improved repetition and one order',await report(p));
 }catch(e){await shot(p,'word-loop-failure');throw e}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
