/* Synthetic mic → encrypted relay → local phone models → word drill → same task. */
const {start,open,mobile,click,shot,clean}=require('./site.cjs');
const {install,set,report}=require('./synthetic.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
require('../app/course.js');require('../app/word-index.js');
const asUrl=b=>'data:audio/mpeg;base64,'+b.toString('base64');
const fixture=file=>asUrl(fs.readFileSync('checks/fixtures/'+file+'.mp3'));
const clip=word=>{
 const [offset,length]=Dilo.wordIndex[word];
 return asUrl(fs.readFileSync('app/offline/palabras.bin').subarray(offset,offset+length));
};
const sentence='Un café con leche, por favor.';
const wait=async (p,selector)=>p.waitForSelector(selector,{timeout:85000});
const same=p=>p.evaluate(()=>[Dilo.ui.run?.at,Dilo.ui.run?.spoken,Dilo.ui.run?.good]);
const fits=async p=>assert(await p.evaluate(()=>{
 const d=document.getElementById('word-drill');
 return d.scrollWidth<=d.clientWidth+1&&d.clientWidth<=innerWidth&&d.clientHeight<=innerHeight;
}));
(async()=>{
 const b=await start();
 let p;
 try{
   const tab=await open(b,mobile);p=tab.p;
   await install(p);
   await p.waitForFunction(()=>Dilo.live.phones);
   const posts=[];
   p.on('request',req=>{
     if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData());
   });
   await p.evaluate(()=>{
     const s=Dilo.ui.s;s.prefs.autoplay=true;s.prefs.quiet=false;
     delete s.pending['cards:smart'];Dilo.begin('cards:smart',{ids:['cafe-3'],format:'flash'});
   });
   const before=await same(p);
   await set(p,fixture('cafe-lese'));
   await click(p,'mic');
   await wait(p,'.speech-result');
   console.log('Card',await p.locator('.speech-result').innerText());
   assert.equal(await p.locator('.drill-brief strong').innerText(),'leche');
   assert.equal(await p.locator('.drill-brief mark').innerText(),'ch');
   assert.match(await p.locator('.drill-note').innerText(),/„s“.*tsch/);
   await p.waitForFunction(()=>sim.played>0);
   await shot(p,'phonetics-card',true);
   await click(p,'drill-open');
   await wait(p,'#word-drill[open]');
   await fits(p);await shot(p,'phonetics-retry');
   assert.equal(await p.locator('.word-choice').count(),6);
   assert.match(await p.locator('#drill-source').innerText(),/Lautprüfung/);
   assert.match(await p.locator('[data-act=drill-mine]').innerText(),/Ausschnitt/);
   const played=[];
   for(const action of ['drill-mine','drill-hear','drill-slower']){
     await click(p,action);await p.waitForSelector('[data-act='+action+'].playing');
     played.push(await p.evaluate(()=>[...sim.playing].find(x=>!x.paused&&!x.ended)?.src));
   }
   assert.equal(new Set(played).size,3);
   assert.match(await p.locator('#drill-source').innerText(),/Zwei Stimmen/);
   await set(p,fixture('lese'));
   await click(p,'drill-record');await wait(p,'.drill-status');
   console.log('First retry',await p.locator('.drill-status').innerText());
   assert.match(await p.locator('.drill-status').innerText(),/„ch“.*|tsch/);
   await p.setViewportSize({width:320,height:640});await fits(p);await shot(p,'phonetics-small');
   await p.setViewportSize(mobile.viewport);
   await set(p,clip('leche'));await click(p,'drill-record');
   await wait(p,'.drill-status');
   console.log('Second retry',await p.locator('.drill-status').innerText());
   assert.equal(await p.locator('.drill-status.right').count(),1);
   await shot(p,'phonetics-good');
   assert.deepEqual(await same(p),before);
   await set(p,sentence);await click(p,'drill-sentence');
   await wait(p,'.speech-result.positive');
   assert.deepEqual(await same(p),before);
   await click(p,'grade-auto');await wait(p,'.finish');
   assert.deepEqual(await p.evaluate(()=>[Dilo.ui.last.spoken,Dilo.ui.last.good]),[1,1]);
   await click(p,'nav','home');
   // A passive dictionary entry supports self-started practice. Permission and cancel
   // paths must close every temporary stream and leave its parent modal intact.
   await p.evaluate(()=>Dilo.cardModal('cafe-3'));
   await click(p,'drill-card');await wait(p,'#word-drill[open]');
   await click(p,'drill-pick','1');
   assert.equal(await p.locator('.drill-target h3').innerText(),'café');
   await set(p,'denied');await click(p,'drill-record');await wait(p,'.drill-status[role=alert]');
   assert.match(await p.locator('.drill-status').innerText(),/Mikrofonzugriff/);
   await set(p,'delayed');await click(p,'drill-record');await click(p,'drill-cancel');
   await p.keyboard.press('Escape');
   await p.waitForTimeout(1250);
   assert.equal((await report(p)).active,0);
   assert.equal(await p.locator('[data-act=drill-card]:visible').count(),1);
   await click(p,'close');
   await p.evaluate(()=>{delete Dilo.ui.s.pending['scene:terraza']});
   await click(p,'nav','scenes');await click(p,'scene','terraza');
   await set(p,fixture('cafe-lese'));await click(p,'start','scene:terraza');
   await wait(p,'.speech-result');
   assert.equal(await p.locator('.drill-brief mark').innerText(),'ch');
   await click(p,'drill-open');await wait(p,'#word-drill[open]');
   await set(p,clip('leche'));await click(p,'drill-record');await wait(p,'.drill-status.right');
   await set(p,sentence);await click(p,'drill-sentence');await wait(p,'.speech-result.positive');
   assert.equal(await p.evaluate(()=>Dilo.ui.run.at),0);
   await click(p,'grade-auto');await click(p,'pause');await clean(p);
   await click(p,'nav','home');
   await click(p,'live-open');
   await p.locator('#live-model').selectOption('schnell');
   await p.locator('#live-style').selectOption('auto');
   await set(p,fixture('cafe-lese'));await click(p,'live-start');
   await wait(p,'.own-line');await set(p,'silent');
   await wait(p,'.mic-in-progress');
   assert.match(await p.locator('.own-line').innerText(),/leche/i);
   assert.equal(await p.locator('.live-drill mark').innerText(),'ch');
   await shot(p,'phonetics-chat');
   await click(p,'drill-open','row-1');await wait(p,'#word-drill[open]');
   assert.equal((await report(p)).active,0);
   await set(p,clip('leche'));await click(p,'drill-record');
   await wait(p,'.drill-status.right');
   await p.setViewportSize({width:1366,height:840});await fits(p);await shot(p,'phonetics-desktop');
   await click(p,'drill-back');
   assert.equal(await p.locator('.own-line').count(),1);
   assert.equal((await report(p)).active,0);
   assert.equal(await p.locator('.live-drill .drill-done').count(),1);
   // Check a private draft before sending it. Editing must discard the voice feedback.
   await p.setViewportSize(mobile.viewport);
   await set(p,fixture('cafe-lese'));
   await click(p,'live-mic');await wait(p,'#live-input');
   assert.match(await p.locator('#live-input').inputValue(),/leche/i);
   assert.equal(await p.locator('#chat-foot .drill-brief mark').innerText(),'ch');
   await shot(p,'phonetics-draft');
   await click(p,'drill-open','draft');await wait(p,'#word-drill[open]');
   await click(p,'drill-back');
   assert.equal(await p.locator('.own-line').count(),1);
   await p.locator('#live-input').fill('Un té, por favor.');
   assert.equal(await p.locator('#chat-foot .drill-brief').count(),0);
   await click(p,'live-done');await clean(p);
   assert.equal(await p.evaluate(()=>/café con leche|café con lese|audio\/wav|audio\/mpeg|blob:|transcript|pcm|drill|ctc/i.test(JSON.stringify(localStorage))),false);
   assert(!posts.some(body=>/café con le|„ch“|„s“|audio\/mpeg/i.test(body)));
   assert.deepEqual(tab.errors,[]);
   assert.equal((await report(p)).active,0);
   assert.equal((await report(p)).overlap,0);
   console.log('PASS pronunciation in cards, guided speech and live, word retries, replay and privacy',await report(p));
 }catch(e){
   if(p){await shot(p,'phonetics-error');console.log((await p.locator('body').innerText()).slice(-900))}
   throw e;
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
