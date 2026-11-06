import {existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
mkdirSync(path.join(root,'.sites-runtime'),{recursive:true});
const file=path.join(root,'.dev.vars');
if(existsSync(file))console.log('Existing .dev.vars kept unchanged.');
else{writeFileSync(file,'# Local development only. Do not commit.\nBOOTSTRAP_TOKEN='+randomBytes(32).toString('hex')+'\n',{mode:0o600,flag:'wx'});console.log('Created ignored .dev.vars with a random local setup key. Read it locally when completing first-run setup.');}
