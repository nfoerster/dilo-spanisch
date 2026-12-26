/* A mobile browser and a PC update independent conversation records while disconnected.
   Only the local, isolated Sites test database is used. */
const {start,open,mobile,desktop,click,clean,shot,pull,origin}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await start();
 try{
   assert.equal(origin,'http://127.0.0.1:49193');
   const a=await open(browser,desktop),m=await open(browser,mobile);
   await m.p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:35000});
   async function save(p,key){
     return p.evaluate(key=>{
       const D=Dilo,s=D.ui.s,S=D.skills;
       const plan=S.choose(s,'profe',{lesson:D.byLesson[key],variant:0}),progress=S.track();
       const id=D.cloud.uid();
       S.observe(progress,plan,{attempt:true,advance:true,accepted:D.byCard[plan.target].es});
       S.commit(s,id,plan,progress);
       D.device.save();
       return id;
     },key);
   }
   await m.ctx.setOffline(true);
   const id1=await save(m.p,'pan'),id2=await save(a.p,'ayer');
   await pull(a.p);await clean(a.p);
   await m.ctx.setOffline(false);
   await pull(m.p);await clean(m.p);await pull(a.p);await clean(a.p);
   const records=p=>p.evaluate(()=>Dilo.ui.s.speaking);
   const both=await records(a.p);
   assert.deepEqual(both,await records(m.p));
   for(const id of [id1,id2])assert.equal(both.filter(row=>row.id===id).length,1);
   console.log('PASS independent updates from phone and PC retained exactly once');
   await a.ctx.close();
   const p=m.p;
   await p.route('**/api/dilo*',req=>req.abort('internetdisconnected'));
   await m.ctx.setOffline(true);
   await p.evaluate(async()=>{
     const d=Dilo;
     d.device.save=()=>true;
     d.ui.s.prefs.quiet=true;d.ui.s.prefs.autoplay=false;
     await d.live.check();
   });
   await click(p,'nav','progress');
   const current=await p.evaluate(()=>Dilo.skills.overview(Dilo.ui.s).find(e=>e.scene==='profe').lesson);
   await click(p,'live-open','profe:'+current);
   assert.equal(await p.locator('#scene-choice').inputValue(),'profe');
   await click(p,'live-variant');
   const first=p.locator('#pc-hint [data-act="one"]');
   const selected=await first.getAttribute('data-v');
   assert.equal(await p.evaluate(id=>Dilo.byCard[id].lesson,selected),current);
   await first.click();
   assert.equal(await p.evaluate(()=>Dilo.ui.run.key),'speak:'+selected);
   await click(p,'pause');await click(p,'nav','home');
   async function setup(scene){
     await click(p,'live-open');
     await p.locator('#scene-choice').selectOption(scene);
     await p.waitForSelector('#pc-hint:visible');
   }
   await setup('libre');
   const target=await first.getAttribute('data-v');
   await first.click();
   assert.equal(await p.evaluate(()=>Dilo.ui.run.key),'speak:'+target);
   await click(p,'pause');await click(p,'nav','home');
   await setup('digits');await p.locator('#pc-hint [data-act=numbers]').click();
   assert.equal(await p.evaluate(()=>Dilo.ui.modal),'numbers');
   await click(p,'close');
   await p.evaluate(()=>{
     const d=Dilo;
     d.ui.s=d.fresh();d.ui.s.prefs.quiet=true;
     d.ui.s.prefs.autoplay=false;
   });
   await setup('panaderia');await click(p,'live-variant');
   await click(p,'live-script','panaderia');
   assert.equal(await p.evaluate(()=>Dilo.ui.alt),1);
   await p.locator('dialog[open] [data-act="start"][data-v="scene:panaderia"]').click();
   await click(p,'pause');
   await setup('panaderia');await click(p,'live-script','panaderia');
   assert.equal(await p.evaluate(()=>Dilo.ui.alt),1);
   assert.equal(await p.locator('[data-act=scene-change]').count(),0);
   await p.locator('dialog .modal-illustration img').evaluate(img=>img.decode());
   assert.equal(await p.evaluate(async()=>{
     const images=Dilo.scenarios.map(sc=>{
       const img=new Image();img.src=Dilo.asset('assets/viaje-'+sc.image+'.webp');return img;
     });
     await Promise.all(images.map(img=>img.decode()));
     return images.filter(img=>img.naturalWidth>0).length;
   }),25);
   await shot(p,'offline-target');
   await click(p,'close');
   assert.deepEqual([...m.errors,...a.errors],[]);
   console.log('PASS offline free chat, specific past lesson, numbers, matching variation and paused wording');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
