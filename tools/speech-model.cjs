/* Keep the small Vosk model once, in its original compressed binary representation. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const folder=path.join(__dirname,'..','app','offline');
function source(){
 const model=fs.readFileSync(path.join(folder,'model-es.tar.gz'));
 if(crypto.createHash('sha256').update(model).digest('hex')!=='6bc94d243df9dd5519e943a3435ff4c792ae06f645f15c76e7d8d237043802cc')throw Error('Das lokale Vosk-Modell ist unvollständig oder verändert.');
 return model;
}
function prepare(){
 const model=source(),chunks=[];
 for(let i=0;i<model.length;i+=49152)chunks.push(model.subarray(i,i+49152).toString('base64'));
 const js='/* Vosk small Spanish 0.42 · AC Technologies LLC · Apache-2.0 */\nDilo.receiveModel([\n"'+chunks.join('",\n"')+'"\n]);\n';
 const file=path.join(folder,'es.js');
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==js)fs.writeFileSync(file,js);
 return chunks;
}
module.exports={source,prepare};
if(require.main===module)prepare();
