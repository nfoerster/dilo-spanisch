/* Synthetic bilingual speech through the real relay and model. Audio arrives over stdin. */
const {start,open,mobile,click,shot,clean}=require('./site.cjs');
const {install,set,report}=require('./synthetic.cjs');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const model=process.argv[2]||'schnell';
const fixture=JSON.parse(readFileSync(0,'utf8'));
const audio=key=>'data:audio/mpeg;base64,'+fixture[key];
(async()=>{
 const b=await start();
 const {p,errors}=await open(b,mobile);
 try{
   await install(p);
   await p.evaluate(()=>{Dilo.ui.s.prefs.autoplay=true;Dilo.ui.s.prefs.quiet=false;Dilo.ui.s.prefs.input=''});
   await p.waitForFunction(()=>Dilo.live.whisper);
   const posts=[];
   p.on('request',req=>{if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData())});
   const have=async selector=>{
     await p.waitForSelector(selector+':visible,.chat-error',{timeout:90000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
   };
   const rows=async n=>{
     await p.waitForFunction(i=>document.querySelectorAll('.speech-bubble').length>=i||document.querySelector('.chat-error'),n,{timeout:85000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
     console.log('Turn',n,(await p.locator('.partner-line').last().innerText()).replaceAll('\n',' ').slice(0,200));
   };
   const asks=()=>posts.filter(x=>x.includes('"op":"ask"')).length;
   const say=async text=>{
     if(await p.locator('[data-act=live-pause]:visible').count())await click(p,'live-pause');
     if(!await p.locator('#live-input:visible').count())await click(p,'live-keyboard');
     await p.locator('#live-input').fill(text);
     await click(p,'live-send');
   };
   const fits=async()=>{
     for(const width of [320,360,393,820,1366]){
       await p.setViewportSize({width,height:width===320?590:830});
       const bad=await p.evaluate(()=>[Dilo.dialog,...Dilo.dialog.querySelectorAll('#chat-foot,#chat-feed,button,select,.speech-bubble,.coach-actions,.chat-tip')].filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+3).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
       assert.deepEqual(bad,[],String(width)+' px '+JSON.stringify(bad));
     }
     await p.setViewportSize(mobile.viewport);
   };
   await click(p,'live-open');
   assert.equal(await p.locator('#live-feedback').inputValue(),'repeat');
   await p.locator('#scene-choice').selectOption('mesa');
   await p.locator('#live-model').selectOption(model);
   await shot(p,'coach-pick');
   await set(p,audio('ask'));
   await click(p,'live-start');
   await rows(1);
   await have('.mic-in-progress');
   await rows(2);
   await set(p,audio('mistake'));
   const first=await p.locator('.speech-bubble p[lang="es"]').first().innerText();
   assert.equal(await p.locator('.speech-bubble p[lang="es"]').last().innerText(),first);
   assert(await p.locator('.chat-de').last().innerText());
   assert.equal(asks(),2);
   await shot(p,'coach-german');
   await have('.mic-in-progress');
   await rows(3);
   await set(p,'silent');
   await have('.mic-in-progress');
   console.log('Whisper',await p.locator('.own-line').allTextContents());
   assert.equal(asks(),3);
   assert.match(await p.locator('.own-line').last().innerText(),/Tengo una reserva en nombre de Ana/i);
   assert.match(await p.locator('.chat-tip mark').last().innerText(),/^a$/i);
   assert.match(await p.locator('.speech-bubble p[lang=es]').last().innerText(),/^a nombre de/i);
   assert.equal(await p.locator('#live-count').innerText(),'1 Antwort');
   await shot(p,'coach-live');await fits();
   await click(p,'live-pause');
   assert.equal((await report(p)).active,0);
   // A spurious transcript can be replaced without losing the previous question.
   await click(p,'live-undo');
   assert.match(await p.locator('#live-input').inputValue(),/en nombre/i);
   assert.equal(await p.locator('.chat-tip').count(),0);
   await say('Tengo una reserva en nombre de Ana.');
   await rows(3);
   assert.equal(await p.locator('#live-count').innerText(),'1 Antwort');
   await click(p,'live-cue','slow');
   await rows(4);
   assert.match(await p.locator('.speech-bubble').last().innerText(),/a nombre de Ana/i);
   // In text mode, avoid waiting for every German and Spanish clip in this test.
   await p.evaluate(()=>Dilo.ui.s.prefs.autoplay=false);
   await say('En nombre de Ana.');
   await rows(5);
   assert.match(await p.locator('.chat-tip').last().innerText(),/wieder/);
   assert.equal(await p.locator('.resolved').count(),0);
   await say('Warum a und nicht en nombre de?');
   await rows(6);
   assert.match(await p.locator('.coach-lead').last().innerText(),/Auftrag/);
   await say('A nombre de Ana.');
   await rows(7);
   assert.match(await p.locator('.partner-line').last().locator('.resolved').innerText(),/erste Teil passt/);
   assert.match(await p.locator('.speech-bubble').last().innerText(),/ganzen Satz/);
   await shot(p,'coach-whole');
   await say('Tengo una reserva a nombre de Ana.');
   await rows(8);
   assert.match(await p.locator('.partner-line').last().locator('.resolved').innerText(),/Genau, so passt es/);
   assert.equal(await p.locator('#live-count').innerText(),'4 Antworten');
   assert.equal(await p.evaluate(()=>Dilo.ui.s.recent[0].repaired),true);
   assert.doesNotMatch(await p.locator('.speech-bubble').last().innerText(),/Nachsprechen|Sag erst/);
   await shot(p,'coach-back');
   await say('Para tres personas.');
   await rows(9);
   assert.equal(await p.locator('.partner-line').last().locator('.chat-tip').count(),0);
   await say('¿Dónde está la centro?');
   await rows(10);
   assert.match(await p.locator('.chat-tip').last().innerText(),/el centro/);
   await click(p,'live-cue','change');await rows(11);
   await say('Ich möchte lieber das Café üben.');
   await rows(12);
   assert.equal(await p.locator('#modal-heading').innerText(),await p.evaluate(()=>Dilo.byScene.terraza.title));
   await say('Ich weiß nicht.');
   await rows(13);
   assert.match(await p.locator('.speech-bubble').last().innerText(),/Beispiel/);
   await say('Un café con leche, por favor.');
   await rows(14);
   await say('Stopp.');
   await have('.live-review');
   await click(p,'live-done');await clean(p);
   await shot(p,'coach-recap');
   assert.match(await p.locator('.live-review').innerText(),/Verbessert/);
   assert.equal(await p.locator('.live-review .review-line').filter({hasText:'Verbessert'}).count(),1);
   assert.equal((await report(p)).active,0);
   assert.equal((await report(p)).overlap,0);
   await click(p,'live-again');
   await rows(15);
   assert.equal(await p.locator('.partner-line').last().locator('[data-act=live-reveal][data-v$="-example"]').count(),0);
   await click(p,'close');await clean(p);
   assert.equal(await p.evaluate(()=>/en nombre de|a nombre de|para tres personas|la centro|ganzen Satz|café con leche|audio\/mpeg|blob:|transcript|pcm/i.test(JSON.stringify(localStorage))),false);
   assert(!posts.some(body=>/en nombre de|a nombre de|café con le|la centro|Ganzen Satz|audio\/mpeg/i.test(body)));
   assert.deepEqual(errors,[]);
   console.log('PASS coaching conversation, German asides, spoken correction, retries, restored scene, recap, privacy',await report(p));
 }catch(e){
   await shot(p,'coach-failure');
   console.log('Last screen',(await p.locator('dialog').first().innerText()).slice(-400));
   throw e;
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
