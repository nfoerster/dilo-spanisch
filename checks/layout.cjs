const {start,url,watch}=require('./browser.cjs');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE'});const errors=watch(p);
 await p.goto(url);await p.waitForSelector('.sidebar');
 await p.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[1440,960],[1366,768],[1152,820],[940,900],[768,1024],[390,844],[320,700]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(60);
   console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]));
   await p.screenshot({path:'.build/home-'+width+'.png',fullPage:true});
 }
 if(errors.length)process.exitCode=1;
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
