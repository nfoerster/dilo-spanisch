/* Spanish word matching runs in a local WebAssembly worker, loaded only when requested. */
(function(D){
'use strict';
let pending=null,model=null,archive=null;
const supported=!!(globalThis.WebAssembly&&globalThis.Worker&&globalThis.Blob&&globalThis.crypto?.getRandomValues);
function script(path){
 return new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.onload=()=>{el.remove();resolve()};
    el.onerror=()=>{el.remove();reject(new Error('Sprachmodul nicht gefunden'))};
    el.src='offline/'+path+'.js';
    document.head.appendChild(el);
 });
}
D.receiveModel=chunks=>{
 const buffers=[];
 for(let i=0;i<chunks.length;i++){
    const bin=atob(chunks[i]),bytes=new Uint8Array(bin.length);
    for(let n=0;n<bytes.length;n++)bytes[n]=bin.charCodeAt(n);
    buffers.push(bytes);
 }
 archive=new Blob(buffers,{type:'application/gzip'});
};
async function load(){
 if(!supported)return null;
 try{
   const packed=document.getElementById('dilo-model');
   if(packed){D.receiveModel(packed.textContent.trim().split(/\s+/));packed.remove()}
   await Promise.all([window.Vosk?true:script('vosk'),D.speechGrammar?true:script('phrases'),archive?true:D.pack?D.pack.model().then(data=>{archive=data}):script('es')]);
   if(!archive||archive.size<30000000)throw new Error('Das Sprachmodell ist unvollständig.');
   const v=new Vosk.Model(archive,-1);
   archive=null;v.modelUrl=null;
   const ready=await new Promise(resolve=>{
      const timer=setTimeout(()=>resolve(false),27000);
      const finish=ok=>{clearTimeout(timer);resolve(ok)};
      v.on('load',event=>finish(event.result));
      v.worker?.addEventListener('error',()=>finish(false),{once:true});
   });
   if(!ready){v.worker?.terminate();return null}
   model=v;return v;
 }catch(err){
   console.warn('Lokale Worterkennung',err.message);return null;
 }finally{archive=null}
}
function warm(){
 if(!pending)pending=load().then(result=>{if(!result)pending=null;return result});
 return pending;
}
async function recognize(pcm,free=false){
 if(!pcm||pcm.length<2000||pcm.length>280000)return {ok:false};
 const v=await warm();if(!v)return {ok:false};
 return new Promise(resolve=>{
   let rec,ended=false,asked=false;
   const timer=setTimeout(()=>finish(false),20000);
   function finish(ok,text=''){
     if(ended)return;
     ended=true;clearTimeout(timer);
     try{rec?.remove()}catch{}
     resolve({ok,text:text.trim()==='[unk]'?'':text.replaceAll('[unk]','…').trim()});
   }
   try{
     rec=free?new v.KaldiRecognizer(16000):new v.KaldiRecognizer(16000,JSON.stringify(D.speechGrammar));
     rec.on('error',()=>finish(false));
     // One utterance per buffer. A partial response still needs a final flush.
     rec.on('partialresult',()=>{
       if(!asked&&!ended){asked=true;rec.retrieveFinalResult()}
     });
     rec.on('result',msg=>finish(true,msg.result?.text||''));
     rec.acceptWaveformFloat(Float32Array.from(pcm,x=>x/32768),16000);
   }catch{finish(false)}
 });
}
D.speech={supported,warm,recognize,get ready(){return Boolean(model?.ready)}};
})(Dilo);
