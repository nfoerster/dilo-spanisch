/* Check the instructions using only Node and the distributed files, including on Windows. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const files=['README.md','site/README.md','licenses/QUELLEN.md',
 ...fs.readdirSync(path.join(root,'tools')).filter(name=>name.endsWith('.md')).map(name=>'tools/'+name)];
const get=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const slug=title=>title.toLowerCase().trim().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ /g,'-');
let links=0;
for(const name of files){
 const file=path.join(root,name),md=get(file);
 assert(!/https:\/\/[a-z0-9.-]+\.chatgpt\.site|[a-z]:[\\/]users[\\/]|Dilo privat\.md|Dilo(?:%20| )online\.url|Handy\.png/i.test(md),name+' points to a personal installation');
 for(const item of md.matchAll(/\]\(([^)]+)\)|<img\b[^>]*?\bsrc="([^"]+)"/g)){
   const href=item[1]||item[2];
   if(/^https?:\/\//.test(href))continue;
   const [target,anchor]=decodeURIComponent(href).split('#');
   const dest=target?path.resolve(path.dirname(file),target):file;
   assert(dest.startsWith(root+path.sep),name+' links outside the checkout');
   let current=root;
   for(const part of path.relative(root,dest).split(path.sep)){
     assert(fs.readdirSync(current).includes(part),name+' missing or case-mismatched: '+href);
     current=path.join(current,part);
   }
   assert(fs.statSync(dest).size>0,name+' empty: '+href);
   if(anchor)assert(get(dest).split('\n').some(line=>/^#{1,6} /.test(line)&&slug(line.replace(/^#+ /,''))===anchor),name+' missing section: '+anchor);
   links++;
 }
}
const readme=get(path.join(root,'README.md'));
for(const part of ['course','basics','ordering','travel','market','scenes','journeys','variations','extras','engine','missions','voices']){
 require('../app/'+part+'.js');
}
const d=globalThis.Dilo,voices=Object.values(d.voiceMap).reduce((n,m)=>n+Object.keys(m).length,0);
for(const [count,label] of [[d.chapters.length,'Kapitel'],[d.lessons.length,'Lektionen'],[d.cards.length,'Lernkarten'],
 [d.scenarios.length,'Rollenspiele'],[voices,'Hörbeispiele'],[Object.values(d.missions).flatMap(m=>m.cases).length,'Einstiege']]){
 const phrase=count.toLocaleString('de-DE')+' '+label;
 assert(readme.includes(phrase),'README: '+phrase);
}
console.log('PASS',files.length,'public guides,',links,'local links, images and headings, course counts');
