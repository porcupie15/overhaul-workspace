import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {Miniflare} from 'miniflare';
import {build} from 'esbuild';
fs.mkdirSync('.sites-runtime/baseline',{recursive:true});
for(const name of ['server.mjs','domain.mjs'])fs.writeFileSync('.sites-runtime/baseline/'+name,execFileSync('git',['show','0a35072e8feb2e4fab5d196a43938457e4446bba:lib/'+name]));
const workerPath='.sites-runtime/workload-worker.mjs';
await build({entryPoints:['tools/workload-worker.mjs'],outfile:workerPath,bundle:true,format:'esm',platform:'browser',target:'es2022',external:['node:*','cloudflare:*']});
const mf=new Miniflare({modules:true,modulesRoot:process.cwd(),scriptPath:workerPath,modulesRules:[{type:'ESModule',include:['**/*.mjs'],fallthrough:true}],compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{BOOTSTRAP_TOKEN:'local-synthetic-setup'}});
const db=await mf.getD1Database('DB'),origin='https://local-workload.test';
try{
 for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
  const sql=fs.readFileSync('drizzle/'+file,'utf8');
  const chunks=Number(file.slice(0,4))>=13?sql.split('--> statement-breakpoint'):sql.replace(/--[^\n]*/g,'').split(';');
  for(const q of chunks.map(s=>s.trim()).filter(Boolean))await db.prepare(q).run();
 }
 async function call(path,method='GET',value,who,old=false){const start=performance.now();const req=new Request(origin+(old?'/baseline':'')+'/api/'+path,{method,headers:{origin,...(who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{}),...(value instanceof FormData?{}:{'Content-Type':'application/json'})},...(value===undefined?{}:{body:value instanceof FormData?value:JSON.stringify(value)})});const r=await mf.dispatchFetch(req.url,{method,headers:Object.fromEntries(req.headers),...(method==='GET'?{}:{body:new Uint8Array(await req.arrayBuffer())})});const data=await r.json();assert(r.ok,`${method} ${path}: ${r.status} ${JSON.stringify(data)}`);return {data,cookie:r.headers.get('set-cookie')?.split(';')[0],ms:performance.now()-start};}
 const pass={team_lead:'synthetic-lead-pass',engineer:'synthetic-engineer-pass',customer:'synthetic-customer-pass'};
 await call('setup','POST',{setup_token:'local-synthetic-setup',passwords:pass});
 async function login(role,name){const r=await call('login','POST',{role,name,password:pass[role]});return {...r.data,cookie:r.cookie};}
 const lead=await login('team_lead','admin'),part={machine:'SYNTHETIC-A',category:'Test',material:'0001',designation:'SYNTHETIC ONLY',quantity:1,ordered:1,recommended:1,order_no:'TEST',order_pos:'1',status:'Not started'};
 let projectId;
 for(let n=0;n<2;n++){const r=await call('projects','POST',{name:'SYNTHETIC '+n,start:'2026-11-01',end:'2026-11-30',parts:Array.from({length:1000},(_,i)=>({...part,material:String(i),machine:i%2?'SYNTHETIC-A':'SYNTHETIC-B'}))},lead);projectId||=r.data.id;}
 const full=(await call('projects/'+projectId,'GET',undefined,lead,true)).data;
 async function phase(old,ui=false){await mf.dispatchFetch(origin+'/__cache/clear');await mf.dispatchFetch(origin+'/__metrics/reset');const timings=[];for(let viewer=0;viewer<15;viewer++){
   timings.push((await call('projects/'+projectId+(ui?'?view=dashboard':''),'GET',undefined,lead,old)).ms);if(!old&&!ui)timings.push((await call(`projects/${projectId}/dashboard-summary`,'GET',undefined,lead)).ms);
   if(ui){await call('projects','GET',undefined,lead);await call('notifications','GET',undefined,lead);}
   for(let tick=0;tick<(old?12:2);tick++){if(!ui)timings.push((await call('projects','GET',undefined,lead,old)).ms);await call(`projects/${projectId}/revision`,'GET',undefined,lead,old);if(!ui)await call('notifications','GET',undefined,lead,old);}
  }return {...await (await mf.dispatchFetch(origin+'/__metrics')).json(),p95ResponseMs:timings.sort((a,b)=>a-b)[Math.ceil(timings.length*.95)-1]};}
 const before=await phase(true),afterLegacyRequests=await phase(false),after=await phase(false,true),engineers=[];
 for(let i=0;i<10;i++){await call('engineers','POST',{name:'Synthetic '+i,all_projects:false,projects:[projectId],all_machines:true},lead);engineers.push(await login('engineer','Synthetic '+i));}
 const results=await Promise.all(engineers.map(async(who,i)=>{
   await call(`projects/${projectId}/parts/${full.parts[i].id}`,'PUT',{version:1,status:'Done',replaced:1},who);
   const form=new FormData();form.set('checklist_item_id',full.parts[i].id);form.set('file',new Blob(['%PDF-1.7\nSynthetic only\n%%EOF'],{type:'application/pdf'}),'synthetic.pdf');
   return call(`projects/${projectId}/attachments`,'POST',form,who);
 }));
 assert.equal((await call(`projects/${projectId}/dashboard-summary`,'GET',undefined,lead)).data.completedItems,10);
 assert.equal((await call(`projects/${projectId}/attachments`,'GET',undefined,lead)).data.attachments.length,10);
 const taskIds=await Promise.all(engineers.map(async(who,i)=>(await call(`projects/${projectId}/work/tasks`,'POST',{machine:'SYNTHETIC-A',title:'Task '+i,start_date:'2026-11-01',planned_days:4},who)).data.id));
 assert.equal(taskIds.length,10);
 await Promise.all(taskIds.map((tid,i)=>call(`projects/${projectId}/work/tasks/${tid}/progress`,'POST',{version:1,progress:25,date:'2026-11-01'},engineers[i])));
 const work=(await call(`projects/${projectId}/work?date=2026-11-01`,'GET',undefined,lead)).data;
 assert.equal(work.score.earnedPoints,10);assert.equal(work.score.totalPoints,40);
 const report={environment:'Local Cloudflare workerd + D1/R2 emulators. D1 engine counters, not billed production usage.',scenario:'15 viewers with identical Administration permissions, 2 projects × 1,000 parts, one minute of scheduled polling (old 5s; new 30s), unchanged project. Includes initial project loads. New UI requests the dashboard view and refreshes the project list/notifications initially rather than every poll. Each phase starts with a cold cache, requests then dispatch without real-time gaps and caches remain warm.',before,after,afterLegacyRequests,rowReadReductionPercent:(1-after.rowsRead/before.rowsRead)*100,engineers:10,concurrentChecklistSaves:10,concurrentUploads:results.length,uploadSuccessPercent:results.length/10*100,productionKpis:'Not measured: optimized release has not been deployed to production.'};
 assert(report.rowReadReductionPercent>90);fs.writeFileSync('.sites-runtime/local-cloudflare-workload.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await mf.dispose();}
