/* Build only whitelisted course files for the private Site.
 * Credentials, local models, learner data and PC programs never enter its source tree.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'), app=path.join(root,'app'), web=path.join(root,'mobile');
const target=process.argv.includes('--hosting')?'dilo-mobil':'site';
const assets=path.join(root,target,'public'), dest=path.join(assets,'lernen');
const read=(dir,file)=>fs.readFileSync(path.join(dir,file));
const write=(name,body)=>{const file=path.join(dest,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body)};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const core=[], packs=[];
function shell(name,body){write(name,body);core.push(name)}
function media(path,bytes){
 const tag=hash(bytes);
 packs.push({path,bytes:bytes.length,tag});
 write(path,bytes);
}
async function run(){
 const scripts=['course','basics','ordering','travel','market','scenes','journeys','variations','extras','voices','icons','engine','missions','skills','view',
    'speech','capture','microphone','device','word-index','slow-index','sounds','pronunciation','pages','preview','practice','catalog','pack','merge','sync','talk','coach','live','main'];
 const styles=['styles','pages','practice','pronunciation','mobile'];
 for(const basename of scripts){
   if(basename==='catalog')continue;
   const name=basename+'.js',source=read(['pack','merge','sync','talk','coach','live'].includes(basename)?web:app,name).toString('utf8');
   shell(name,source);
 }
 for(const name of styles)shell(name+'.css',read(name==='mobile'?web:app,name+'.css'));
 for(const key of ['listen','again','uncertain','ok','later']){
   const file='prompts/'+key+'.mp3';
   shell(file,read(web,file));
 }
 for(const file of fs.readdirSync(path.join(app,'assets')).sort()){
   if(/\.(webp|svg|woff2)$/.test(file))shell('assets/'+file,read(app,'assets/'+file));
 }
 fs.copyFileSync(path.join(app,'assets/mark.svg'),path.join(assets,'favicon.svg'));
 for(const size of [192,512]){
   const inner=Math.round(size*.76);
   const img=await sharp(read(app,'assets/mark.svg'),{density:800}).resize(inner,inner).png().toBuffer();
   const icon=await sharp({create:{width:size,height:size,channels:4,background:'#f8f9f6'}})
     .composite([{input:img}]).png().toBuffer();
   shell('assets/icon-'+size+'.png',icon);
 }
 const manifest={name:'Dilo · Spanisch lernen',short_name:'Dilo',id:'/lernen/',start_url:'/lernen/',scope:'/lernen/',display:'standalone',
  lang:'de',description:'Reisespanisch zum Hören, Sprechen und Wiederholen mit eigenem KI-Livechat.',
  background_color:'#f8f9f6',theme_color:'#f8f9f6',icons:[192,512].map(size=>({src:'assets/icon-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any maskable'}))};
 shell('app.webmanifest',JSON.stringify(manifest,null,2));
 const rows={}, fileList=fs.readdirSync(path.join(app,'voices')).filter(x=>/^[a-z0-9]+\.mp3$/.test(x)).sort();
 let chunk=[],length=0,n=0;
 function flush(){
   if(!chunk.length)return;
   media('packs/ton-'+n+'.bin',Buffer.concat(chunk));
   chunk=[];length=0;n++;
 }
 // Keep previously shipped chunks byte-for-byte identical when adding lessons.
 // New chunks can be frozen in audio-packs.json before the next expansion.
 const outstanding=new Set(fileList);
 function append(name){
   if(!outstanding.delete(name))throw Error('Missing or duplicate clip: '+name);
   const b=read(app,'voices/'+name);
   if(length+b.length>950000)flush();
   rows[name.slice(0,-4)]=[n,length,b.length];chunk.push(b);length+=b.length;
 }
 for(const group of require('./audio-packs.json')){
   for(const stem of group)append(stem+'.mp3');
   flush();
 }
 for(const name of outstanding)append(name);
 flush();
 if(fileList.length<1297)throw Error('Hörbeispiele fehlen');
 const raw=require('./speech-model.cjs').source();
 const step=3950000;
 for(let at=0;at<raw.length;at+=step)media('packs/es-'+(at/step)+'.bin',raw.subarray(at,at+step));
 shell('offline/palabras.bin',read(app,'offline/palabras.bin'));
 shell('offline/despacio.bin',read(app,'offline/despacio.bin'));
 shell('offline/phrases.js',read(app,'offline/phrases.js'));
 media('offline/vosk.js',read(app,'offline/vosk.js'));
 const mediaTag=hash(JSON.stringify(packs)).slice(0,14);
 shell('catalog.js','Dilo.catalog='+JSON.stringify({mediaTag,files:packs,index:rows})+';\n');
 let credits=['QUELLEN.md','DM-Sans-OFL.txt','Lucide.txt','Vosk-Apache-2.0.txt','Vosk-browser-NOTICE.txt']
   .map(file=>read(path.join(root,'licenses'),file).toString('utf8')).join('\n\n');
 credits=credits.replace('Alle zum Üben benötigten Ressourcen sind in Dilo.html eingebettet.','In der Handyversion kannst du den Kurs für die Offline-Nutzung herunterladen.');
 credits=credits.replace(/<\/script/gi,'<\\/script');
 const html=read(app,'index.html').toString('utf8')
  .replace('viewport-fit=cover','viewport-fit=cover, interactive-widget=resizes-content')
  .replace('<link rel="icon"', '<link rel="manifest" crossorigin="use-credentials" href="app.webmanifest">\n  <link rel="apple-touch-icon" href="assets/icon-192.png">\n  <link rel="icon"')
  .replace(/  <script defer [\s\S]*?<\/head>/,'  <link rel="stylesheet" href="mobile.css">\n  '+scripts.map(x=>'<script defer src="'+x+'.js"></script>').join('\n  ')+'\n</head>')
  .replace('</body>','<script type="text/plain" id="dilo-credits">'+credits+'</script>\n</body>');
 // Hash the unmarked document to avoid a circular build ID. Hosting may append
 // its own script to HTML. All remaining files can use fetch integrity directly.
 const integrity=Object.fromEntries(core.map(name=>['/lernen/'+name,
   'sha256-'+crypto.createHash('sha256').update(read(dest,name)).digest('base64')]));
 const version=hash(JSON.stringify(integrity)+hash(html)+hash(read(web,'sw.js'))).slice(0,18);
 shell('index.html',html.replace('<head>', '<head>\n  <meta name="dilo-version" content="'+version+'">'));
 const config={version,mediaTag,core:[...Object.keys(integrity),'/lernen/'],integrity,media:packs.map(p=>'/lernen/'+p.path)};
 fs.writeFileSync(path.join(assets,'sw.js'),'const config='+JSON.stringify(config)+';\n'+read(web,'sw.js'));
 console.log(version, '·',core.length,'App-Dateien ·',fileList.length,'Hörbeispiele ·',packs.length,'Pakete ·',Math.ceil(packs.reduce((t,p)=>t+p.bytes,0)/1e6),'MB Medien');
}
run().catch(e=>{console.error(e);process.exitCode=1});
