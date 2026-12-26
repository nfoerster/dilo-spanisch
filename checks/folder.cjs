const {start,url,watch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE',viewport:{width:1366,height:840}}),errors=watch(p);
 p.setDefaultTimeout(9000);
 // OPFS is unavailable on file: URLs in Edge. Supply the same source modules on a
 // secure isolated test origin intercepted in memory. No real directory picker.
 const web='https://dilo.test/index.html';
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname!=='dilo.test'||!/^\/[a-z\d\-\/.]+$/i.test(u.pathname)||u.pathname.includes('..'))return r.abort();
   return r.fulfill({path:'app'+u.pathname});
 });
 await p.goto(web);await p.waitForSelector('html[data-ready]');
 const available=await p.evaluate(async()=>{
    try{
       const dir=await navigator.storage.getDirectory();
       window.storeDir=dir;window.showDirectoryPicker=async()=>dir;
       return [typeof dir.queryPermission,await dir.queryPermission({mode:'readwrite'})];
    }catch(err){return err.name+' '+err.message}
 });
 console.log('Isolated browser directory',available);
 assert.deepEqual(available,['function','granted']);
 const go=async(a,v)=>p.locator('[data-act="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().click();
 await go('settings');await go('folder','pick');
 await p.waitForFunction(()=>Dilo.folder.active&&!Dilo.dialog.open);
 await p.waitForFunction(()=>localStorage.getItem('dilo.folder.v1')==='1');
 await p.locator('.hero-go').click();
 await go('continue');await go('continue');await go('pause');
 const files=async()=>p.evaluate(async()=>{
   await Dilo.folder.idle;
   const folder=await (await navigator.storage.getDirectory()).getDirectoryHandle('Lernstand');
   const record={};for await(const [key,file] of folder.entries()){record[key]=await (await file.getFile()).text()}
   return record;
 });
 const saved=await files();
 assert.equal(Object.keys(saved).length,3);assert(saved['Dilo-Lernbericht.md'].includes('Hallo sagen · Schritt 3'));
 assert.equal(saved['Dilo-Lernbericht.md'].split('\n')[0],'# Dilo – Lernstand');
 const current='Dilo-Fortschritt.json',prev='Dilo-Sicherung.json';
 assert.equal(JSON.parse(saved[current]).pending['lesson:hola'].at,2);
 assert(JSON.parse(saved[prev]).version===1);
 await p.evaluate(()=>{localStorage.removeItem('dilo.progress.v1');localStorage.removeItem('dilo.progress.v1.backup')});
 await p.reload();await p.waitForSelector('html[data-ready]');
 assert.equal(await p.evaluate(()=>Dilo.ui.s.pending['lesson:hola']?.at),2);
 assert.equal(await p.evaluate(()=>Dilo.folder.active),true);
 // A previously created report may still contain the former personalized heading.
 await p.evaluate(async()=>{
   await Dilo.folder.idle;
   const folder=await (await navigator.storage.getDirectory()).getDirectoryHandle('Lernstand');
   const file=await folder.getFileHandle('Dilo-Lernbericht.md'),w=await file.createWritable();
   await w.write('# Dilo – Lernstand von Testperson\n');await w.close();
   localStorage.removeItem('dilo.progress.v1');localStorage.removeItem('dilo.progress.v1.backup');
 });
 await p.reload();await p.waitForSelector('html[data-ready]');
 assert.equal(await p.evaluate(()=>Dilo.ui.s.pending['lesson:hola']?.at),2);
 assert.equal((await files())['Dilo-Lernbericht.md'].split('\n')[0],'# Dilo – Lernstand');
 await go('settings');await p.locator('[data-act=forget-folder]').scrollIntoViewIfNeeded();
 await p.screenshot({path:'.build/folder-linked.png'});
 await go('forget-folder');await p.waitForFunction(()=>!Dilo.folder.active);
 await p.locator('.hero-go').click();await go('continue');await go('pause');
 assert.equal(JSON.parse((await files())[current]).pending['lesson:hola'].at,2);
 await p.evaluate(()=>{window.showDirectoryPicker=async()=>navigator.storage.getDirectory()});
 await go('settings');await go('folder','pick');
 await p.waitForSelector('[data-act=folder-choice]');await go('folder-choice','local');
 await p.waitForFunction(()=>Dilo.folder.active&&!Dilo.dialog.open);
 assert.equal(JSON.parse((await files())[current]).pending['lesson:hola'].at,3);
 await p.evaluate(async()=>{
   await Dilo.folder.idle;
   const d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Lernstand');
   const w=await (await d.getFileHandle('Dilo-Fortschritt.json')).createWritable();
   await w.write('changed elsewhere');await w.close();
 });
 await go('quiet');await p.waitForFunction(()=>!Dilo.folder.active);
 assert.equal((await files())[current],'changed elsewhere');
 await p.reload();await p.waitForSelector('html[data-ready]');
 assert.equal(await p.evaluate(()=>Dilo.ui.s.prefs.quiet),true);
 assert.equal(await p.evaluate(()=>Dilo.folder.active),false);
 assert.equal((await files())[current],'changed elsewhere');
 assert.equal(errors.length,0);
 console.log('PASS folder creation, writing, real file handles, persistence and recovery, disconnect, conflict choice and preservation');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
