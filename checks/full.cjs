const {start,url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE',viewport:{width:1366,height:840},acceptDownloads:true});
 const errors=watch(p),requests=[];
 p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
 const go=async(a,v)=>p.locator('[data-act="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().click();
 const dlg=async(a,v)=>p.locator('dialog [data-act="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().click();
 const screen=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'.build/'+name+'.png'})};
 p.setDefaultTimeout(5200);
 await p.goto(url);await p.waitForSelector('html[data-ready]');
 await go('settings');await dlg('set-goal',10);await dlg('set-size',3);await dlg('set-speed','.85'.replace(/^\./,'0.'));
 await screen('settings');await dlg('close');await p.reload();await p.waitForSelector('html[data-ready]');
 assert.equal(await p.evaluate(()=>Dilo.ui.s.prefs.size),3);
 await go('short');assert.equal(await p.locator('[data-act=variant]').count(),0);await screen('scene-guided');await dlg('preview');await dlg('preview-nav','translation');
 await p.waitForFunction(()=>document.querySelector('#audition .split small')?.textContent.startsWith('2 /'),null,{timeout:7500});
 await dlg('preview-nav','play');await screen('audio-preview');
 await dlg('preview-nav','prev');await dlg('preview-nav','tempo');
 await dlg('start','scene:plaza');
 assert.equal(await p.evaluate(()=>Dilo.stage().version),0);
 await go('model-toggle');await go('translate');await screen('first-turn');assert(!await p.locator('.reveal-answer').count());
 // Fail closed on purpose, the browser test never requests the machine's microphone.
 await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}});
 await go('mic');await p.waitForSelector('.recorder-error');await go('reveal');await p.check('#spoke');await go('grade','good');
 await go('pause');await p.reload();await p.waitForSelector('html[data-ready]');await go('start','scene:plaza');
 assert.deepEqual(await p.evaluate(()=>[Dilo.ui.run.at,Dilo.stage().version,Dilo.ui.run.spoken]),[1,0,1]);
 await go('quiet');await p.waitForSelector('.answers');
 assert.equal(await p.locator('.other-bubble [lang=es]').count(),1);
 await go('pause');await go('nav','words');
 await p.locator('#search').fill('NUECES');
 assert.equal(await p.locator('.word-row').count(),2);
 await p.locator('.word-row .mark').first().click();await go('words-filter','stars');
 assert.equal(await p.locator('.word-row').count(),1);await go('deck');await dlg('deck-start','flash');
 await go('reveal');await go('grade','good');await go('start');
 assert.equal(await p.evaluate(()=>Dilo.ui.run.tasks.length),1);
 await go('reveal');await go('grade','good');await go('nav','home');
 await go('nav','words');await go('numbers');await dlg('number-range','51-100');await dlg('start','numbers:51-100-say');
 assert(await p.locator('.answer').count()===3);await go('pause');
 await go('nav','grammar');await go('gram-chapter',3);await go('rule','cinco');await dlg('start','grammar:cinco');
 await go('continue');await go('answer',0);await p.waitForSelector('.feedback');await go('continue');
 if(await p.locator('.work').count()&&await p.locator('button[data-act=pause]').count())await go('pause');else await go('nav','home');
 await go('nav','progress');const download=p.waitForEvent('download');await go('backup');
 const f=await download;await f.saveAs('.build/roundtrip.json');
 const bytes=fs.readFileSync('.build/roundtrip.json');
 const old=JSON.parse(bytes);assert.equal(old.app,'Dilo');assert(!Object.hasOwn(old,'pcm'));
 await go('settings');await dlg('set-goal',3);await p.locator('#import').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"wrong":true}')});
 await p.waitForSelector('dialog:has-text("nicht lesbar")');
 assert.equal(await p.evaluate(()=>Dilo.ui.s.prefs.goal),3);
 await p.locator('#import').setInputFiles('.build/roundtrip.json');
 await dlg('confirm-import');assert.equal(await p.evaluate(()=>Dilo.ui.s.prefs.goal),10);
 assert.deepEqual(await p.evaluate(()=>Dilo.ui.s.pending),old.pending);
 console.log('PASS settings, listening preview, guided speaking, mic denial, self-check, quiet, search, favourites, grammar, numbers, export + import + invalid input');
 await p.evaluate(()=>{
    const D=Dilo,s=D.ui.s=D.fresh();D.schedule(s,'hola-1','again');
    const r=s.pending['cards:today']=D.build(s,'cards','today',{seed:78});
    D.record(s,r,{grade:'good'});D.device.save();
 });
 await p.reload();await p.waitForSelector('html[data-ready]');await go('start','cards:today');
 await p.waitForSelector('.finish');await go('start','cards:smart');
 assert.equal(await p.evaluate(()=>Dilo.ui.run.key),'cards:smart');
 await go('pause');
 console.log('PASS interrupted self-rating and final due card');
 // Staged activity with real review engine, in the disposable browser context only.
 await p.evaluate(()=>{
   const D=Dilo,s=D.ui.s=D.fresh();
   for(let i=0;i<32;i++){
     if([2,5,8,18,24,27].includes(i))continue;
     const date=D.shift(D.day(),i-31), r=D.build(s,'lesson',D.lessons[i%12].id,{seed:78*i});
     while(r.at<r.tasks.length){
       const t=r.tasks[r.at];
       D.tick(s,r,7000+((i*37)%11)*1800,date);
       D.record(s,r,{grade:['learn','rule'].includes(t.k)?'seen':(r.at+i)%9===3?'again':'good',spoke:['turn','say'].includes(t.k)},date);
       D.advance(s,r,date);
     }
   }
   D.ui.page='progress';D.render(true);
 });
 await screen('graph-seven');await p.selectOption('#range','30');
 await go('plan');await p.waitForSelector('.review-row');
 assert.equal(await p.locator('.review-row').count(),72);
 await screen('review-plan');
 await dlg('plan-cards');await dlg('deck-start','select');
 assert(await p.locator('.answer').count()===3);await go('pause');
 for(const m of ['ms','spoken','new','growth','answers']){
    await go('metric',m);
    if(m==='growth'){
      const ys=await p.evaluate(()=>Array.from(document.querySelector('.curve polyline').points,p=>p.y));
      assert.equal(ys.length,30);assert(ys.every((y,i)=>!i||y<=ys[i-1]));await screen('growth');
    }
    assert.equal(await p.locator('.column').count(),30);await p.locator('.column').nth(10).click();
    assert(await p.locator('.day-detail').isVisible());await go('close-day');
 }
 await screen('graph-thirty');await p.selectOption('#range','14');assert.equal(await p.locator('.column').count(),14);
 await go('nav','home');await screen('graph-home');
 console.log('PASS 7, 14 and 30-day charts, five metrics and day details.');
 // Exercise all controls, including the first automatic change after two successes.
 const result=await p.evaluate(async()=>{
    const D=Dilo, counts={runs:0,tasks:0,cues:0,forms:0,defects:[]};
    function hit(selector,key,t){
      const el=document.querySelector(selector);
      if(!el||el.disabled)throw new Error(key+' '+JSON.stringify(t)+' missing '+selector);
      el.click();
    }
    for(const quiet of [true,false]){
     const state=D.ui.s=D.fresh();state.prefs.quiet=quiet;state.prefs.autoplay=false;
     for(const key of D.lessons.map(l=>'lesson:'+l.id).concat(...[0,1,2].map(_=>D.scenarios.map(sc=>'scene:'+sc.id)))){
       const expected=state.done[key]?.count===2?1:0;
       D.begin(key);
       if(!D.ui.run)throw new Error('run not started '+key);
       const r=D.ui.run;
       if(key.startsWith('scene:')&&(r.tasks[0].version||0)!==expected)throw new Error('variation '+key);
       while(D.ui.run){
         const t=D.stage(),at=r.at;
         if(++counts.tasks>3000)throw new Error('loop '+key);
         if(document.body.innerText.includes('undefined'))counts.defects.push([key,t]);
         if(['learn','rule'].includes(t.k))hit('[data-act=continue]',key,t);
         else if(document.querySelector('.answers')){
            const choices=D.labels(t,quiet,r.seed+r.at*9973);
            hit('[data-act=answer][data-v="'+choices.findIndex(x=>x.right)+'"]',key,t);
            if(!r.feedback||r.feedback.grade!=='good')throw new Error(key+' correct answer not recorded');
            hit('[data-act=continue]',key,t);counts.forms++;
         }else{
            hit('[data-act=reveal]',key,t);hit('[data-act=grade][data-v=good]',key,t);counts.cues++;
         }
         if(r.at===at)throw new Error(key+' stuck at '+at);
       }
       if(!state.done[key]||!document.querySelector('.finish'))throw new Error('missing finish '+key);
       counts.runs++;
       if(counts.runs%10===0)await new Promise(r=>setTimeout(r,1));
     }
     if(D.stats(state).scenes!==25||D.stats(state).lessons!==48||D.next(state))throw new Error('course stats');
    }
    return counts;
 });
 assert.equal(result.defects.length,0);assert.equal(result.runs,246);
 assert.equal(requests.length,0);assert.equal(errors.length,0);console.log('PASS DOM full course',result,'remote requests',requests.length);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
