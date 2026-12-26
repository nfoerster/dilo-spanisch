const {start,url,watch}=require('./browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({locale:'de-DE'});const errors=watch(p),requests=[];
 p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
 await p.goto(url);await p.waitForSelector('html[data-ready]');
 const status=await p.evaluate(async()=>{
    const D=Dilo,t=performance.now();await D.speech.warm();
    return {ready:D.speech.ready,ms:performance.now()-t,origin:location.origin,folder:typeof window.showDirectoryPicker,save:typeof window.showSaveFilePicker};
 });
 console.log('Local speech',status);
 assert.equal(status.ready,true);
 const items=['¡Hola!', 'Buenos días.', 'Buenas tardes.', 'Buenas noches.', '¡Adiós!', '¡Hasta luego!', 'Me llamo Norman.', '¿Cómo te llamas?', 'Soy de Alemania.', '¿Y tú?', '¡Nos vemos mañana!', 'Bien, gracias.', 'Una cerveza, por favor.', 'La cuenta, por favor.', 'Un café con leche, por favor.', 'Agua sin gas.', 'Agua con gas.', 'A nombre de Norman.', 'Para tres personas.', 'Sin nueces, por favor.', '¿Tiene una mesa tranquila?', 'A la derecha.', 'A la izquierda.', '¿Dónde está el centro?', 'Todo recto.', 'Tengo una reserva a nombre de Norman.', 'No entiendo.', 'Más despacio, por favor.', 'No funciona el aire acondicionado.', '¿Me lo deja en diez euros?', '¡Me parece bien!','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'];
 const course=process.argv.includes('--course');
 const newLessons=process.argv.includes('--new');
 if(course||newLessons){
   items.splice(0,items.length,...await p.evaluate(all=>Dilo.cards.filter(c=>all||c.chapter>8).map(c=>c.es),course));
 }
 let correct=0;
 for(let i=0;i<items.length;i++){
   const res=await p.evaluate(async expected=>{
     const audio=await fetch(Dilo.asset('voices/'+Dilo.voiceMap.a[expected]+'.mp3'));
     const ctx=new OfflineAudioContext(1,16000,16000);
     const buffer=await ctx.decodeAudioData(await audio.arrayBuffer());
     const pcm=Int16Array.from(buffer.getChannelData(0),v=>Math.min(1,Math.max(-1,v))*32767);
     const result=await Dilo.speech.recognize(pcm);
     return {...result,matched:Dilo.compare(result.text,[expected]).exact};
   },items[i]);
   if(res.matched)correct++;else console.log('Mismatch',items[i],res.text);
   assert(res.ok);
 }
 console.log('Local browser recognition',correct,'of',items.length,'remote requests',requests.length,'errors',errors.length);
 assert(correct>=Math.floor(items.length*.85));assert.equal(requests.length,0);assert.equal(errors.length,0);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
