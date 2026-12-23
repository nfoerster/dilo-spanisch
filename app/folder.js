/* Optional, user-chosen directory for the Markdown progress report and JSON backups. */
(function(D){
'use strict';
const {ui,btn,ic,modal,e}=D;
const names=['Dilo-Fortschritt.json','Dilo-Sicherung.json','Dilo-Lernbericht.md'];
const supported=typeof window.showDirectoryPicker==='function';
const flag='dilo.folder.v1';
let remembered=null,active=null,choice=null,message='',chain=Promise.resolve(),writing=false,waiting=null;
const access={mode:'readwrite'};
async function remember(handle){
 if(!window.indexedDB)throw new Error('No IndexedDB');
 const db=await new Promise((ok,no)=>{
   const open=indexedDB.open('dilo-folder-v1:'+location.pathname,1);
   open.onupgradeneeded=()=>open.result.createObjectStore('locations');
   open.onerror=()=>no(open.error);open.onblocked=()=>no(new Error('blocked'));open.onsuccess=()=>ok(open.result);
 });
 try{
   return await new Promise((ok,no)=>{
     const tx=db.transaction('locations',handle===undefined?'readonly':'readwrite');
     const store=tx.objectStore('locations');
     const op=handle===undefined?store.get('folder'):handle?store.put(handle,'folder'):store.delete('folder');
     tx.oncomplete=()=>ok(op.result);tx.onabort=()=>no(tx.error);
   });
 }finally{db.close()}
}
async function read(dir,name){
 try{
   const file=await (await dir.getFileHandle(name)).getFile();
   if(file.size>3000000)throw new Error('size');
   return await file.text();
 }catch(err){if(err.name==='NotFoundError')return null;throw err}
}
async function put(dir,name,text){
 const file=await dir.getFileHandle(name,{create:true}),w=await file.createWritable();
 try{await w.write(text);await w.close()}catch(err){try{await w.abort()}catch{}throw err}
}
async function inspect(dir){
 const [primary,backup,report]=await Promise.all(names.map(name=>read(dir,name)));
 if(report&&!report.startsWith('# Dilo – Lernstand'))throw new Error('foreign');
 const current=primary?D.restore(primary):null,prior=backup?D.restore(backup):null;
 return {dir,primary,backup,report,state:current||prior};
}
async function restoreLink(){
 if(!supported)return null;
 try{
   if(!localStorage.getItem(flag))return null;
   remembered=await remember();
   if(!remembered){localStorage.removeItem(flag);return null}
   if(await remembered.queryPermission(access)!=='granted'){
     message='Für die Ordnerkopie braucht Dilo erneut Zugriff. Im Browser wird weiter gespeichert.';return null;
   }
   active=await inspect(remembered);
   return active.state;
 }catch{
   message='Die Ordnerkopie ist gerade nicht lesbar. Prüfe den Ordner unter Einstellungen. Seine Dateien bleiben unangetastet.';
   return null;
 }
}
async function commit(link,json,report){
 const dir=link.dir;
 const [current,backup,oldReport]=await Promise.all(names.map(name=>read(dir,name)));
 if(current!==link.primary||backup!==link.backup||oldReport!==link.report)throw new Error('changed');
 if(link!==active)return;
 if(current!==json){
   if(current&&current!==backup){await put(dir,names[1],current);link.backup=current}
   await put(dir,names[0],json);link.primary=json;
 }
 if(oldReport!==report){await put(dir,names[2],report);link.report=report}
}
function store(json,report){
 if(!active)return chain;
 waiting={link:active,json,report};
 if(!writing){
    writing=true;
    chain=(async()=>{
     try{
       while(waiting){
         const job=waiting;waiting=null;
         if(job.link===active)await commit(job.link,job.json,job.report);
       }
     }catch(err){
       active=null;waiting=null;
       message=err.message==='changed'?'Die Dateien wurden außerhalb von Dilo geändert. Verbinde den Ordner erneut, um die Stände zu vergleichen.':'Die Ordnerkopie ist pausiert. Dein Browser speichert weiter, sofern er lokalen Speicher erlaubt.';
       D.toast(message,8000);
     }finally{writing=false}
    })();
 }
 return chain;
}
function alertBox(){
 return message?'<div class="warning folder-warning"><span>'+e(message)+'</span>'+btn('settings','',ic('Settings',15)+'Einstellungen','link')+'</div>':'';
}
function controls(){
 if(!supported)return '';
 const lead=active?'Verbunden · '+active.dir.name:remembered?'Kopie pausiert · '+remembered.name:'Optionale Ordnerkopie';
 return `<div class="file-link"><b>${e(lead)}</b>
 <p class="footnote">${message?e(message)+' ':''}${active?'Dilo hält deinen Lernbericht und die JSON-Sicherungen in diesem Ordner aktuell.':'Wähle den Ordner „Spanisch“. Dilo legt Sicherungen und einen lesbaren Lernbericht im Unterordner „Lernstand“ ab.'} Bei OneDrive können diese Dateien synchronisiert werden.</p>
 <div class="wrap-line">${!active?btn('folder',remembered?'renew':'pick',ic('FolderOpen',16)+(remembered?'Zugriff erneuern':'Ordner verbinden'),'btn soft small'):''}
 ${remembered||active?btn('forget-folder','','Verbindung trennen','btn secondary small'):''}</div></div>`;
}
async function connect(renew=false){
 if(!supported||ui.run||D.device.conflict)return;
 try{
   let dir;
   if(renew&&remembered){
     if(await remembered.requestPermission(access)!=='granted')return;
     dir=remembered;
   }else{
     const picked=await window.showDirectoryPicker({id:'dilo-progress',...access});
     dir=picked.name==='Lernstand'?picked:await picked.getDirectoryHandle('Lernstand',{create:true});
   }
   const link=await inspect(dir);
   if(ui.run||ui.modal!=='settings')return;
   if(D.device.blocked&&!link.state){D.close();D.toast('Hier ist keine lesbare Sicherung. Dein bisheriger Stand bleibt unverändert.');return}
   choice=link;
   if(link.state&&ui.s.updated&&JSON.stringify(link.state)!==JSON.stringify(ui.s)){
      const info=s=>D.stats(s).lessons+' Lektionen · '+D.stats(s).rounds+' Runden · '+new Date(s.updated).toLocaleString('de-DE');
      modal('Welchen Stand verwenden?',`<p>Die beiden Lernstände sind verschieden. Der ausgewählte Stand wird im Browser und im Ordner gespeichert.</p>
      <div class="tip"><div><b>Browser</b><p>${e(info(ui.s))}</p><b>Ordner</b><p>${e(info(link.state))}</p></div></div>
      <div class="stack small section-space">${btn('folder-choice','file','Stand aus dem Ordner laden','btn primary')}
      ${btn('folder-choice','local','Browserstand in den Ordner kopieren','btn secondary')}${btn('close','','Abbrechen','btn ghost')}</div>`,'','folder-select');
      return;
   }
   await useChoice(link.state?'file':'local');
 }catch(err){
   if(err.name==='AbortError')return;
   D.close();D.toast('Ordner nicht verbunden. Prüfe die Berechtigung und vorhandene Dilo-Dateien. Der Browserstand bleibt erhalten.',7400);
 }
}
async function useChoice(from){
 if(!choice||ui.run)return;
 const link=choice;choice=null;
 if(from==='file'&&link.state){
   const stamp=ui.s.updated;
   ui.s=link.state;ui.s.updated=Math.max(ui.s.updated,stamp);D.device.blocked=false;ui.banner='';
 }
 remembered=link.dir;active=link;message='';
 D.close();D.device.save();D.render(true);
 let persisted=true;
 try{await remember(link.dir);localStorage.setItem(flag,'1')}catch{persisted=false}
 await chain;
 D.render();
 D.toast(message||(persisted?'Ordner verbunden · Dein Lernstand ist gesichert.':'Ordner für diese Sitzung verbunden.'),5000);
}
async function disconnect(){
 active=null;remembered=null;waiting=null;choice=null;message='';
 try{localStorage.removeItem(flag);await remember(null)}catch{}
 D.close();D.render();D.toast('Ordner getrennt. Vorhandene Dateien bleiben erhalten.');
}
D.folder={supported,get active(){return !!active},get idle(){return chain},restoreLink,store,controls,alertBox,connect,useChoice,disconnect};
})(Dilo);
