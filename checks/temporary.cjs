/* Run a browser check with a fresh directory, even when two checks start together.
   Never reuse a regular browser profile or add its files to a synced project folder. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
module.exports=async function withTemporaryFolder(check){
 const parent=fs.realpathSync(os.tmpdir());
 const dir=fs.mkdtempSync(path.join(parent,'dilo-check-'));
 try{
   return await check(dir);
 }finally{
   const resolved=fs.realpathSync(dir);
   if(resolved!==dir||path.dirname(resolved)!==parent||!path.basename(dir).startsWith('dilo-check-'))
     throw Error('Temporary directory changed. No files removed.');
   fs.rmSync(dir,{recursive:true,maxRetries:5,retryDelay:200});
 }
};
