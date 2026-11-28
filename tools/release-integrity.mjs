import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Hash every shipped module and asset, including dirty/untracked source builds.
// A Git commit or the Worker entrypoint alone cannot identify that release.
export function releaseIntegrity(directory){
 const files={};
 for(const area of ['server','client']){
  const root=path.join(directory,area);
  for(const name of fs.readdirSync(root,{recursive:true}).sort()){
   const absolute=path.join(root,name);
   if(fs.statSync(absolute).isFile())files[`${area}/${name.replaceAll('\\','/')}`]=createHash('sha256').update(fs.readFileSync(absolute)).digest('hex');
  }
 }
 return {algorithm:'sha256',fileCount:Object.keys(files).length,treeSha256:createHash('sha256').update(JSON.stringify(files)).digest('hex'),files};
}
