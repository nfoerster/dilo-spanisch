(function(D){
'use strict';
const {ui}=D;
const KEY='dilo.progress.v1';
const PREV=KEY+'.backup';
let storageOK=true;
function loaded(raw){
 try{return raw?D.restore(raw):null}catch{return null}
}
function warn(){
 if(!storageOK&&!D.folder.active)return 'Der Browser kann nicht speichern. Sichere deinen Lernstand vor dem Schließen über die Einstellungen.';
 return '';
}
function keepCache(json){
 try{
   const previous=localStorage.getItem(KEY);
   if(previous&&loaded(previous)&&previous!==json){
     try{localStorage.setItem(PREV,previous)}catch{localStorage.removeItem(PREV)}
   }
   localStorage.setItem(KEY,json);storageOK=true;
 }catch{storageOK=false}
}
async function load(){
 let local,backup;
 try{local=localStorage.getItem(KEY);backup=localStorage.getItem(PREV)}catch{storageOK=false}
 const current=loaded(local),previous=loaded(backup);
 const fromDisk=await D.folder.restoreLink();
 const winner=[current,previous,fromDisk].filter(Boolean).sort((a,b)=>b.updated-a.updated)[0];
 ui.banner=warn();
 if(!winner&&(local!=null||backup!=null)){
   device.blocked=true;
   ui.banner='Lernstand unlesbar. Deine Daten bleiben erhalten. Bitte lies unter Einstellungen eine Sicherung ein.';
 }else if(winner&&winner!==current){
   keepCache(JSON.stringify(winner));
   ui.banner=winner===fromDisk?'Dilo hat deinen Lernstand aus dem verbundenen Ordner geladen.':'Dilo hat die letzte lesbare Kopie deines Lernstands wiederhergestellt.';
 }
 return winner||D.fresh();
}
function save(){
 if(device.blocked||device.conflict)return;
 const s=ui.s;
 s.updated=Math.max(Date.now(),s.updated+1);
 const json=JSON.stringify(s);
 keepCache(json);
 if(D.folder.active)D.folder.store(json,D.summary(s));
 const message=warn();
 if(message&&ui.banner!==message){D.toast(message,6500);ui.banner=message}
 else if(!message&&ui.banner.startsWith('Der Browser kann nicht'))ui.banner='';
}
function download(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),20000);
}
function exportState(report=false){
 if(report)download('Dilo-Lernbericht-'+D.day()+'.md',D.summary(ui.s),'text/markdown;charset=utf-8');
 else download('Dilo-Lernstand-'+D.day()+'.json',JSON.stringify(ui.s,null,2),'application/json');
}
let activeAudio=null,owner=null,playId=0;
function silence(){
 playId++;
 if(activeAudio){
   activeAudio.onended=null;activeAudio.onerror=null;activeAudio.pause();activeAudio.removeAttribute('src');activeAudio.load();
 }
 activeAudio=null;owner?.classList.remove('playing');owner=null;
}
async function play(url,button,speed=1,automatic=false){
 if(!url||recorder.busy)return false;
 const toggle=button&&owner===button;
 silence();
 if(toggle)return true;
 const player=new Audio();activeAudio=player;
 owner=button;button?.classList.add('playing');
 player.preload='auto';player.playbackRate=speed;player.preservesPitch=true;
 const finish=()=>{if(activeAudio===player)silence()};
 player.onended=finish;
 try{player.src=url;player.playbackRate=speed;await player.play();return true}
 catch(err){
   if(activeAudio===player){
     finish();
     if(!automatic||err.name!=='NotAllowedError')D.toast('Der Ton konnte nicht abgespielt werden. Öffne Dilo im Browser und versuche es noch einmal.');
   }
   return false;
 }
}
function say(text,role='a',button=null,speed=ui.s.prefs.speed,auto=false){
 if(!text||(auto&&(ui.s.prefs.quiet||!ui.s.prefs.autoplay||document.hidden||D.dialog.open)))return;
 const stem=D.voiceMap[role]?.[text]||D.voiceMap.a[text]||D.voiceMap.b[text];
 if(!stem){D.toast('Für diesen Satz ist kein Hörbeispiel verfügbar.');return}
 if(D.pack){
   const toggle=button&&owner===button;
   silence();
   if(toggle)return;
   const id=playId;
   return D.pack.clip(stem).then(url=>id===playId&&play(url,button,speed,auto)).catch(()=>{
     if(id===playId)D.toast('Dieses Hörbeispiel fehlt noch. Lade den Offlinekurs mit Internetverbindung.');
   });
 }
 return play(D.asset('voices/'+stem+'.mp3'),button,speed,auto);
}
function pack(parts,sampleRate){
 const total=parts.reduce((sum,p)=>sum+p.length,0);
 const src=new Float32Array(total);
 let offset=0;
 for(const p of parts){src.set(p,offset);offset+=p.length}
 const ratio=sampleRate/16000;
 const out=new Int16Array(Math.floor(total/ratio));
 let squares=0;
 for(let i=0;i<out.length;i++){
   const a=Math.round(i*ratio), b=Math.round((i+1)*ratio);
   let sum=0;for(let j=a;j<b;j++)sum+=src[j];
   const v=Math.max(-1,Math.min(1,sum/(b-a||1)));
   out[i]=Math.round(v*32767);squares+=v*v;
 }
 return {pcm:out,rms:Math.sqrt(squares/(out.length||1))};
}
function waveUrl(samples){
 const bytes=samples.byteLength,head=new DataView(new ArrayBuffer(44));
 const tag=(i,s)=>[...s].forEach((ch,j)=>head.setUint8(i+j,ch.charCodeAt(0)));
 tag(0,'RIFF');head.setUint32(4,36+bytes,true);tag(8,'WAVE');tag(12,'fmt ');
 head.setUint32(16,16,true);head.setUint16(20,1,true);head.setUint16(22,1,true);
 head.setUint32(24,16000,true);head.setUint32(28,32000,true);head.setUint16(32,2,true);
 head.setUint16(34,16,true);tag(36,'data');head.setUint32(40,bytes,true);
 return URL.createObjectURL(new Blob([head,samples],{type:'audio/wav'}));
}
const recorder={busy:false,gen:0,phase:'idle',url:null,text:null,error:'',message:'',context:null,stream:null,processor:null,parts:[],started:0};
function release(){
 const r=recorder;
 clearTimeout(r.timeout);cancelAnimationFrame(r.raf);
 r.stream?.getTracks().forEach(t=>t.stop());r.stream=null;
 if(r.processor){r.processor.disconnect();r.processor=null}
 if(r.context){r.context.close().catch(()=>{});r.context=null}
 r.busy=false;
}
function clear(){
 const r=recorder;
 ++r.gen;release();silence();
 if(r.url){URL.revokeObjectURL(r.url);r.url=null}
 r.parts=[];r.text=null;r.error='';r.message='';r.phase='idle';r.started=0;
}
async function startMic(){
 if(recorder.busy||!ui.run||ui.s.prefs.quiet)return;
 clear();const r=recorder,gen=r.gen;
 r.busy=true;r.phase='waiting';D.refreshTask();
 try{
   if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext)throw new Error('unsupported');
   const ctx=r.context=new AudioContext({sampleRate:16000});
   await ctx.resume();
   if(gen!==r.gen)return;
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true,autoGainControl:true},video:false});
   if(gen!==r.gen){stream.getTracks().forEach(t=>t.stop());return}
   r.stream=stream;
   const source=ctx.createMediaStreamSource(stream),gain=ctx.createGain();gain.gain.value=0;
   let processor;
   try{
     if(!ctx.audioWorklet)throw new Error('compatibility');
     const script=URL.createObjectURL(new Blob(['('+D.capture.toString()+')()'],{type:'text/javascript'}));
     try{await ctx.audioWorklet.addModule(script)}finally{URL.revokeObjectURL(script)}
     if(gen!==r.gen)return;
     processor=new AudioWorkletNode(ctx,'dilo-capture');
     processor.port.onmessage=event=>{if(gen===r.gen&&r.phase==='listening')r.parts.push(event.data)};
   }catch{
     if(gen!==r.gen)return;
     processor=ctx.createScriptProcessor(1024,1,1);
     processor.onaudioprocess=event=>{if(gen===r.gen&&r.phase==='listening')r.parts.push(new Float32Array(event.inputBuffer.getChannelData(0)))};
   }
   r.processor=processor;r.rate=ctx.sampleRate;
   source.connect(processor);processor.connect(gain);gain.connect(ctx.destination);
   r.phase='listening';r.started=performance.now();
   r.timeout=setTimeout(stopMic,15000);
   if(device.canRecognize)D.speech.warm();
   D.refreshTask();
   const pulse=()=>{
     if(gen!==r.gen||r.phase!=='listening')return;
     const bar=document.getElementById('voice-level'),timer=document.getElementById('voice-timer');
     if(bar){
       const sample=r.parts.at(-1),v=sample?Math.max(...sample.map(Math.abs)):0;
       bar.style.setProperty('--level',Math.min(1,v*6));
     }
     if(timer)timer.textContent=D.clock(performance.now()-r.started);
     r.raf=requestAnimationFrame(pulse);
   };
   pulse();
 }catch(err){
   if(gen!==r.gen)return;
   release();r.phase='error';
   r.error=err.name==='NotAllowedError'?'Kein Zugriff aufs Mikrofon. Erlaube es in den Geräteeinstellungen oder sprich ohne Aufnahme.':
   err.name==='NotFoundError'?'Kein Mikrofon gefunden. Du kannst laut antworten und selbst vergleichen.':'Das Mikrofon ist gerade nicht verfügbar. Du kannst auch ohne Aufnahme üben.';
   D.refreshTask();
 }
}
async function stopMic(){
 const r=recorder,gen=r.gen;
 if(r.phase==='waiting'){clear();D.refreshTask();return}
 if(r.phase!=='listening')return;
 r.phase='processing';
 release();
 const {pcm,rms}=pack(r.parts,r.rate);r.parts=[];
 if(pcm.length<5400||rms<.0022){
   r.phase='error';r.error='Ich habe kaum etwas gehört. Sprich etwas näher am Mikrofon oder vergleiche ohne Aufnahme.';D.refreshTask();return;
 }
 r.url=waveUrl(pcm);
 ui.run.recorded=true;
 if(device.canRecognize){
   r.busy=true;D.refreshTask();
   const res=await D.speech.recognize(pcm);
   if(gen!==r.gen)return;
   r.text=res.ok?String(res.text||'').trim():'';
   r.message=res.ok?'Ich konnte die Wörter nicht sicher erkennen. Vergleiche die Aufnahme selbst.':'Die lokale Erkennung ist gerade nicht verfügbar. Hör dir die Aufnahme selbst an.';
 }
 if(gen!==r.gen)return;
 r.busy=false;r.phase='ready';D.refreshTask();
}
function replay(btn){if(recorder.url)play(recorder.url,btn)}
const device=D.device={canRecognize:D.speech.supported,blocked:false,conflict:false,load,save,exportState,say,play,silence,recorder,startMic,stopMic,clear,replay,pack,waveUrl};
window.addEventListener('storage',evt=>{
 if(evt.key!==KEY||!evt.newValue)return;
 const s=loaded(evt.newValue);
 if(!s||s.updated<=ui.s.updated)return;
 if(!ui.run&&!D.dialog.open){ui.s=s;D.render?.();return}
 device.conflict=true;
 ui.banner='Ein anderes Fenster hat gespeichert. Lade die Seite neu, um mit dem aktuellen Stand weiterzulernen.';
 clear();D.toast(ui.banner,13000);
});
})(Dilo);
