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
async function request(payload,signal,notify){
 const api=D.cloud.call,job=D.cloud.uid(),cryptoApi=crypto.subtle;
 const status=await api('?what=tutor');
 if(!status.online)throw Error('offline');
 if(signal.aborted)throw Error('cancelled');
 const pub=await cryptoApi.importKey('spki',unpack(status.pub),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 const raw=crypto.getRandomValues(new Uint8Array(32)), iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await cryptoApi.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
 const sealed=await cryptoApi.encrypt({name:'RSA-OAEP'},pub,raw);
 const body=await cryptoApi.encrypt({name:'AES-GCM',iv,additionalData:text(job+'.ask')},key,text(JSON.stringify(payload)));
 if(signal.aborted)throw Error('cancelled');
 const envelope=encode(combine(sealed,iv,body));
 try{
   await api('',{op:'ask',job,session:status.session,envelope});
   const start=Date.now();
   let delay=750;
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
       if(typeof row.es!=='string'||!row.es.trim())throw Error('empty');
       if(row.audio&&!/^[A-Za-z0-9+/]+=*$/.test(row.audio))delete row.audio;
       return row;
     }
     notify(item.stage==='active'?'thinking':'waiting');
     delay=Date.now()-start>35000?1900:1100;
   }
   throw Error(signal.aborted?'cancelled':'timeout');
 }finally{
   try{await api('',{op:'clear',job},{keepalive:true,ms:3500})}catch{}
 }
}
let rec=null;
function reset(){
 const r=rec;if(!r)return;
 rec=null;
 clearTimeout(r.timer);
 r.stream?.getTracks().forEach(t=>t.stop());
 r.source?.disconnect();r.processor?.disconnect();r.gain?.disconnect();
 if(r.processor?.port)r.processor.port.onmessage=null;
 if(r.ctx?.state!=='closed')r.ctx?.close().catch(()=>{});
}
async function begin(finish){
 reset();
 const r=rec={parts:[]};
 try{
   if(!navigator.mediaDevices?.getUserMedia||!D.speech.supported)throw Error('unsupported');
   const Context=window.AudioContext||window.webkitAudioContext;
   const ctx=r.ctx=new Context();
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,noiseSuppression:true,echoCancellation:true}});
   if(r!==rec){stream.getTracks().forEach(t=>t.stop());return}
   r.stream=stream;
   if(ctx.state==='suspended')await ctx.resume();
   if(r!==rec)return;
   r.rate=ctx.sampleRate;
   const source=r.source=ctx.createMediaStreamSource(stream),gain=r.gain=ctx.createGain();
   gain.gain.value=0;
   try{
     if(!ctx.audioWorklet)throw Error('compat');
     const script=URL.createObjectURL(new Blob(['('+D.capture.toString()+')()'],{type:'text/javascript'}));
     try{await ctx.audioWorklet.addModule(script)}finally{URL.revokeObjectURL(script)}
     if(r!==rec)return;
     r.processor=new AudioWorkletNode(ctx,'dilo-capture');
     r.processor.port.onmessage=ev=>{if(r===rec)r.parts.push(ev.data)};
   }catch{
     if(r!==rec)return;
     r.processor=ctx.createScriptProcessor(1024,1,1);
     r.processor.onaudioprocess=ev=>{if(r===rec)r.parts.push(ev.inputBuffer.getChannelData(0).slice())};
   }
   source.connect(r.processor);r.processor.connect(gain);gain.connect(ctx.destination);
   r.start=performance.now();r.timer=setTimeout(finish,14500);return true;
 }catch(error){if(rec===r)reset();throw error}
}
async function end(){
 const r=rec;if(!r)return '';
 reset();
 const {pcm,rms}=D.device.pack(r.parts,r.rate);r.parts=[];
 if(pcm.length<4500||rms<.0018)throw Error('quiet');
 const result=await D.speech.recognize(pcm,true);
 if(!result.ok)throw Error('recognition');
 return result.text?.trim()||'';
}
function meter(){
 if(!rec?.start)return null;
 const part=rec.parts.at(-1),level=part?Math.max(...part.map(Math.abs)):0;
 return {ms:performance.now()-rec.start,level:Math.min(1,level*7)};
}
D.talk={request,begin,end,reset,meter};
})(Dilo);
