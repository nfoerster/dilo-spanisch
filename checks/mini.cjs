/* Real small model, isolated browser and test relay. Exercise changing topics and correction modes. */
const {start,open,mobile,desktop,click,shot,clean}=require('./site.cjs');
const assert=require('node:assert/strict');
const {install,set,report}=require('./synthetic.cjs');
(async()=>{
 const b=await start();
 const {p,errors}=await open(b,mobile);
 try{
   await install(p);
   await p.evaluate(()=>{
     Dilo.ui.s.prefs.autoplay=true;Dilo.ui.s.prefs.quiet=true;
     // In this disposable test account begin with an unfinished grammar topic, no personal examples.
     Dilo.ui.s.recent=[{key:'live:mesa',date:Dilo.day(),ms:1500,good:0,total:0,spoken:1,live:1,mini:true,focus:'booking'}];
   });
   await p.waitForFunction(()=>Dilo.live.whisper);
   const posts=[];
   p.on('request',req=>{if(req.url().includes('/api/dilo')&&req.method()==='POST')posts.push(req.postData())});
   async function ready(){
     await p.waitForSelector('#live-input:visible,.again-actions:visible,.chat-error',{timeout:44000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
   }
   const answer=async text=>{
     await p.locator('#live-input').fill(text);
     await click(p,'live-send');await ready();
     console.log(text,'→',(await p.locator('.partner-line').last().innerText()).replaceAll('\n',' ').slice(0,104));
   };
   const count=()=>p.locator('#live-count').innerText();
   const quote=()=>p.locator('.speech-bubble').last().innerText();
   const step=async value=>assert.equal(await count(),value+' / 5');
   await click(p,'live-open');
   assert.equal(await p.locator('#scene-choice').inputValue(),'mini');
   assert.match(await p.locator('.chooser-hero').innerText(),/Reservierung/);
   await click(p,'live-start');await ready();await step(0);
   await shot(p,'mini-begin');
   await answer('Tengo una reserva en nombre de Felipe.');await step(0);
   await answer('A nombre de Felipe.');await step(0);
   await answer('Tengo una reserva a nombre de Felipe.');await step(1);
   await click(p,'live-cue','translate');await ready();await step(1);
   await answer('Para tres personas.');await step(2);
   await answer('Agua sin gas, por favor.');await step(3);
   await answer('Nada más, gracias.');await step(4);
   await answer('La cuenta, por favor.');await step(5);
   await p.waitForSelector('.again-actions');
   assert.match(await p.locator('.live-review').innerText(),/Reservierung.*geklappt/);
   await shot(p,'mini-review');
   await clean(p);
   const saved=await p.evaluate(()=>Dilo.restore(Dilo.ui.s).recent[0]);
   assert.equal(saved.live,7);
   assert.equal(saved.repaired,true);
   assert.equal(saved.focus,'booking');
   assert.equal(saved.mini,true);
   assert.equal((await report(p)).calls,0);
   await click(p,'live-again');await ready();
   await step(0);
   assert.doesNotMatch(await quote(),/Beispiel/);
   await answer('Lass uns die Zahlen üben.');
   assert.match(await quote(),/Uno/);
   await answer('Uno, dos, tres.');assert.match(await quote(),/Cuatro/);
   await answer('Ich probiere es ohne Hilfe.');assert.match(await quote(),/Drei/);
   await answer('Tres.');assert.match(await quote(),/Eins/);
   await click(p,'live-cue','hint');await ready();assert.match(await quote(),/Uno/);
   await answer('Lass uns das Café machen.');
   assert.match(await p.locator('#modal-heading').innerText(),/Caf/i);
   await click(p,'live-done');await clean(p);await click(p,'close');
   await click(p,'live-open');
   await p.locator('#scene-choice').selectOption('libre');
   await p.locator('#live-feedback').selectOption('flow');
   await click(p,'live-start');await ready();
   await answer('Me gustan viajar.');
   assert.match(await p.locator('.chat-tip').last().innerText(),/Me gusta viajar/i);
   assert.equal(await p.locator('.practice-turn').count(),0);
   await answer('Wie sage ich, ich hätte gern eine Flasche Wasser?');
   assert.match(await quote(),/agua/i);
   await answer('Quiero una botella de agua.');
   await shot(p,'mini-flow');
   await click(p,'live-done');await clean(p);await click(p,'close');
   const m=await open(b,desktop);await m.p.waitForFunction(()=>Dilo.ui.s.recent.some(r=>r.focus==='booking'&&r.repaired));
   assert(!await m.p.evaluate(()=>/felipe|una botella|la cuenta|la centro|ganzen Satz|nombre de|audio\/mpeg|blob:|transcript|pcm/i.test(JSON.stringify(localStorage))));
   await m.ctx.close();
   // A German question remains a private draft until the user actually submits it.
   await p.evaluate(()=>{Dilo.ui.s.prefs.autoplay=true;Dilo.ui.s.prefs.quiet=false});
   await click(p,'live-open');
   await p.locator('#scene-choice').selectOption('mesa');
   await p.locator('#live-style').selectOption('manual');
   await set(p,'Tengo una reserva.');
   await click(p,'live-start');
   await p.waitForSelector('[data-act=live-mic]',{timeout:40000});
   assert.equal((await report(p)).calls,0);
   await click(p,'live-mic');await ready();
   assert.match(await p.locator('#live-input').inputValue(),/una reserva/i);
   assert.equal(await p.locator('.own-line').count(),0);
   await click(p,'close');
   assert.equal((await report(p)).active,0);
   assert(!posts.some(body=>/Felipe|la cuenta|una botella|audio\/mpeg/i.test(body)));
   assert.deepEqual(errors,[]);
   console.log('PASS 5 conversational turns, skill-only sync, changing situations, grouped numbers, flow and manual preview');
 }catch(e){await shot(p,'mini-failure');throw e}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
