(function(D){
'use strict';
const {ui}=D;
const KEY='dilo.progress.v1';
const PREV=KEY+'.backup';
let storageOK=true;
// This optional greeting belongs to the browser. Do not copy it to a learning
// record, report, microphone hint or model prompt.
function nameKey(){return D.cloud?D.cloud.nameKey:'dilo.display-name.v1'}
function validName(value){
 return value.length<=18&&/^(?:\p{L}[\p{L}\p{M}]*(?:[ '’-]\p{L}[\p{L}\p{M}]*)*)?$/u.test(value);
}
function nickname(){
 try{
   const key=nameKey(),value=key?localStorage.getItem(key)||'':'';
   return validName(value)?value:'';
 }catch{return ''}
}
function rememberName(raw){
 const key=nameKey(),name=raw.normalize('NFC').trim().replace(/\s+/g,' ');
 if(!key)return 'Melde dich zuerst wieder in Dilo an.';
 if(!validName(name))return 'Nutze bis zu 18 Zeichen mit Buchstaben, Leerzeichen, Bindestrich oder Apostroph.';
 try{
   if(name)localStorage.setItem(key,name);else localStorage.removeItem(key);
   return '';
 }catch{return 'Dieser Browser konnte den Namen nicht speichern.'}
}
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
async function play(url,button,speed=1,automatic=false,onEnd=null){
 if(!url||recorder.busy||D.mic.active)return false;
 const toggle=button&&owner===button;
 silence();
 if(toggle)return true;
 const player=new Audio();activeAudio=player;
 owner=button;button?.classList.add('playing');
 player.preload='auto';player.playbackRate=speed;player.preservesPitch=true;
 const finish=ok=>{if(activeAudio===player){silence();onEnd?.(ok)}};
 player.onended=()=>finish(true);player.onerror=()=>finish(false);
 try{player.src=url;player.playbackRate=speed;await player.play();return true}
 catch(err){
   if(activeAudio===player){
     finish(false);
     if(!automatic||err.name!=='NotAllowedError')D.toast('Der Ton konnte nicht abgespielt werden. Öffne Dilo im Browser und versuche es noch einmal.');
   }
   return false;
 }
}
function say(text,role='a',button=null,speed=ui.s.prefs.speed,auto=false,onEnd=null){
 if(!text||(auto&&(ui.s.prefs.quiet||!ui.s.prefs.autoplay||document.hidden||D.dialog.open)))return;
 const stem=D.voiceMap[role]?.[text]||D.voiceMap.a[text]||D.voiceMap.b[text];
 if(!stem){D.toast('Für diesen Satz ist kein Hörbeispiel verfügbar.');return}
 if(D.pack){
   const toggle=button&&owner===button;
   silence();
   if(toggle)return;
   const id=playId;
   return D.pack.clip(stem).then(url=>id===playId&&play(url,button,speed,auto,onEnd)).catch(()=>{
     if(id===playId)D.toast('Dieses Hörbeispiel fehlt noch. Lade den Offlinekurs mit Internetverbindung.');
   });
 }
 return play(D.asset('voices/'+stem+'.mp3'),button,speed,auto,onEnd);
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
   const a=Math.min(total-1,Math.round(i*ratio)), b=Math.min(total,Math.max(a+1,Math.round((i+1)*ratio)));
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
const recorder={busy:false,gen:0,phase:'idle',url:null,text:null,error:'',message:'',stream:null,processor:null,route:'',ctrl:null};
function release(){
 const r=recorder;
 cancelAnimationFrame(r.raf);
 if(r.phase==='waiting'||r.phase==='listening')D.mic.cancel();
 r.stream=null;r.processor=null;
 r.ctrl?.abort();r.ctrl=null;r.busy=false;
}
function clear(){
 const r=recorder;
 D.drill?.release(r.coach);r.coach=null;r.verified=false;
 ++r.gen;release();silence();
 if(r.url){URL.revokeObjectURL(r.url);r.url=null}
 r.text=null;r.error='';r.message='';r.phase='idle';r.route='';
}
async function startMic(){
 if(recorder.busy||!ui.run||ui.s.prefs.quiet||document.hidden)return;
 clear();const r=recorder,gen=r.gen;
 r.busy=true;r.phase='waiting';r.route=D.mic.path();D.refreshTask();
 const failed=err=>{
   if(gen!==r.gen)return;
   release();r.phase='error';r.error=D.mic.explanation(err);D.refreshTask();
 };
 try{
   const capture=await D.mic.open(stopMic,failed);
   if(!capture||gen!==r.gen)return;
   r.stream=capture.stream;r.processor=capture.processor;
   r.phase='listening';D.refreshTask();D.mic.warm(r.route);
   const pulse=()=>{
     if(gen!==r.gen||r.phase!=='listening')return;
     const m=D.mic.meter(),bar=D.$('#voice-level'),timer=D.$('#voice-timer');
     if(m&&bar)bar.style.setProperty('--level',m.level);
     if(m&&timer)timer.textContent=D.clock(m.ms);
     const state=D.$('#voice-state');
     if(state&&m?.speech)state.textContent='Sprich weiter oder mach eine Pause, um zu prüfen.';
     r.raf=requestAnimationFrame(pulse);
   };
   pulse();
 }catch(err){failed(err)}
}
async function stopMic(){
 const r=recorder,gen=r.gen;
 if(r.phase==='waiting'){clear();D.refreshTask();return}
 if(r.phase!=='listening')return;
 r.phase='processing';cancelAnimationFrame(r.raf);
 r.stream=null;r.processor=null;
 const ctrl=r.ctrl=new AbortController();
 try{
   const pcm=D.mic.take();
   r.url=waveUrl(pcm);
   D.refreshTask();
   const res=await D.mic.recognize(pcm,r.route,ctrl.signal,false,'es',D.live?.phones);
   if(gen!==r.gen)return;
   r.text=res.text;r.route=res.engine;
   const t=D.stage(),match=D.compare(res.text,[D.info(t).es,...D.alternatives(t)]);
   r.coach=D.drill.analyze(match.example,res.sounds,pcm,match);
   ui.run.recorded=true;
 }catch(error){
   if(gen!==r.gen)return;
   if(r.url)r.message=D.mic.explanation(error);
   else r.error=D.mic.explanation(error);
 }
 if(gen!==r.gen)return;
 r.busy=false;r.ctrl=null;r.phase=r.url?'ready':'error';
 D.refreshTask();
 D.correctAloud();
 const feedback=D.$('.speech-result, .record-message, .recorder-error');
 if(feedback&&feedback.getBoundingClientRect().bottom>innerHeight-100)feedback.scrollIntoView({block:'center'});
}
function replay(btn){if(recorder.url)play(recorder.url,btn)}
const device=D.device={get playId(){return playId},get canRecognize(){return D.mic.path()!=='listen'},blocked:false,conflict:false,nickname,rememberName,load,save,exportState,say,play,silence,recorder,startMic,stopMic,clear,replay,pack,waveUrl};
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
