/* Start the PWA in a fresh browser process after the connection is gone. */
const {chromium}=require('playwright');
const {origin,url,mobile,click,shot}=require('./site.cjs');
const {install:installAudio,set,report}=require('./synthetic.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const dir=path.resolve('.qa','pwa-profile-'+Date.now());
 const launch=offline=>chromium.launchPersistentContext(dir,{channel:'msedge',headless:true,offline,...mobile});
 let ctx=await launch(false);
 try{
  let p=ctx.pages()[0]||await ctx.newPage();p.setDefaultTimeout(25000);
  await p.goto(origin+'/');await p.waitForSelector('html[data-ready]');await p.waitForSelector('.hero-go');
  const dev=await ctx.newCDPSession(p);
  const manifest=await dev.send('Page.getAppManifest');
  const app=JSON.parse(manifest.data);
  console.log('Manifest',app.name,app.start_url,app.display,app.icons.map(i=>i.sizes),manifest.errors.map(e=>e.message));
  assert.equal(app.start_url,'/lernen/');assert.equal(app.display,'standalone');assert(!manifest.errors.some(e=>e.critical));
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  const install=await dev.send('Page.getInstallabilityErrors').catch(()=>({installabilityErrors:[]}));
  console.log('Installation',install.installabilityErrors?.map(e=>e.errorId));
  await p.locator('.mobile-top .cloud-chip').click();
  await click(p,'cloud-pack');await p.waitForFunction(()=>Dilo.pack.ready(),null,{timeout:45000});
  const total=await p.evaluate(async()=>{
    const cache=await caches.open('dilo-media-'+Dilo.catalog.mediaTag);
    return (await cache.keys()).length;
  });
  assert.equal(total,27);
  const before=await p.evaluate(()=>Dilo.cloud.state.rev);
  assert(before>0);await ctx.close();
  ctx=await launch(true);p=ctx.pages()[0]||await ctx.newPage();p.setDefaultTimeout(22000);
  await p.goto(url);await p.waitForSelector('html[data-ready]');
  await p.waitForFunction(()=>Dilo.pack.ready());
  const info=await p.evaluate(async()=>{
    const d=Dilo;
    const audio=await d.pack.clip(d.voiceMap.a['Un café con leche, por favor.']);
    const ctx=new AudioContext(),buf=await ctx.decodeAudioData(await (await fetch(audio)).arrayBuffer());
    const loaded=await d.pack.prepareSpeech();
    const raw=d.device.pack([buf.getChannelData(0)],ctx.sampleRate);
    const recognition=await d.speech.recognize(raw.pcm,true);
    await ctx.close();
    return {account:d.cloud.state.account,revision:d.cloud.state.rev,online:navigator.onLine,
      offline:d.pack.ready(),words:recognition.text,loaded};
  });
  console.log('Restart',info);assert(info.offline&&info.loaded&&info.account&&!info.online);assert(info.revision>=before);
  assert(info.words.includes('leche'));
  await installAudio(p);
  assert.equal(await p.evaluate(()=>Dilo.mic.path()),'browser');
  await p.evaluate(()=>Dilo.begin('cards:offlinecheck',{ids:['agua-1'],format:'flash'}));
  // The preceding mobile session may have synced quiet mode to this new offline profile.
  if(await p.evaluate(()=>Dilo.ui.s.prefs.quiet)){
    assert.equal(await p.locator('[data-act=mic]').count(),0);
    await click(p,'quiet');
  }
  await set(p,'Agua sin gas.');await click(p,'mic');
  await p.waitForSelector('.speech-result.positive');
  assert.match(await p.locator('.speech-result').innerText(),/Browser/);
  await click(p,'drill-open');await p.waitForSelector('#word-drill[open]');
  assert.match(await p.locator('#drill-source').innerText(),/Wortvergleich im Browser/);
  await click(p,'drill-pick','2');
  await click(p,'drill-hear');await p.waitForSelector('[data-act=drill-hear].playing');
  await click(p,'drill-slower');await p.waitForSelector('[data-act=drill-slower].playing');
  assert.equal(await p.locator('.drill-target h3').innerText(),'gas');
  await click(p,'drill-close');await p.waitForSelector('#word-drill:not([open])',{state:'attached'});
  await click(p,'grade-auto');await p.waitForSelector('.finish');
  await click(p,'nav','home');
  assert.equal((await report(p)).active,0);
  await click(p,'nav','scenes');await click(p,'scene','terraza');
  await click(p,'preview','');await p.waitForTimeout(1400);
  await shot(p,'pwa-offline-scene');
  console.log('PASS install + offline restart');
 }finally{await ctx.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
