/* One native-rate capture pipeline for training, hands-free chat and the device test. */
(function(D){
'use strict';
const {btn,ic,e}=D,Context=window.AudioContext||window.webkitAudioContext;
const pref=key=>{try{return localStorage.getItem('dilo.mic.'+key)||''}catch{return ''}};
const remember=(key,value)=>{try{localStorage.setItem('dilo.mic.'+key,value)}catch{}};
let current=null,test=null;
function path(){
 if(pref('engine')!=='browser'&&D.live?.whisper)return 'whisper';
 return D.speech.supported?'browser':'listen';
}
function label(route=path()){
 if(route==='whisper')return D.live?.phones?'Whisper + Lautprüfung · verschlüsselt an deinen PC':'Whisper · verschlüsselt an deinen PC';
 return route==='browser'?'Worterkennung auf diesem Gerät':'Aufnehmen und selbst vergleichen';
}
function explanation(error){
 return ({
   NotAllowedError:'Kein Mikrofonzugriff. Erlaube das Mikrofon in den Website-Einstellungen und in den Geräteeinstellungen. Öffne Dilo bei Bedarf direkt in Chrome oder Edge.',
   SecurityError:'Mikrofon gesperrt. Öffne Dilo direkt in Chrome oder Edge und erlaube den Zugriff.',
   NotReadableError:'Auf das Mikrofon kann gerade nicht zugegriffen werden. Schließe andere Aufnahme-Apps oder wähle ein anderes Mikrofon.',
   NotFoundError:'Kein Mikrofon gefunden. Verbinde dein Mikrofon oder wähle in den Einstellungen ein anderes aus.',
   OverconstrainedError:'Das gewählte Mikrofon ist nicht angeschlossen. Wähle in den Einstellungen „Standardmikrofon“.',
   unsupported:'Hier ist kein Mikrofonzugriff möglich. Öffne Dilo direkt in Chrome oder Edge.',
   embedded:'Dieses Fenster blockiert das Mikrofon. Öffne Dilo über „Dilo am PC öffnen“ im Tutor oder auf dem Handy in Chrome.',
   background:'Ich höre ein gleichmäßiges Geräusch, aber keine deutliche Stimme. Prüfe den Eingang und den Abstand zum Mikrofon.',
   interrupted:'Die Aufnahme wurde unterbrochen. Prüfe, ob das Mikrofon noch verbunden ist.',
   muted:'Vom Mikrofon kommt kein Ton. Prüfe die Stummschaltung und teste in den Einstellungen, welches Mikrofon aktiv ist.',
   quiet:'Ich habe zu wenig gehört. Sprich näher am Mikrofon oder prüfe den Pegel in den Einstellungen.',
   no_speech:'Ich konnte keine Wörter sicher erkennen. Sprich den Satz noch einmal in deinem Tempo.',
   whisper_failed:'Whisper konnte die Aufnahme nicht lesen. Prüfe den PC-Tutor oder wähle die Browser-Erkennung.',
   whisper_missing:'Whisper ist am PC nicht verfügbar. Starte den aktuellen Tutor neu.',
   recognition:'Die Worterkennung ist nicht bereit. Starte den PC-Tutor oder lade den Offlinekurs vollständig.',
   phones_missing:'Die Lautprüfung ist gerade nicht erreichbar. Starte den aktuellen PC-Tutor und versuche es noch einmal.',
   word_missing:'Für dieses Wort ist gerade kein Vorbild verfügbar.',
   language:'Für Deutsch brauchst du einen verbundenen PC mit Whisper.',
   offline:'Der Tutor ist offline. Starte ihn am PC oder lade den Offlinekurs für die Browser-Erkennung.',
   busy_or_offline:'Dein PC ist gerade belegt. Probiere es gleich noch einmal.',
   timeout:'Der PC antwortet gerade nicht. Prüfe die Verbindung zum Tutor.'
 })[error?.name!=='Error'&&error?.name||error?.message]||'Die Aufnahme konnte nicht ausgewertet werden. Teste das Mikrofon in den Einstellungen und versuche es noch einmal.';
}
function close(r=current){
 if(!r)return;
 if(current===r)current=null;
 clearTimeout(r.timer);clearTimeout(r.deadline);clearTimeout(r.hang);
 r.stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});
 if(r.processor?.port){r.processor.port.onmessage=null;r.processor.port.close()}
 else if(r.processor)r.processor.onaudioprocess=null;
 for(const node of [r.source,r.processor,r.gain])node?.disconnect();
 if(r.ctx&&r.ctx.state!=='closed')r.ctx.close().catch(()=>{});
}
function cancel(){
 if(current)current.parts.length=0;
 close();
}
function meter(){
 const r=current;if(!r?.start)return null;
 return {ms:performance.now()-r.start,level:Math.max(0,Math.min(1,r.level)),speech:r.onset!==null,label:r.label};
}
function fail(r,error){
 if(current!==r)return;
 cancel();r.fail(error);
}
function blocked(){
 if(!navigator.mediaDevices?.getUserMedia||!Context)return 'unsupported';
 try{
   const policy=document.permissionsPolicy||document.featurePolicy;
   if(policy?.allowsFeature&&!policy.allowsFeature('microphone'))return 'embedded';
 }catch{}
 return '';
}
function push(r,part){
 if(current!==r||!r.start||!part?.length)return;
 r.parts.push(part);
 // Analyse 20 ms frames, independent of the audio backend's block size.
 for(let i=0;i<part.length;i++){
   const v=part[i];r.energy+=v*v;r.n++;
   if(r.n<r.frame)continue;
   const amp=Math.sqrt(r.energy/r.n);
   r.count+=r.n;r.n=0;r.energy=0;
   r.peak=Math.max(r.peak,amp);
   r.level=Math.max(r.level*.80,Math.min(1,Math.sqrt(amp*7.5)));
   // A fan, steady hum or electronic hiss can be louder than a soft voice.
   // Detect a steady background before the utterance and during trailing pauses.
   r.recent.push(amp);if(r.recent.length>14)r.recent.shift();
   if(r.recent.length===14){
     const hi=Math.max(...r.recent),lo=Math.min(...r.recent);
     if(hi>0&&lo>hi*.72){
       r.floor=lo;
       if(r.peak<lo*1.65){r.onset=null;r.hit=0;r.last=0}
     }else if(hi<r.floor*.65)r.floor=hi;
   }
   const limit=Math.max(.00095,Math.min(.055,Math.max(r.floor*1.8,r.noise*2.5)));
   if(amp>=limit){
     r.hit++;r.gap=0;
     if(r.hit>=4){
       if(r.onset===null)r.onset=Math.max(0,r.count-r.frame*r.hit);
       r.last=r.count;
     }
   }else{
     if(++r.gap>2)r.hit=0;
     if(r.onset===null&&amp<.003)r.noise=r.noise*.87+amp*.13;
   }
   if((r.onset!==null&&r.count-r.last>r.rate*r.pause)||(r.onset===null&&r.count>=r.rate*8.5)||r.count>=r.rate*15){
     r.finish();return;
   }
 }
}
async function open(finish,onError,{pause=1.28}={}){
 cancel();
 const reason=blocked();if(reason)throw Error(reason);
 const r=current={parts:[],count:0,energy:0,n:0,hit:0,gap:0,peak:0,noise:.00045,floor:0,recent:[],level:0,onset:null,last:0,
   start:0,pause,finish,fail:onError};
 try{
   // Open inside the click even while recognition or audio resources are still loading.
   const ctx=r.ctx=new Context();
   const waking=ctx.resume().catch(()=>{});
   const deviceId=pref('input');
   const audio={channelCount:{ideal:1},echoCancellation:true,noiseSuppression:true,autoGainControl:true};
   if(deviceId)audio.deviceId={exact:deviceId};
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio});
   if(r!==current){stream.getTracks().forEach(t=>t.stop());return null}
   r.stream=stream;
   const track=stream.getAudioTracks()[0];
   if(!track||track.readyState==='ended')throw Error('interrupted');
   track.onended=()=>fail(r,Error('interrupted'));r.label=track.label||'Standardmikrofon';
   r.hang=setTimeout(()=>fail(r,Error('muted')),5500);
   await waking;
   if(r!==current)return null;
   r.rate=ctx.sampleRate;r.frame=Math.round(r.rate/50);
   const source=r.source=ctx.createMediaStreamSource(stream),gain=r.gain=ctx.createGain();
   gain.gain.value=0;
   try{
     if(!ctx.audioWorklet)throw Error('compat');
     const script=URL.createObjectURL(new Blob(['('+D.capture.toString()+')()'],{type:'text/javascript'}));
     try{await ctx.audioWorklet.addModule(script)}finally{URL.revokeObjectURL(script)}
     if(r!==current)return null;
     r.processor=new AudioWorkletNode(ctx,'dilo-capture');
     r.processor.port.onmessage=ev=>push(r,ev.data);
     r.processor.onprocessorerror=()=>fail(r,Error('interrupted'));
   }catch{
     if(r!==current)return null;
     r.processor=ctx.createScriptProcessor(1024,1,1);
     r.processor.onaudioprocess=ev=>push(r,ev.inputBuffer.getChannelData(0).slice());
   }
   source.connect(r.processor);r.processor.connect(gain);gain.connect(ctx.destination);
   r.start=performance.now();clearTimeout(r.hang);
   r.timer=setTimeout(()=>{if(r===current&&!r.count)fail(r,Error('muted'))},2150);
   r.deadline=setTimeout(()=>{if(current===r)finish()},15000);
   return r;
 }catch(error){if(r===current){cancel();throw error}return null}
}
function take(){
 const r=current;if(!r?.start)throw Error('interrupted');
 close(r);
 if(r.peak<.00015)throw Error('muted');
 if(r.floor>.0009&&r.peak<r.floor*1.65)throw Error('background');
 if(r.onset===null)throw Error('quiet');
 const {pcm}=D.device.pack(r.parts,r.rate);r.parts=[];
 const end=Math.min(pcm.length,Math.ceil(r.last*16000/r.rate)+4800);
 const samples=pcm.slice(Math.max(0,Math.floor(r.onset*16000/r.rate)-3520),end).slice(0,240000);
 if(samples.length<2000)throw Error('quiet');
 // Increase low-level microphones without clipping the recording.
 let peak=1;for(const x of samples)peak=Math.max(peak,Math.abs(x));
 const gain=Math.max(1,Math.min(20,26500/peak));
 if(gain>1)for(let i=0;i<samples.length;i++)samples[i]=Math.round(samples[i]*gain);
 return samples;
}
function warm(route){
 if(route==='browser'&&D.speech.supported){
   (D.pack?D.pack.prepareSpeech():D.speech.warm()).catch(()=>{});
 }
}
async function recognize(pcm,route,signal,free=false,language='es',phones=false){
 if(signal.aborted)throw Error('cancelled');
 if(route==='whisper'){
   try{return await D.talk.transcribe(pcm,signal,language,phones,free)}
   catch(error){
     // Never silently send speech to a different service. The fallback runs in this tab.
     if(signal.aborted||language!=='es'||!D.speech.supported||!D.speech.ready&&!D.pack?.ready?.())throw error;
   }
 }
 if(language!=='es')throw Error('language');
 if(route==='listen')throw Error('recognition');
 if(D.pack&&!D.speech.ready&&!await D.pack.prepareSpeech())throw Error('recognition');
 if(signal.aborted)throw Error('cancelled');
 const result=await D.speech.recognize(pcm,free);
 if(!result.ok)throw Error('recognition');
 if(!result.text?.replaceAll('…','').trim())throw Error('no_speech');
 return {text:result.text.trim(),engine:'browser'};
}
function panel(){
 return '<div class="pref mic-prefs"><b>Mikrofon</b>'+
   '<label for="mic-input">Audioeingang</label><select id="mic-input"><option value="">Standardmikrofon</option></select>'+
   '<div id="mic-test" aria-live="polite"></div>'+
   (D.talk?'<label for="mic-engine">Worterkennung</label><select id="mic-engine">'+
     '<option value="auto">Automatisch · PC bevorzugt</option>'+
     '<option value="browser"'+(pref('engine')==='browser'?' selected':'')+'>Nur in diesem Browser</option></select>':'')+
   '<p class="footnote" data-mic-route>'+e(label())+'</p>'+
   '<p class="footnote">'+(D.talk?'Die Testaufnahme bleibt hier, bis du sie mit Whisper prüfen lässt. ':'')+'Dilo vergleicht Wörter und Reihenfolge. Bei der Lautprüfung suchen zwei Modelle auf dem PC nach auffälligen Lauten. Eine Einschätzung kann unsicher sein. '+
   (D.talk?'Bei verbundenem Tutor verarbeitet Whisper deine kurzen Aufnahmen am PC. Sonst übernimmt der Browser. Mit „Nur in diesem Browser“ bleibt der Ton hier. ':'')+
   'Dein Lernstand enthält keine Aufnahmen.</p></div>';
}
async function inputs(){
 const field=D.$('#mic-input');if(!field)return;
 const selected=pref('input');
 let devices=[];
 try{devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default')}catch{}
 if(!field.isConnected)return;
 field.innerHTML='<option value="">Standardmikrofon</option>'+devices.map((d,i)=>'<option value="'+e(d.deviceId)+'">'+e(d.label||'Mikrofon '+(i+1))+'</option>').join('');
 if(selected&&!devices.some(d=>d.deviceId===selected))field.add(new Option('Gewähltes Mikrofon · Zugriff prüfen',selected));
 field.value=selected;
}
function drawTest(){
 const box=D.$('#mic-test');if(!box)return;
 const r=test;
 if(blocked()){
   box.innerHTML='<p class="recorder-error">'+e(explanation(Error(blocked())))+'</p>';
   return;
 }
 box.innerHTML=(r?.error?'<p class="recorder-error">'+e(r.error)+'</p>':'')+
  (r?.waiting?'<div class="mic-sample">Mikrofon wird geöffnet … '+btn('test-cancel','','Abbrechen','btn small secondary')+'</div>':
    r?.live?'<div class="mic-sample"><meter aria-label="Mikrofonpegel" min="0" max="1" value="0"></meter>'+btn('test-stop','',ic('Square',13,'filled')+'Stopp','btn small secondary')+'</div><small>'+e(r.name)+' · Sag kurz „Hola“.</small>':
    '<div class="mic-sample">'+btn('test-mic','',ic('Mic',17)+(r?.url?'Erneut testen':'Mikrofon testen'),'btn soft small')+
    (r?.url?btn('test-play','',ic('Play',14,'filled')+'Anhören','btn secondary small'):'')+'</div>'+
    (r?.url?'<small>'+e(r.name)+' · Ton erkannt.</small>':'<small>Nach deiner Freigabe kannst du den Eingang auswählen.</small>'));
 if(r?.url&&path()!=='listen'){
   const action=r.checking?'Prüfe …':path()==='whisper'?'Mit Whisper am PC prüfen':'Im Browser prüfen';
   box.insertAdjacentHTML('beforeend','<div class="mic-sample">'+btn('test-recognize','',ic('AudioLines',16)+action,'btn small secondary','',r.checking?'disabled':'')+'</div>'+
    (r.heard?'<div class="mic-heard" role="status">'+e(r.heard)+'</div>':''));
 }
}
function discardTest(){
 if(!test)return;
 if(test.live||test.waiting)cancel();
 test.ctrl?.abort();cancelAnimationFrame(test.frame);
 if(test.url)URL.revokeObjectURL(test.url);
 D.device.silence();test=null;
}
async function testMic(action,btn){
 if(action==='test-recognize'&&test?.samples&&!test.checking){
   const r=test;
   const ctrl=r.ctrl=new AbortController();
   r.error='';r.heard='';r.checking=true;drawTest();
   try{
     const result=await recognize(r.samples,path(),ctrl.signal,true);
     r.heard=(result.engine==='whisper'?'Whisper':'Der Browser')+' hat „'+result.text+'“ erkannt.';
   }catch(error){r.error=explanation(error)}
   finally{if(test===r){r.checking=false;r.ctrl=null;drawTest()}}
   return;
 }
 if(action==='test-play'){if(test?.url)D.device.play(test.url,btn);return}
 if(action==='test-stop'&&test?.live){
   test.live=false;cancelAnimationFrame(test.frame);
   try{test.samples=take();test.url=D.device.waveUrl(test.samples)}catch(error){test.error=explanation(error)}
   drawTest();return;
 }
 discardTest();D.device.silence();
 if(action!=='test-mic'){drawTest();return}
 const r=test={waiting:true};drawTest();
 const failed=error=>{
   if(test!==r)return;
   cancelAnimationFrame(r.frame);r.waiting=false;r.live=false;r.error=explanation(error);drawTest();
 };
 try{
   const stream=await open(()=>testMic('test-stop'),failed);
   if(!stream||test!==r)return;
   r.live=true;r.name=stream.label;r.waiting=false;drawTest();inputs();
   function step(){
     if(test!==r||!r.live)return;
     const gauge=D.$('#mic-test meter');if(gauge)gauge.value=meter()?.level||0;
     r.frame=requestAnimationFrame(step);
   }
   step();
 }catch(error){failed(error)}
}
function refresh(){
 for(const n of document.querySelectorAll('[data-mic-route]'))n.textContent=label();
 if(test?.url&&!test.checking)drawTest();
 D.drill?.refresh();
}
document.addEventListener('change',ev=>{
 const field=ev.target;
 if(field.id==='mic-input'){discardTest();remember('input',field.value);drawTest()}
 if(field.id==='mic-engine'){remember('engine',field.value);refresh()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&test){discardTest();drawTest()}});
window.addEventListener('pagehide',()=>{discardTest();cancel()});
D.mic={open,take,cancel,meter,path,label,warm,recognize,explanation,
 panel,discardTest,testMic,refresh,blocked,initPanel(){drawTest();inputs();D.live?.check()},
 get active(){return Boolean(current)},get browserOnly(){return pref('engine')==='browser'}};
})(Dilo);
