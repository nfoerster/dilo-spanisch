const {start,open,mobile,click,shot}=require('./site.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
   const {p,errors}=await open(b,mobile);
   const failures=[];let n=0;
   for(const width of [320,360,393,420,480,640,700,795,825,960,1020,1100,1366]){
     await p.setViewportSize({width,height:width<360?610:812});
     for(const name of ['home','path','words','grammar','scenes','progress','pc','cloud','prefs','word']){
       await p.evaluate(name=>{
          const D=Dilo;
          if(D.drill.open)D.drill.close();
          if(D.dialog.open)D.close();
          const page=['pc','cloud','prefs','word'].includes(name)?'home':name;
          D.ui.page=page;D.ui.chapter=12;D.ui.gramChapter=10;D.render(true);
          if(name==='pc')document.querySelector('[data-act=live-open]').click();
          if(name==='cloud')document.querySelector('[data-act=cloud-open]').click();
          if(name==='prefs')D.settings();
          if(name==='word'){
            D.ui.s.prefs.autoplay=false;D.ui.s.prefs.quiet=false;
            D.cardModal('cafe-3');document.querySelector('[data-act=drill-card]').click();
          }
       },name);
       const issues=await p.evaluate(()=>{
         const issues=[];
         const root=document.querySelector('#word-drill[open]')||document.querySelector('dialog[open]')||document.documentElement;
         if(root.scrollWidth>root.clientWidth+3)issues.push('page '+root.scrollWidth+' vs '+root.clientWidth);
         for(const el of root.querySelectorAll('button,a,select,.nav-item span,.shortcut b,.shortcut small,.cloud-settings section,.modal-head h2')){
           const r=el.getBoundingClientRect();
           if(!r.width||!r.height)continue;
           if(el.scrollWidth>el.clientWidth+3&&getComputedStyle(el).overflowX!=='auto')issues.push((el.innerText||el.title||el.className).slice(0,40)+' '+el.scrollWidth+' vs '+el.clientWidth);
           if(el.matches('button')&&!el.innerText.trim()&&!el.querySelector('svg,img,.toggle')&&!el.hasAttribute('aria-label'))issues.push('empty button '+el.dataset.act);
         }
         return issues.slice(0,4);
       });
       if(issues.length)failures.push({width,name,issues});
       if(width===393&&['home','path','progress','pc'].includes(name)||width===320&&name==='home'||width===1366&&name==='home')await shot(p,'layout-'+width+name);
       n++;
     }
   }
   console.log(n,'views',failures.length,'layout warnings',JSON.stringify(failures.slice(0,10)));
   assert.deepEqual(errors,[]);assert.equal(failures.length,0);
 }finally{await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
