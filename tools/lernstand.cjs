/* Show the current review dates for a subsequent lesson in this project. Read only. */
const fs=require('node:fs'),path=require('node:path');
for(const part of ['course','basics','ordering','travel','market','scenes','journeys','variations','extras','engine','missions','skills']){
 require('../app/'+part+'.js');
}
const dir=path.resolve(__dirname,'..','Lernstand');
const sources=process.argv[2]?[path.resolve(process.argv[2])]:['Dilo-Fortschritt.json','Dilo-Sicherung.json'].map(name=>path.join(dir,name));
let success=false;
for(const file of sources){
 if(!fs.existsSync(file))continue;
 try{
   if(fs.statSync(file).size>3000000)throw new Error('Datei ist zu groß');
   const state=Dilo.restore(fs.readFileSync(file,'utf8'));
   console.log('Datei '+path.basename(file)+' · gespeichert am '+new Date(state.updated).toLocaleString('de-DE')+'\n');
   console.log(Dilo.summary(state));success=true;break;
 }catch(error){console.error(path.basename(file)+' konnte nicht gelesen werden.')}
}
if(!success){console.log('Noch kein lesbarer Lernstand im Projekt. Der Browser speichert separat.');process.exitCode=2}
