const {start,url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE'}),errors=watch(p);
 const problems=[];
 await p.goto(url);await p.waitForSelector('html[data-ready]');await p.evaluate(()=>document.fonts.ready);
 const sizes=[[320,700],[360,740],[390,844],[460,900],[501,840],[600,900],[685,810],[768,1024],[825,750],[930,800],[1011,750],[1092,800],[1220,815],[1366,768],[1600,960],[1920,1080]];
 for(const [w,h] of sizes){
   await p.setViewportSize({width:w,height:h});
   for(const name of ['home','path','words','grammar','scenes','progress','view','numbers','card','long','turn','alt','prefs','plan']){
     let list=await p.evaluate((section)=>{
       const D=Dilo,u=D.ui;
       D.close();D.device.clear();u.run=null;u.last=null;u.s.prefs.autoplay=false;
       u.page=['home','path','words','grammar','scenes','progress'].includes(section)?section:'home';u.chapter=12;u.gramChapter=11;u.range=30;
       if(section==='long'){u.s.pending={};D.begin('lesson:cuenta');u.run.at=3;D.render(true);}
       else if(section==='turn'||section==='alt'){
         u.s.pending={};D.begin('scene:recuerdos',{version:section==='turn'?0:1});u.run.at=3;D.render(true);
         document.querySelector('[data-act=reveal]').click();
       }else{
         u.s.pending={};D.render(true);
         if(section==='view')D.sceneModal('panaderia');
         if(section==='numbers')D.numberModal();
         if(section==='card')D.cardModal('piso-4');
         if(section==='prefs')D.settings();
         if(section==='plan'){
           D.schedule(u.s,'bien-1','good');
           D.schedule(u.s,'cuenta-6','hard');
           u.s.done['scene:apartamento']={date:D.shift(D.day(),-2),score:100,best:100,count:1};
           D.reviewModal();
         }
       }
       const details=[];
       const vw=document.documentElement.clientWidth;
       if(document.body.scrollWidth>vw+1)details.push('page is '+document.body.scrollWidth+' vs '+vw);
       const parent=document.querySelector('dialog[open]')||document;
       for(const el of parent.querySelectorAll('h1,h2,h3,b,button,.filter-row,.hero-actions,.panel-head,.word-row,.word-entry,.shortcuts,.work-progress,.work-title,.scene-card,.tabs,.ratings,.example,.stat,.preview-controls,.daily-phrase,.pill,.panel,.step-row')){
          const box=el.getBoundingClientRect();
          if(!box.width||el.closest('.chapter-list')||el.closest('.plot')||el.matches('.nav-item')||el.classList.contains('brand-link'))continue;
          if(el.scrollWidth>el.clientWidth+3 && el.clientWidth>0)details.push((el.className||el.tagName)+' width '+el.scrollWidth+' > '+el.clientWidth);
          if(box.x<-.5||box.right>vw+.5)details.push((el.className||el.tagName)+' outside viewport');
       }
       return [...new Set(details)].slice(0,6);
     },name);
     if(list.length)problems.push([w,name,...list]);
     if([320,390,685,1011,1366,1600].includes(w)&&['home','turn','path','progress','scenes','view','long'].includes(name)){
       await p.waitForTimeout(70);
       await p.screenshot({path:'.build/res-'+w+'-'+name+'.png'});
     }
   }
 }
 console.log('Checked',sizes.length*14,'views. Issues',problems.length,JSON.stringify(problems.slice(0,35)));
 assert.equal(errors.length,0);assert.equal(problems.length,0);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
