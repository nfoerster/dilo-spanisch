/* Create the single-file, offline edition from Dilo's source and generated assets.
   Only explicitly listed course resources are included. Never reads a learner profile. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const text=file=>fs.readFileSync(file,'utf8').replace(/\r\n?/g,'\n');
const types={bin:'application/octet-stream',webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml',mp3:'audio/mpeg'};
function data(file){
 const type=types[file.split('.').at(-1)];
 if(!type)throw new Error('Unexpected type '+file);
 return 'data:'+type+';base64,'+fs.readFileSync('app/'+file).toString('base64');
}
let html=text('app/index.html');
const media={'offline/palabras.bin':data('offline/palabras.bin'),'offline/despacio.bin':data('offline/despacio.bin')};
for(const item of ['mark.svg','cards.webp','talk.webp','listen.webp','cafe.webp',...Array.from({length:25},(_,i)=>'viaje-'+(i+1)+'.webp')]){
 media['assets/'+item]=data('assets/'+item);
}
require('../app/course.js');require('../app/voices.js');
for(const set of Object.values(Dilo.voiceMap))for(const name of Object.values(set)){
 const file='voices/'+name+'.mp3';media[file]=data(file);
}
let js=[text('app/offline/vosk.js')];
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name)=>{
 const css=text('app/'+name).replace(/url\((assets\/[^)]+)\)/g,(__,file)=>'url('+data(file)+')');
 return '<style>'+css+'</style>';
}).replaceAll('assets/mark.svg',media['assets/mark.svg']);
html=html.replace(/ *<script defer src="([^"]+)"><\/script>\n/g,(_,file)=>{
 js.push(text('app/'+file));
 if(file==='course.js')js.push(text('app/offline/phrases.js'));
 return '';
});
const script=js.join('\n;\n');
if(/<\/script/i.test(script))throw new Error('Unexpected markup');
const hash=crypto.createHash('sha256').update(script).digest('base64');
html=html.replace(/content="default-src [^"]+"/,'content="default-src \'none\'; img-src data: blob:; font-src data:; media-src data: blob:; script-src \'sha256-'+hash+'\' \'unsafe-eval\' blob:; worker-src blob:; style-src \'unsafe-inline\'; connect-src blob: data:; base-uri \'none\'; form-action \'none\'"');
const blocks=require('./speech-model.cjs').prepare();
const credits=['QUELLEN.md','DM-Sans-OFL.txt','Lucide.txt','Vosk-Apache-2.0.txt','Vosk-browser-NOTICE.txt'].map(file=>text('licenses/'+file)).join('\n\n');
const result=html.replace('</body>',()=>[
 '<script type="application/json" id="dilo-media">'+JSON.stringify(media)+'</script>',
 '<script type="application/octet-stream" id="dilo-model">'+blocks.join('\n')+'</script>',
 '<script type="text/plain" id="dilo-credits">'+credits.replace(/<\/script/gi,'<\\/script')+'</script>',
 '<script>'+script+'</script>','</body>'
].join('\n'));
fs.mkdirSync('.build',{recursive:true});
fs.writeFileSync('.build/Dilo.html',result);
fs.renameSync('.build/Dilo.html','Dilo.html');
console.log('Portable HTML',fs.statSync('Dilo.html').size,'bytes,',Object.keys(media).length,'local media assets.');
