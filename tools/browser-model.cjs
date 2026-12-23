// Make vosk-browser 0.0.8 load a local, immutable Blob in its worker.
// Keep the original WASM bytes. No network fetch, IDB cache or server required.
const fs=require('node:fs');
const out='app/offline/';
fs.mkdirSync(out,{recursive:true});
const src=fs.readFileSync('.build/vosk-browser/package/dist/vosk.js','utf8');
const marker="var WorkerFactory = createBase64WorkerFactory('";
const begin=src.indexOf(marker)+marker.length,end=src.indexOf("'",begin);
if(begin<marker.length||end-begin<5000000)throw new Error('Unexpected Vosk browser build');
let worker=Buffer.from(src.slice(begin,end),'base64').toString('utf8');
function change(initial,after){
 if(!worker.includes(initial))throw new Error('Outdated worker adapter '+initial.slice(0,40));
 worker=worker.replace(initial,()=>after);
}
change('const modelPath = storagePath + "/" + modelUrl.replace(/[\\W]/g, "_");','const modelPath = storagePath + "/es";');
change('this.Vosk.FS.mount(this.Vosk.IDBFS, {}, storagePath);','');
change('return this.Vosk.syncFilesystem(true);','return true;');
change('return this.Vosk.syncFilesystem(false);','return true;');
change('const fullModelUrl = new URL(modelUrl, location.href.replace(/^blob:/, ""));','if(!(modelUrl instanceof Blob)) throw Error("Expected local model"); const fullModelUrl = modelUrl;');
change('this.Vosk.downloadAndExtract(fullModelUrl.toString(), modelPath)','this.Vosk.downloadAndExtract(fullModelUrl, modelPath)');
change('let response=yield fetch(url);','let response=new Response(url);');
const script='/* vosk-browser 0.0.8 · Ciaran O’Reilly et al. · Apache-2.0. Dilo adaptation: local Blob input and volatile model storage. See tools/browser-model.cjs and licenses. */\n'+src.slice(0,begin)+Buffer.from(worker).toString('base64')+src.slice(end);
fs.writeFileSync(out+'vosk.js',script);
const model=require('./speech-model.cjs').source();
const chunks=[];
for(let i=0;i<model.length;i+=49152)chunks.push(model.subarray(i,i+49152).toString('base64'));
fs.writeFileSync(out+'es.js','/* Vosk small Spanish 0.42 · AC Technologies LLC · Apache-2.0 */\nDilo.receiveModel([\n"'+chunks.join('",\n"')+'"\n]);\n');
console.log('Browser voice model',model.length,'bytes, local Vosk worker',script.length);
