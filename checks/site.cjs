/* Integration tests use the isolated local Sites preview and simulated sign-in only. */
const {start}=require('./browser.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const origin='http://127.0.0.1:49193',url=origin+'/lernen/';
const mobile={isMobile:true,hasTouch:true,viewport:{width:393,height:851},deviceScaleFactor:1,locale:'de-DE',
 userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'};
const desktop={viewport:{width:1366,height:840},locale:'de-DE'};
function click(p,a,v){return p.locator('[data-act="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().click()}
async function shot(p,n,full=false){await p.screenshot({path:path.resolve('.qa',n+'.png'),fullPage:full})}
async function open(b,opts){
 const ctx=await b.newContext(opts),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(18000);
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,200))});
 p.on('response',resp=>{if(resp.status()>=400&&![409].includes(resp.status()))console.log('HTTP',resp.status(),resp.url().split('?')[0])});
 await p.goto(origin+'/');await p.waitForSelector('html[data-ready]');
 const visible=await p.locator('.hero-go').count();
 if(!visible)console.log('Body', (await p.locator('body').innerText()).slice(0,200));
 assert(visible);
 await p.waitForFunction(()=>window.Dilo.cloud.state.account && !document.body.innerText.includes('PC wird gesucht'));
 return {p,ctx,errors};
}
const pull=p=>p.evaluate(()=>Dilo.cloud.sync(true));
const clean=p=>p.waitForFunction(()=>!Dilo.cloud.state.dirty&&!Dilo.cloud.state.clash);
const state=p=>p.evaluate(()=>({status:Dilo.cloud.state,marks:Dilo.ui.s.marks,pending:Object.keys(Dilo.ui.s.pending),
 active:Dilo.newest(Dilo.ui.s)?.at,goal:Dilo.ui.s.prefs.goal,stats:Dilo.stats(Dilo.ui.s)}));
module.exports={open,click,clean,shot,state,pull,desktop,mobile,origin,url,start};
if(require.main===module)(async()=>{
 const b=await start(['--autoplay-policy=no-user-gesture-required']);
 try{
   const a=await open(b,desktop),m=await open(b,mobile);
   console.log('Initial',JSON.stringify(await state(a.p)));
   await shot(a.p,'pc-home');await shot(m.p,'handy-home',true);
   await click(m.p,'live-open');await shot(m.p,'handy-picker');
   await click(m.p,'close');await m.p.locator('.mobile-top .cloud-chip').click();await shot(m.p,'handy-sync');
   await click(m.p,'cloud-pack');await m.p.waitForFunction(()=>Dilo.pack.ready(),null,{timeout:45000});await shot(m.p,'handy-ready');
   console.log('Worker, pack',await m.p.evaluate(async()=>[navigator.serviceWorker.controller?.scriptURL,Dilo.pack.ready(),(await caches.keys()).length]));
   await click(m.p,'close');
   await m.ctx.setOffline(true);
   await m.p.reload();await m.p.waitForSelector('html[data-ready]');
   await m.p.waitForFunction(()=>Dilo.pack.ready());
   console.log('Offline restart',JSON.stringify(await state(m.p)));
   await m.p.evaluate(()=>{
     const D=Dilo;
     const topic=D.lessons.find(t=>!D.ui.s.pending['lesson:'+t.id]);
     D.begin('lesson:'+topic.id);
   });
   await m.p.locator('#work-card').waitFor();
   await m.p.waitForTimeout(500);
   console.log('audio+model offline',await m.p.evaluate(async()=>{
     const sound=await Dilo.pack.clip(Dilo.voiceMap.a['¡Hola!']);
     const ctx=new AudioContext(),audio=await (await fetch(sound)).arrayBuffer(),clip=await ctx.decodeAudioData(audio);
     const model=await Dilo.pack.prepareSpeech(),answer=await Dilo.speech.recognize(Dilo.device.pack([clip.getChannelData(0)],clip.sampleRate).pcm,true);
     await ctx.close();return {duration:clip.duration,model,answer};
   }));
   await shot(m.p,'handy-offline');
   await m.p.locator('.mark').first().click();
   // A previous run may have left due cards. A warm-up then precedes the first learn card.
   if(await m.p.evaluate(()=>Dilo.stage().warmup)){
     await click(m.p,'reveal');await click(m.p,'grade','good');
   }else await m.p.locator('.next').first().click();
   await click(m.p,'pause');
   console.log('Offline actions',JSON.stringify(await state(m.p)));
   await a.p.evaluate(()=>{Dilo.ui.s.prefs.goal=Dilo.ui.s.prefs.goal===10?5:10;Dilo.device.save()});
   await pull(a.p);await clean(a.p);
   await m.ctx.setOffline(false);await pull(m.p);await clean(m.p);await pull(a.p);
   const one=await state(a.p),two=await state(m.p);
   console.log('After concurrent sync',JSON.stringify(one),JSON.stringify(two));
   assert.deepEqual(one,two);
   assert(one.active>=1);
   console.log('PASS isolated site',a.errors,m.errors);
   assert.deepEqual([...a.errors,...m.errors],[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
