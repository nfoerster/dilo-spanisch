/* Play course samples into real browser audio nodes. Never request a physical microphone. */
async function install(page){
 await page.evaluate(()=>{
   const sim=window.sim={source:'¡Hola!',level:1,rate:48000,delay:.36,calls:0,tracks:[],playing:new Set(),overlap:0,played:0};
   const original=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(...args){
     sim.played++;
     const release=()=>sim.playing.delete(this);
     this.addEventListener('ended',release,{once:true});
     this.addEventListener('pause',release,{once:true});
     this.addEventListener('error',release,{once:true});
     sim.playing.add(this);
     return original.apply(this,args);
   };
   navigator.mediaDevices.getUserMedia=async constraints=>{
     sim.calls++;sim.constraints=constraints;
     sim.overlap+=[...sim.playing].filter(x=>!x.paused&&!x.ended).length;
     if(sim.source==='denied')throw new DOMException('Denied','NotAllowedError');
     if(sim.source==='delayed')await new Promise(r=>setTimeout(r,950));
     const ctx=sim.ctx=new AudioContext({sampleRate:sim.rate});
     await ctx.resume();
     const target=ctx.createMediaStreamDestination(),track=target.stream.getAudioTracks()[0];
     sim.tracks.push(track);
     const close=track.stop.bind(track);track.stop=()=>{close();ctx.close().catch(()=>{})};
     if(['silent','delayed'].includes(sim.source))return target.stream;
     if(['hum','hum-speech'].includes(sim.source)){
       const tone=ctx.createOscillator(),hum=ctx.createGain();tone.frequency.value=150;hum.gain.value=.008;
       tone.connect(hum);hum.connect(target);tone.start();
       if(sim.source==='hum')return target.stream;
     }
     const stem=Dilo.voiceMap.a[sim.source==='hum-speech'?'Agua sin gas.':sim.source];
     const url=sim.source.startsWith('data:audio/mpeg;base64,')?sim.source:Dilo.pack?await Dilo.pack.clip(stem):Dilo.asset('voices/'+stem+'.mp3');
     const file=await fetch(url);
     const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
     const input=ctx.createBufferSource(),gain=ctx.createGain();
     input.buffer=buffer;input.connect(gain);gain.gain.value=sim.level;gain.connect(target);
     input.start(ctx.currentTime+sim.delay);
     return target.stream;
   };
 });
}
async function set(p,source,level=1){
 await p.evaluate(([source,level])=>Object.assign(window.sim,{source,level})&&true,[source,level]);
}
const report=p=>p.evaluate(()=>({calls:sim.calls,playing:sim.played,
 overlap:sim.overlap,active:sim.tracks.filter(t=>t.readyState!=='ended').length}));
module.exports={install,set,report};
