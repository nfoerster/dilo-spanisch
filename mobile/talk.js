/* The relay receives a one-use, encrypted envelope, never a microphone stream. */
(function(D){
'use strict';
const text=s=>new TextEncoder().encode(s);
const unpack=encoded=>Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
function combine(...parts){
 const bytes=new Uint8Array(parts.reduce((n,part)=>n+part.byteLength,0));
 let at=0;
 for(const part of parts){bytes.set(new Uint8Array(part),at);at+=part.byteLength}
 return bytes;
}
function encode(buf){
 let str='';for(let i=0;i<buf.length;i+=16000)str+=String.fromCharCode(...buf.subarray(i,i+16000));
 return btoa(str);
}
async function request(payload,signal,notify=()=>{},pcm=null){
 const api=D.cloud.call,job=D.cloud.uid(),cryptoApi=crypto.subtle;
 const status=await api('?what=tutor');
 if(!status.online)throw Error('offline');
 if(payload.model==='codex'&&(!payload.codexOK||!status.caps?.includes('codex')))throw Error('codex_missing');
 const live=pcm&&payload.mode==='live';
 if((live||payload.coaching)&&!status.caps?.includes('coach'))throw Error('coach_missing');
 if(pcm&&!status.caps?.includes('whisper'))throw Error('whisper_missing');
 if((payload.unit||payload.mode==='pronounce')&&!status.caps?.includes('phones'))throw Error('phones_missing');
 if(signal.aborted)throw Error('cancelled');
 const pub=await cryptoApi.importKey('spki',unpack(status.pub),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 const raw=crypto.getRandomValues(new Uint8Array(32)), iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await cryptoApi.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
 const sealed=await cryptoApi.encrypt({name:'RSA-OAEP'},pub,raw);
 let message=text(JSON.stringify(payload));
 if(pcm){
   if(!(pcm instanceof Int16Array)||!pcm.length||pcm.length>240000||message.length>(live?21000:256))throw Error('recording');
   const length=new DataView(new ArrayBuffer(4));length.setUint32(0,message.length,true);
   message=combine(text(live?'DILO2':'DILO1'),length.buffer,message,new Uint8Array(pcm.buffer,pcm.byteOffset,pcm.byteLength));
 }
 const body=await cryptoApi.encrypt({name:'AES-GCM',iv,additionalData:text(job+'.ask')},key,message);
 if(signal.aborted)throw Error('cancelled');
 const envelope=encode(combine(sealed,iv,body));
 try{
   await api('',{op:'ask',job,session:status.session,envelope});
   const start=Date.now();
   let delay=265;
   while(!signal.aborted&&Date.now()-start<124000){
     await new Promise(resolve=>setTimeout(resolve,delay));
     if(signal.aborted)break;
     let item;
     try{
       item=await api('?what=result&job='+job,null,{ms:8500});
     }catch(err){
       if(err.status&&err.status<500)throw err;
       notify('reconnect');delay=2200;continue;
     }
     if(item.stage==='failed')throw Error('failed');
     if(item.stage==='ready'){
       const packet=unpack(item.envelope), iv=packet.slice(0,12);
       const result=await cryptoApi.decrypt({name:'AES-GCM',iv,additionalData:text(job+'.answer')},key,packet.slice(12));
       const row=JSON.parse(new TextDecoder().decode(result));
       if(row.error)throw Error(row.error);
       if(live){
         if(row.input?.engine!=='whisper'||typeof row.input.text!=='string'||!row.input.text.trim())throw Error('no_speech');
         if(row.review)return row;
       }else if(pcm){
         if(payload.unit&&row.engine==='phones'&&row.sounds)return row;
         if(payload.rehearse&&row.engine==='whisper'&&row.sounds)return row;
         if(row.engine!=='whisper'||typeof row.text!=='string'||!row.text.trim())throw Error('no_speech');
         return row;
       }
       if(typeof row.es!=='string'||!row.es.trim())throw Error('empty');
         for(const key of ['audio','tipAudio','leadAudio','exampleAudio','closingAudio'])if(row[key]&&!/^[A-Za-z0-9+/]+=*$/.test(row[key]))delete row[key];
       return row;
     }
     notify(item.stage==='active'?'thinking':'waiting');
     delay=Date.now()-start>35000?1900:Date.now()-start>8500?900:380;
   }
   throw Error(signal.aborted?'cancelled':'timeout');
 }finally{
   try{await api('',{op:'clear',job},{keepalive:true,ms:3500})}catch{}
 }
}
function transcribe(pcm,signal,language='es',phones=false,dialogue=false){
 return request({mode:'transcribe',language,phones:!!phones&&language!=='de',dialogue},signal,undefined,pcm);
}
function rehearse(pcm,signal){
 return request({mode:'transcribe',language:'auto',phones:true,rehearse:true},signal,undefined,pcm);
}
function sounds(pcm,signal){
 return request({mode:'transcribe',language:'es',phones:true,unit:true},signal,undefined,pcm);
}
D.talk={request,transcribe,sounds,rehearse};
})(Dilo);
