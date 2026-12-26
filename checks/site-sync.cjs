/* Idempotence, same-lesson conflicts and role isolation in the local test database. */
const {start,open,mobile,desktop,click,clean,shot,state,pull,origin}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
   const a=await open(b,desktop),m=await open(b,mobile);
   const p=m.p,q=a.p;
   const api=origin+'/api/dilo';
   const none=await b.newContext();
   for(const path of ['', '?what=tutor','?what=result&job='+'0'.repeat(32)]){
     assert.equal((await none.request.get(api+path)).status(),401);
   }
   assert.equal((await none.request.post(api,{data:{op:'stop',session:'0'.repeat(32)},headers:{'x-dilo-relay':'a'.repeat(64)}})).status(),403);
   assert.equal((await a.ctx.request.post(api,{data:{op:'poll',session:'0'.repeat(32),pub:'A'.repeat(400),phase:'ready'},headers:{'x-dilo-app':'1'}})).status(),403);
   assert.equal((await a.ctx.request.post(api,{data:{op:'clear',job:'1'.repeat(32)},headers:{'x-dilo-app':'1','x-dilo-scope':'b'.repeat(64)}})).status(),403);
   assert.equal((await a.ctx.request.post(api,{data:{op:'clear',job:'1'.repeat(32)}})).status(),403);
   await none.close();
   console.log('PASS account and relay roles');
   const current=await (await a.ctx.request.get(api)).json();
   const unwanted=await q.evaluate(()=>{const d=Dilo,v=d.fresh();d.skills.commit(v,d.cloud.uid(),d.skills.choose(v),d.skills.track());return v});
   unwanted.speaking[0].transcript='This field must never enter a progress snapshot';
   const invalidProfile=await a.ctx.request.post(api,{data:{op:'save',rev:current.rev+500,
     change:'f'.repeat(32),snapshot:unwanted},headers:{'x-dilo-app':'1','x-dilo-scope':current.scope}});
   assert.equal(invalidProfile.status(),400);
   console.log('PASS server rejected open-text field in progress profile');
   // Drop just the successful reply, preserving the committed change server-side.
   let lost=0;
   await p.route('**/api/dilo',async route=>{
     if(lost||route.request().method()!=='POST')return route.continue();
     const r=await route.fetch();
     assert.equal(r.status(),200);
     lost++;await route.abort('failed');
   });
   const before=await state(p);
   await p.evaluate(()=>{const D=Dilo;const day=D.dayRecord(D.ui.s);day.ms+=3170;day.steps+=1;D.device.save()});
   await pull(p);
   assert(lost);
   const snapshot=(await m.ctx.request.get(api)).status();assert.equal(snapshot,200);
   await pull(q);
   await q.evaluate(()=>{const D=Dilo;D.dayRecord(D.ui.s).ms+=1310;D.device.save()});
   await pull(q);await clean(q);
   await pull(p);await clean(p);await pull(q);
   assert.equal((await state(q)).stats.ms,before.stats.ms+3170+1310);
   assert.equal((await state(p)).stats.ms,before.stats.ms+3170+1310);
   console.log('PASS lost reply did not duplicate time');
   // Controlled divergent changes to an open exercise.
   await m.ctx.setOffline(true);
   for(const [page,offset] of [[p,11],[q,31]]){
     await page.evaluate(offset=>{
        const D=Dilo,s=D.ui.s,r=s.pending['lesson:agua']??=D.build(s,'lesson','agua');
        r.at=offset===11?2:3;r.updated=Date.now();r.ms+=offset;D.dayRecord(s).ms+=offset;D.device.save();
     },offset);
   }
   await pull(q);await clean(q);
   await m.ctx.setOffline(false);
   await pull(p);await p.waitForFunction(()=>Dilo.cloud.state.clash);
   await p.locator('.mobile-top .cloud-chip').click();await shot(p,'clash');
   await click(p,'cloud-use','remote');
   await clean(p);
   assert.equal(await p.evaluate(()=>Dilo.ui.s.pending['lesson:agua'].at),3);
   await p.reload();await p.waitForSelector('html[data-ready]');
   assert.equal(await p.evaluate(()=>Dilo.ui.s.pending['lesson:agua'].at),3);
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith('.other')))).pending['lesson:agua'].at),2);
   console.log('PASS conflict choice and recovery copy');
   assert.deepEqual([...a.errors,...m.errors],[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
