const {start,watch}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 fs.mkdirSync('.build',{recursive:true});
 const dir=fs.mkdtempSync(path.resolve('.build','test-portable-'));
 const file=path.join(dir,'Dilo solo español.html');
 fs.copyFileSync('Dilo.html',file);
 const url=pathToFileURL(file).href,b=await start();
 try{
 const ctx=await b.newContext({locale:'de-DE',offline:true});
 const p=await ctx.newPage(),errors=watch(p),other=[];
 p.on('request',req=>{
  const u=req.url();
  if(u!==url&&!/^(data:|blob:)/.test(u))other.push(u.slice(0,125));
 });
 await p.goto(url);await p.waitForSelector('html[data-ready]',{timeout:8000});
 const media=await p.evaluate(async()=>{
    const D=Dilo;
    await document.fonts.ready;
    const files=[...Object.values(D.voiceMap.a),...Object.values(D.voiceMap.b)];
    const ctx=new OfflineAudioContext(1,16000,16000);
    const remainders=files.slice(),fail=[];
    let decoded=0,images=0;
    async function checkVoice(){
      while(remainders.length){
        const id=remainders.pop(),src=D.asset('voices/'+id+'.mp3');
        try{
         const r=await fetch(src);
         const b=await ctx.decodeAudioData(await r.arrayBuffer());
         if(b.duration<.16||!b.getChannelData(0).some(v=>Math.abs(v)>.02))throw Error('blank');
         decoded++;
        }catch(e){fail.push([id,e.message])}
      }
    }
    await Promise.all([checkVoice(),checkVoice(),checkVoice(),checkVoice()]);
    let isolated=0;
    for(const [file,index] of [['palabras',D.wordIndex],['despacio',D.slowIndex]]){
     const bank=await (await fetch(D.asset('offline/'+file+'.bin'))).arrayBuffer();
     for(const [w,[offset,len]] of Object.entries(index)){
       try{
         const clip=await ctx.decodeAudioData(bank.slice(offset,offset+len));
         if(clip.duration<.14||!clip.getChannelData(0).some(x=>Math.abs(x)>.02))throw Error('blank word');
         isolated++;
       }catch(e){fail.push([w,e.message])}
     }
    }
    for(const name of ['mark.svg',...['cards','cafe','talk','listen'].map(i=>i+'.webp'),...D.scenarios.map(s=>'viaje-'+s.image+'.webp')]){
       const pic=new Image();pic.src=D.asset('assets/'+name);await pic.decode();
       if(pic.naturalWidth)images++;
    }
    await D.speech.warm();
    return {decoded,images,isolated,fail,model:D.speech.ready,fonts:document.fonts.check('16px "DM Sans"'),total:files.length};
 });
 console.log('Isolated offline copy',media,'other requests',other);
 assert.deepEqual(media.fail,[]);assert(media.isolated>=425);assert.equal(media.decoded,media.total);assert.equal(media.images,22);
 assert(media.fonts&&media.model);assert.deepEqual(other,[]);assert.deepEqual(errors,[]);
 await p.locator('.hero-go').click();
 await p.waitForSelector('.playing');await p.locator('.next').click();
 assert.equal(await p.evaluate(()=>Dilo.ui.run.at),1);
 console.log('PASS offline startup, embedded sound, images, font, speech engine and playback');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
