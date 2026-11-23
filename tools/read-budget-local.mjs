import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {Miniflare} from 'miniflare';
import {build} from 'esbuild';
fs.mkdirSync('.sites-runtime/baseline',{recursive:true});
for(const name of ['server.mjs','domain.mjs'])fs.writeFileSync('.sites-runtime/baseline/'+name,execFileSync('git',['show','0a35072e8feb2e4fab5d196a43938457e4446bba:lib/'+name]));
const workerPath='.sites-runtime/read-budget-worker.mjs';
await build({entryPoints:['tools/workload-worker.mjs'],outfile:workerPath,bundle:true,format:'esm',platform:'browser',target:'es2022',external:['node:*','cloudflare:*']});
const mf=new Miniflare({modules:true,modulesRoot:process.cwd(),scriptPath:workerPath,modulesRules:[{type:'ESModule',include:['**/*.mjs'],fallthrough:true}],compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{BOOTSTRAP_TOKEN:'synthetic-budget-only'}});
const db=await mf.getD1Database('DB'),origin='https://budget.test',routes={},latencies=[];
const minutes=Number(process.env.READ_BUDGET_MINUTES||480);assert(Number.isInteger(minutes)&&minutes>=1&&minutes<=480);
let recording=false,requests=0;
try{
 for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
  const sql=fs.readFileSync('drizzle/'+file,'utf8'),chunks=Number(file.slice(0,4))>=13?sql.split('--> statement-breakpoint'):sql.replace(/--[^\n]*/g,'').split(';');
  for(const q of chunks.map(s=>s.trim()).filter(Boolean))await db.prepare(q).run();
 }
 async function call(path,who,method='GET',body){
  const start=performance.now(),r=await mf.dispatchFetch(origin+'/api/'+path,{method,headers:{origin,'content-type':'application/json',...(who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data=await r.json();assert(r.ok,`${method} ${path}: ${r.status} ${JSON.stringify(data)}`);
  if(recording){requests++;const url=new URL(origin+'/'+path),seg=url.pathname.split('/').filter(Boolean),route=seg[0]==='projects'&&seg[1]?(seg[2]||url.searchParams.get('view')||'full'):seg[0],key=method+' '+route;
   const m=routes[key]||={requests:0,rowsRead:0,rowsWritten:0,queries:0,maxRead:0};const read=Number(r.headers.get('X-D1-Rows-Read'));m.requests++;m.rowsRead+=read;m.maxRead=Math.max(m.maxRead,read);m.rowsWritten+=Number(r.headers.get('X-D1-Rows-Written'));m.queries+=Number(r.headers.get('X-D1-Queries'));latencies.push(performance.now()-start);
  }
  return {data,cookie:r.headers.get('set-cookie')?.split(';')[0],rowsRead:Number(r.headers.get('X-D1-Rows-Read'))};
 }
 const passwords={team_lead:'budget-lead',engineer:'budget-engineer',customer:'budget-customer'};
 await call('setup',null,'POST',{setup_token:'synthetic-budget-only',passwords});
 async function login(role,name){const r=await call('login',null,'POST',{role,name,password:passwords[role]});return {...r.data,cookie:r.cookie};}
 const lead=await login('team_lead','admin'),base={machine:'SYNTHETIC-A',category:'Test',material:'000000001',designation:'Synthetic ordinary seal',quantity:1,ordered:1,recommended:1,order_no:'TEST',order_pos:'1',status:'Not started'};
 let id;
 for(let j=0;j<5;j++){const r=await call('projects',lead,'POST',{name:'SYNTHETIC BUDGET '+j,start:'2026-11-01',end:'2026-11-30',parts:Array.from({length:4000},(_,i)=>({...base,material:String(j*4000+i).padStart(9,'0'),machine:'SYNTHETIC-'+(i%4),category:'Category '+(i%3)}))});id||=r.data.id;}
 for(let i=4000;i<25000;i+=500)await call(`projects/${id}/catalog`,lead,'POST',{parts:Array.from({length:Math.min(500,25000-i)},(_,n)=>({...base,material:'990'+String(i+n).padStart(6,'0'),designation:'Synthetic bearing seal '+(i+n),machine:'SYNTHETIC-'+((i+n)%4),order_no:'',source_file:'SYNTHETIC.xlsx',source_row:i+n}))});
 const full=(await call(`projects/${id}`,lead)).data;
 await call(`projects/${id}/settings`,lead,'PUT',{version:full.project.revision,customer_visible:true});
 const viewers=[lead],engineers=[];
 for(let i=0;i<10;i++){await call('engineers',lead,'POST',{name:'Budget '+i,all_projects:false,projects:[id],all_machines:true});const e=await login('engineer','Budget '+i);engineers.push(e);viewers.push(e);}
 for(let i=0;i<4;i++)viewers.push(await login('customer','Budget customer '+i));
 for(let i=0;i<50;i++)await call(`projects/${id}/issues`,lead,'POST',{part_id:full.parts[i].id,type:'Missing / short shipment',severity:i%2?'High':'Medium',severity_reason:'Synthetic investigation',details:'Synthetic only'});
 for(let i=0;i<10;i++){const t=await call(`projects/${id}/work/tasks`,engineers[i],'POST',{machine:'SYNTHETIC-'+(i%4),title:'Synthetic task '+i,start_date:'2026-11-01',planned_days:4});await call(`projects/${id}/work/tasks/${t.data.id}/progress`,engineers[i],'POST',{version:1,progress:25,date:'2026-11-01'});}
 console.log('Seeded 20,000 checklist parts and 41,000 catalogue records; 15 authenticated viewers.');
 const selected=full.parts.slice(0,480),versions=new Map(selected.map(p=>[p.id,p.version]));
 const coldSearchProbes=[];
 for(const [kind,q] of [['catalog','990024999'],['catalog','bearing seal'],['catalog','zz'],['catalog','9'],['parts','000003999'],['parts','ordinary seal']]){await mf.dispatchFetch(origin+'/__cache/clear');const r=await call(`projects/${id}/${kind}?search=${encodeURIComponent(q)}`,lead);coldSearchProbes.push({page:kind,query:q,rowsRead:r.rowsRead,results:r.data.parts.length});}
 await mf.dispatchFetch(origin+'/__metrics/reset');recording=true;
 // Each minute forces a cache miss: models TTL/cold isolates without pretending
 // that an accelerated trace is an eight-hour real-time soak test.
 for(let minute=0;minute<minutes;minute++){
  await mf.dispatchFetch(origin+'/__cache/clear');
  const part=selected[minute];await call(`projects/${id}/parts/${part.id}`,engineers[minute%10],'PUT',{version:versions.get(part.id),status:'Done',replaced:1});
  await Promise.all(viewers.map(async(who,i)=>{await call(`projects/${id}?view=dashboard`,who);
   for(let tick=0;tick<2;tick++){await call(`projects/${id}/revision`,who);await call('presence',who,'POST',{project_id:id,machine:'All'});}
   if(minute%10===0)await call(`projects/${id}?view=checklist&limit=50&after=${(minute*50+i*50)%3900}`,who);
   if(minute%5===0&&i<11){const term=minute%20===0?'99':minute%20===5?'bearing seal':minute%20===10?'990024999':'no-such-synthetic-part';await call(`projects/${id}/catalog?search=${encodeURIComponent(term)}`,who);}
  }));
  if(minute%2===0){await Promise.all(viewers.map(who=>call('projects',who)));await call('notifications',lead);}
  if(minute%60===59)console.log('Completed simulated hour '+((minute+1)/60));
 }
 recording=false;
 for(const r of Object.values(routes)){r.averageRead=Number((r.rowsRead/r.requests).toFixed(2));}
 const totals=Object.values(routes).reduce((a,r)=>({rowsRead:a.rowsRead+r.rowsRead,rowsWritten:a.rowsWritten+r.rowsWritten,queries:a.queries+r.queries}),{rowsRead:0,rowsWritten:0,queries:0});
 const report={environment:'Local workerd/D1 emulator. D1 engine counters. Not billed production usage.',simulatedMinutes:minutes,scenario:'Accelerated concurrent request trace, 15 viewers, 5 projects × 4,000 ordered parts, 41,000 catalogue records total (25,000 in active project), 50 issues, 10 tasks and progress records, one save/minute, presence + revisions every 30s, dashboards after saves, checklist pages every 10min, catalogue searches every 5min, all viewers refresh portfolio every 2min. Cache cleared each simulated minute. Fixture/migration/import cost excluded.',caveats:['Requests dispatched without real-time gaps; not an 8-hour soak or internet-latency test.','Single local isolate with forced per-minute cache eviction; global/cold-isolate behavior may cost more.','No exports or photo uploads in this trace; imports/index backfill consume additional write quota.','Short 1–2 character searches retain literal semantics and can scan the selected project; repeated searches are cached.'],requests,...totals,p95ResponseMs:latencies.sort((a,b)=>a-b)[Math.ceil(latencies.length*.95)-1],readBudgetPercent:totals.rowsRead/5000000*100,writeBudgetPercent:totals.rowsWritten/100000*100,routes,coldSearchProbes,topQueries:await (await mf.dispatchFetch(origin+'/__queries')).json()};
 fs.writeFileSync('.sites-runtime/read-budget-'+(minutes===480?'results':'smoke')+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 assert(totals.rowsRead<3000000,'Trace exceeds target read budget');assert(totals.rowsWritten<100000,'Trace exceeds free write budget');
}finally{await mf.dispose();}
