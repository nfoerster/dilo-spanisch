/* Long model labels, small Android screens and a visible microphone notice before Start. */
const {start,open,mobile,click,shot}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
   const {p,errors}=await open(b,mobile);
   // No microphone, production login or model needed for the controls.
   await p.evaluate(async()=>{
     const d=Dilo,real=d.cloud.call;
     d.ui.s.prefs.quiet=false;d.ui.s.prefs.autoplay=true;
     d.cloud.call=(q,...args)=>q==='?what=tutor'?Promise.resolve({online:true,caps:['codex','phones','whisper','coach','adaptive']}):real(q,...args);
     await d.live.check();
   });
   await click(p,'live-open');
   await p.waitForSelector('[data-act=live-start]:visible');
   for(const [width,height] of [[395,689],[393,851],[366,670],[375,730],[320,590],[500,718],[612,719],[1366,768],[640,370]]){
     await p.setViewportSize({width,height});
     for(const mode of ['pc','codex']){
       await p.locator('#live-model').selectOption(mode);
       const geometry=await p.evaluate(()=>{
         const dialog=Dilo.dialog;
         dialog.scrollTop=0;
         const start=dialog.querySelector('[data-act=live-start]').getBoundingClientRect();
         const notice=dialog.querySelector('#live-notice').getBoundingClientRect();
         const overflow=[dialog,...dialog.querySelectorAll('button,.model-select,label')].filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>3);
         return [Math.round(start.top-notice.bottom),overflow.length,Math.round(dialog.scrollHeight-dialog.clientHeight)];
       });
       const [space,count,scroll]=geometry;
       assert(space>5&&count===0,JSON.stringify({width,height,mode,geometry}));
       if(mode==='pc'&&width===395){await shot(p,'short-picker');console.log('395 x 689',geometry);assert(scroll<=1)}
       if(mode==='codex'&&width===320)await shot(p,'small-picker');
     }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS 18 voice setup layouts, no overlap between privacy notice and Start');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
