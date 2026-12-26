const {chromium}=require('playwright'), {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve(process.env.DILO_SOURCE==='1'?'app/index.html':'Dilo.html')).href;
const channel=process.env.DILO_BROWSER==='chrome'?'chrome':'msedge';
const start=async (args=[])=>chromium.launch({channel,headless:true,args});
const watch=p=>{
 const errors=[];
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
 return errors;
};
module.exports={start,url,watch};
