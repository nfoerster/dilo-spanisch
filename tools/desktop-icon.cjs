/* Windows supports compressed PNG frames inside an ICO. Reuse Dilo's original mark. */
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const sizes=[16,24,32,48,64,128,256];
 const source=fs.readFileSync(path.resolve(__dirname,'../app/assets/mark.svg'));
 const table=Buffer.alloc(6+16*sizes.length);
 table.writeUInt16LE(1,2);table.writeUInt16LE(sizes.length,4);
 const parts=[table];let start=table.length;
 for(const [i,n] of sizes.entries()){
   const png=await sharp(source,{density:640}).resize(n,n).png().toBuffer();
   const pos=6+i*16;
   table[pos]=table[pos+1]=n%256;
   table.writeUInt16LE(1,pos+4);table.writeUInt16LE(32,pos+6);
   table.writeUInt32LE(png.length,pos+8);table.writeUInt32LE(start,pos+12);
   parts.push(png);start+=png.length;
 }
 fs.writeFileSync(path.resolve(__dirname,'../tutor/dilo.ico'),Buffer.concat(parts));
 console.log('Windows icon',sizes);
})().catch(err=>{console.error(err);process.exitCode=1});
