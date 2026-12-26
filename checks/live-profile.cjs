/* Real tutor, synthetic progress and test account only. The chat transport stays intact. */
const {start,open,mobile,desktop,click,clean,shot,pull,origin}=require('./site.cjs');
const assert=require('node:assert/strict');
const model=process.argv[2]||'schnell';
(async()=>{
 const b=await start();
 const {p,errors}=await open(b,mobile);
 try{
   assert.equal(new URL(p.url()).origin,origin);
   await p.evaluate(()=>{
     const d=Dilo,s=d.ui.s;
     if(location.origin!=='http://127.0.0.1:49193')throw Error('Use test server only');
     s.prefs.quiet=true;
     s.speaking=(s.speaking||[]).filter(r=>!['barco','maleta','panaderia','picnic','recuerdos'].includes(r.scene));
     delete s.done['scene:maleta'];
     for(const k of ['salida-3','reserva-3','puerto-3','viento-4']){
       d.schedule(s,k,'good',d.shift(d.day(),-1));
       d.schedule(s,k,'good',d.day());
     }
     // Two prior rounds of unassisted answers. The next one must be more challenging.
     const S=d.skills;
     for(const variant of [2,1]){
       const next=S.choose(s,'barco',{variant}),progress=S.track();
       for(const text of ['Para tres personas.','¿Cuánto dura el paseo?','¿Y si vamos mañana?'])
         S.observe(progress,next,{accepted:text,attempt:true,advance:true});
       S.commit(s,d.cloud.uid(),next,progress);
     }
     d.device.save();
     window.trace=[];
     const original=d.talk.request;
     d.talk.request=async(payload,...args)=>{
       const r=await original(payload,...args);
       const {scene,level,coaching,words}=payload;
       trace.push({scene:r.scene||scene,level:r.level||level,variant:coaching.plan?.variant,known:coaching.plan?.known?.length,
                   assisted:!!coaching.plan?.assisted,simplify:!!coaching.plan?.simplify,
                   ask:!!coaching.plan?.challenge,hard:!!r.challenge,support:!!r.support,
                   reply:r.es,opening:!!r.reset,words:words.length});
       return r;
     };
   });
   await p.waitForFunction(()=>Dilo.live.whisper);await clean(p);
   const other=await open(b,desktop);
   async function ready(){
     await p.waitForSelector('#live-input:visible,.again-actions:visible,.chat-error',{timeout:94000});
     if(await p.locator('.chat-error').count())throw Error(await p.locator('.chat-error').innerText());
     return p.evaluate(()=>trace.at(-1));
   }
   async function answer(text){
     await p.locator('#live-input').fill(text);
     await click(p,'live-send');const event=await ready();
     console.log(event.scene,event.level,text,'=>',event.reply);
     return event;
   }
   async function choose(scene){
     await click(p,'live-open');
     await p.locator('#scene-choice').selectOption(scene);
     await p.locator('#live-model').selectOption(model);
     return p.locator('.live-plan').innerText();
   }
   async function end(){
     await click(p,'live-done');await clean(p);
     await click(p,'close');
   }
   const first=await choose('maleta');
   assert.match(first,/Einfach/);
   assert.match(first,/maleta/i);
   const captions=new Set();
   for(let i=0;i<3;i++){
     captions.add(await p.locator('.chooser-hero').innerText());
     await click(p,'live-variant');
   }
   assert.equal(captions.size,3);
   await shot(p,'profile-start');
   await click(p,'live-start');
   let startLine=await ready();assert.equal(startLine.level,'basic');assert(startLine.opening);
   await click(p,'live-reveal','0-example');
   let supported=await answer('No encuentro mi maleta.');
   assert(supported.simplify&&supported.assisted&&!supported.hard);
   const detail=await answer('Es de color naranja.');
   assert.doesNotMatch(detail.reply,/naranja o|o naranja/i);
   await shot(p,'profile-bag');
   await end();
   const picker=await choose('barco');assert.match(picker,/A2/);
   await shot(p,'profile-plus');
   await click(p,'live-start');
   startLine=await ready();
   assert.equal(startLine.level,'plus');assert.equal(startLine.variant,0);assert(startLine.known>=2);
   assert.equal(await p.locator('#live-stage').innerText(),'A2');
   await answer('Para tres personas.');
   const harder=await answer('Quiero salir a las once.');
   assert(harder.hard&&harder.ask);assert.match(harder.reply,/fuera|cubierta|exterior/i);
   const noMore=await answer('Prefiero ir dentro.');
   assert(!noMore.hard);assert.equal(noMore.reply.split('?').length,2);
   assert.match(noMore.reply,/pagar|le doy los billetes aquí/i);
   await shot(p,'profile-twist');
   const help=await answer('Was heißt das?');
   assert(help.support);
   assert.equal(await p.locator('#live-stage').innerText(),'A1');
   const next=await answer('De acuerdo.');
   assert.equal(next.level,'normal');assert(next.assisted&&next.simplify&&!next.hard);
   assert.match(next.reply,/billetes/i.test(noMore.reply)?/aquí tiene los billetes/i:/efectivo o con tarjeta/i);
   assert(next.reply.split(/\s+/).length<=10);assert.doesNotMatch(next.reply,/WhatsApp|email/i);
   await answer('Lass uns in die Bäckerei gehen.');
   assert.match(await p.locator('#modal-heading').innerText(),/Bäckerei/);
   const switched=await p.evaluate(()=>trace.at(-1));
   assert(switched.opening&&switched.scene==='panaderia');
   const bread=await answer('Una barra de pan, por favor.');
   assert.equal(bread.level,'basic');
   assert.equal(await p.locator('#live-stage').innerText(),'Einfach');
   await shot(p,'profile-bakery');
   await end();
   await pull(other.p);
   const evidence=async page=>page.evaluate(()=>{
     const d=Dilo,db=JSON.stringify(localStorage);
     return {newest:['maleta','barco','panaderia'].map(key=>{
       const v=d.skills.recent(d.ui.s,key)[0];
       return [key,v.id,v.free,v.guided,v.errors,v.help,v.variant,v.used,v.aided];
     }),leak:/No encuentro mi maleta|Prefiero ir dentro|tres personas|barra de pan|audio\/mpeg|transcript|pcm/i.test(db)};
   });
   const progress=await evidence(p);
   assert(!progress.leak);assert.deepEqual(await evidence(other.p),progress);
   assert.equal(progress.newest[0][3],1);assert.equal(progress.newest[1][5],1);
   await click(other.p,'nav','progress');
   await other.p.locator('.chat-profile').scrollIntoViewIfNeeded();
   await shot(other.p,'profile-history');
   await other.ctx.close();
   // A previous lesson can be reopened through its own practice record even
   // when the course path currently points at a different lesson.
   await p.evaluate(()=>Dilo.live.handle('live-open','profe:pan'));
   await p.locator('#live-model').selectOption(model);
   const lessonGoals=new Set();
   let target=false;
   for(let i=0;i<6;i++){
     const goal=await p.locator('.chooser-hero p').innerText();
     assert.match(goal,/Brot und Gebäck/);lessonGoals.add(goal);
     if(goal.includes('Stangenbrot'))target=true;
     await click(p,'live-variant');
   }
   assert(target&&lessonGoals.size===6);
   for(let i=0;i<6&&!((await p.locator('.chooser-hero p').innerText()).includes('Stangenbrot'));i++)await click(p,'live-variant');
   assert.match(await p.locator('.chooser-hero p').innerText(),/Stangenbrot/);
   await click(p,'live-start');
   const lesson=await ready();
   assert.equal(lesson.scene,'profe');assert.equal(lesson.reply,'¿Cómo se dice en español?');
   assert.doesNotMatch(await p.locator('.speech-bubble').innerText(),/barra de pan/);
   const bakeryNext=await answer('Una barra de pan, por favor.');
   assert.match(bakeryNext.reply,/dulce|una barra/i);
   await end();
   const learned=await p.evaluate(()=>Dilo.skills.recent(Dilo.ui.s,'profe')[0]);
   assert.equal(learned.target,'pan-1');assert.equal(learned.free,1);
   console.log('PASS all six lesson goals, unprompted recall and credit for the spoken expression');
   for(const [lesson,id,phrase] of [['repite','repite-3','No entiendo.'],['diez','diez-3','ocho']]){
     await p.evaluate(lesson=>Dilo.live.handle('live-open','profe:'+lesson),lesson);
     await p.locator('#live-model').selectOption(model);
     const goal=await p.evaluate(id=>Dilo.byCard[id].de,id);
     for(let i=0;i<6&&!(await p.locator('.chooser-hero p').innerText()).includes('„'+goal+'“');i++)
       await click(p,'live-variant');
     assert((await p.locator('.chooser-hero p').innerText()).includes('„'+goal+'“'));
     await click(p,'live-start');assert.equal((await ready()).reply,'¿Cómo se dice en español?');
     const reply=await answer(phrase);
     assert(!reply.support);
     if(phrase==='ocho'){
       assert.match(reply.reply,/billetes|adónde/i);
       assert.doesNotMatch(reply.reply,/seis|siete/i);
       const train=await answer('Ocho billetes a Madrid, por favor.');
       assert.doesNotMatch(train.reply,/billetes de (50|100|cincuenta|cien)|monedas|banco/i);
     }
     await end();
     const evidence=await p.evaluate(()=>Dilo.skills.recent(Dilo.ui.s,'profe')[0]);
     assert.equal(evidence.target,id);assert(evidence.free>=1);assert(evidence.used.includes(id));
   }
   console.log('PASS one-word recall and Spanish help request when that is the actual lesson goal');
   assert.deepEqual(errors,[]);
   console.log('PASS real tutor, changing goal, transfer, A2, help, new subject and cross-device progress');
 }catch(e){await shot(p,'profile-failure');throw e}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
