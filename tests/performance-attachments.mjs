import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {handleApi} from '../lib/server.mjs';
import {summary} from '../lib/domain.mjs';
import {cached} from '../lib/dashboard.mjs';
const native=new DatabaseSync(':memory:');native.exec('PRAGMA foreign_keys=ON');
for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())native.exec(fs.readFileSync('drizzle/'+file,'utf8'));
let reads=0,failPut=false,failDelete=false;
class Statement{
 constructor(sql,args=[]){this.sql=sql;this.args=args;}bind(...args){return new Statement(this.sql,args);}
 async all(){reads++;return {results:native.prepare(this.sql).all(...this.args)};}
 async first(){reads++;return native.prepare(this.sql).get(...this.args)||null;}
 _run(){return {meta:{changes:Number(native.prepare(this.sql).run(...this.args).changes)}};}async run(){return this._run();}
}
const db={prepare:sql=>new Statement(sql),batch:async stmts=>{native.exec('BEGIN IMMEDIATE');try{const result=stmts.map(s=>s._run());native.exec('COMMIT');return result;}catch(e){native.exec('ROLLBACK');throw e;}}};
const objects=new Map(),env={DB:db,BOOTSTRAP_TOKEN:'synthetic-setup',BUCKET:{async put(k,b){if(failPut)throw Error('storage failure');objects.set(k,b);},async get(k){return objects.has(k)?{body:objects.get(k)}:null;},async delete(k){if(failDelete)throw Error('delete failure');objects.delete(k);}}};
const origin='https://synthetic.test';let requests=0;
async function response(path,method='GET',value,who){requests++;return handleApi(new Request(origin+'/api/'+path,{method,headers:{origin,...(who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{}),...(value instanceof FormData?{}:{'Content-Type':'application/json'})},...(value===undefined?{}:{body:value instanceof FormData?value:JSON.stringify(value)})}),env,path.split('/')[0].includes('?')?[]:path.split('?')[0].split('/'));}
async function call(...args){const r=await response(...args);return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
const pass={team_lead:'synthetic-lead',engineer:'synthetic-engineer',customer:'synthetic-customer'};
assert.equal((await call('setup','POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords:pass})).status,200);
async function login(role,name){const r=await call('login','POST',{name,role,password:pass[role]});assert.equal(r.status,200,JSON.stringify(r));return {...r.data,cookie:r.cookie};}
const lead=await login('team_lead','admin'),customer=await login('customer','Synthetic customer');
const part={machine:'K123456',category:'Test',material:'0001',designation:'SYNTHETIC',quantity:1,recommended:1,ordered:1,replaced:null,order_no:'TEST',order_pos:'001',status:'Not started'};
const create=async name=>{const r=await call('projects','POST',{name,start:'2026-11-01',end:'2026-11-30',parts:Array.from({length:100},(_,i)=>({...part,machine:i<50?'K123456':'KB65432',material:String(i)}))},lead);assert.equal(r.status,201);return r.data.id;};
const id=await create('SYNTHETIC WORKLOAD'),other=await create('OTHER PROJECT');
let full=(await call('projects/'+id,'GET',undefined,lead)).data;
assert.equal((await call(`projects/${id}/settings`,'PUT',{version:full.project.revision,customer_visible:true},lead)).status,200);
const engineers=[];
for(let i=0;i<10;i++){assert.equal((await call('engineers','POST',{name:'Synthetic '+i,all_projects:false,projects:[id],all_machines:false,machines:['K123456']},lead)).status,201);engineers.push(await login('engineer','Synthetic '+i));}
assert.equal((await call(`projects/${other}/dashboard-summary`,'GET',undefined,engineers[0])).status,404);
const warm=(await call(`projects/${id}/dashboard-summary`,'GET',undefined,lead)).data;
full=(await call('projects/'+id,'GET',undefined,lead)).data;
const expected=summary(full.parts,full.issues);
assert.equal(warm.summary.total,expected.total);assert.deepEqual(warm.summary.receipts,expected.receipts);
const before=reads;await Promise.all(Array.from({length:20},()=>call(`projects/${id}/dashboard-summary`,'GET',undefined,lead)));
assert.equal(reads-before,40,'warm summary only reads live session and project; no part aggregation');
const limited=(await call(`projects/${id}/dashboard-summary`,'GET',undefined,engineers[0])).data;assert.equal(limited.totalItems,50);
let page=await call(`projects/${id}/parts?limit=11`,'GET',undefined,engineers[0]);const partIds=new Set();
for(;;){assert.equal(page.status,200);for(const p of page.data.parts){assert.equal(p.machine,'K123456');assert(!partIds.has(p.id));partIds.add(p.id);}if(!page.data.nextAfter)break;page=await call(`projects/${id}/parts?limit=11&after=${page.data.nextAfter}`,'GET',undefined,engineers[0]);}assert.equal(partIds.size,50);
assert.equal((await call(`projects/${id}/dashboard-summary`)).status,401);
// Ten independent engineers save different records and upload actual multipart files.
const pdf=new TextEncoder().encode('%PDF-1.7\nSynthetic test document\n%%EOF');
const form=(partId,bytes=pdf,type='application/pdf')=>{const f=new FormData();f.set('file',new Blob([bytes],{type}),'../synthetic.pdf');if(partId)f.set('checklist_item_id',partId);return f;};
const timings=[],attachments=[];
await Promise.all(Array.from({length:10},async(_,i)=>{
 const start=performance.now(),record=full.parts[i];
 assert.equal((await call(`projects/${id}/parts/${record.id}`,'PUT',{version:record.version,status:'Done',replaced:1},engineers[i])).status,200);
 const r=await call(`projects/${id}/attachments`,'POST',form(record.id),engineers[i]);assert.equal(r.status,201,JSON.stringify(r));attachments.push(r.data.id);timings.push(performance.now()-start);
}));
const changed=(await call(`projects/${id}/dashboard-summary`,'GET',undefined,lead)).data;assert.equal(changed.completedItems,10);assert(changed.revision>warm.revision);
assert.equal(native.prepare('SELECT COUNT(*) n FROM attachments').get().n,10);assert.equal(objects.size,10);
assert.equal((await call(`projects/${id}/attachments`,'POST',form(full.parts[60].id),engineers[0])).status,404);
const otherPart=native.prepare('SELECT id FROM parts WHERE project_id=? LIMIT 1').get(other).id;
assert.equal((await call(`projects/${id}/attachments`,'POST',form(otherPart),engineers[0])).status,404);
assert.equal((await call(`projects/${id}/attachments`,'POST',form(),engineers[0])).status,403);
assert.equal((await call(`projects/${id}/attachments`,'POST',form(),customer)).status,403);
assert.equal((await call(`projects/${id}/attachments`,'POST',form(null,new TextEncoder().encode('<svg/>'),'image/png'),lead)).status,400);
assert.equal((await call(`projects/${id}/attachments`,'POST',form(null,pdf,'image/png'),lead)).status,400);
assert.equal((await call(`projects/${id}/attachments`,'POST',form(null,new Uint8Array(10485761)),lead)).status,413);
let r=await call(`projects/${id}/attachments?limit=3`,'GET',undefined,lead);assert.equal(r.data.attachments.length,3);const seen=new Set(r.data.attachments.map(a=>a.id));
while(r.data.nextCursor){r=await call(`projects/${id}/attachments?limit=3&cursor=${encodeURIComponent(r.data.nextCursor)}`,'GET',undefined,lead);for(const a of r.data.attachments){assert(!seen.has(a.id));seen.add(a.id);}}assert.equal(seen.size,10);
assert.equal((await call(`projects/${id}/attachments?limit=0`,'GET',undefined,lead)).status,400);
assert.equal((await call(`projects/${id}/attachments?cursor=invalid`,'GET',undefined,lead)).status,400);
assert.equal((await response(`attachments/${attachments[0]}/download`,'GET',undefined,customer)).status,404);
assert.equal((await call(`projects/${id}/attachments/${attachments[0]}`,'PUT',{customer_visible:true},lead)).status,200);
r=await response(`attachments/${attachments[0]}/download`,'GET',undefined,customer);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.deepEqual(new Uint8Array(await r.arrayBuffer()),pdf);
assert.equal((await call(`projects/${id}/attachments/${attachments[0]}`,'DELETE',undefined,engineers[1])).status,403);
assert.equal((await call('engineers','PUT',{username:'Synthetic 0',all_projects:false,projects:[other],all_machines:true},lead)).status,200);
assert.equal((await call(`projects/${id}/dashboard-summary`,'GET',undefined,engineers[0])).status,404,'cached data cannot bypass revoked permission');
assert.equal((await response(`attachments/${attachments[0]}/download`,'GET',undefined,engineers[0])).status,404);
// Atomic metadata cleanup and a persistent outbox on failed object deletion.
failDelete=true;assert.equal((await call(`attachments/${attachments[1]}`,'DELETE',undefined,lead)).status,200);assert.equal(native.prepare('SELECT COUNT(*) n FROM file_cleanup').get().n,1);failDelete=false;
assert.equal((await call('deleted/cleanup','POST',{},lead)).status,200);assert.equal(native.prepare('SELECT COUNT(*) n FROM file_cleanup').get().n,0);
failPut=true;assert.equal((await call(`projects/${id}/attachments`,'POST',form(),lead)).status,500);failPut=false;assert.equal(native.prepare('SELECT COUNT(*) n FROM attachments').get().n,9);
let loads=0;assert.equal(await cached(db,'ttl',()=>++loads,0),1);assert.equal(await cached(db,'ttl',()=>++loads,59999),1);assert.equal(await cached(db,'ttl',()=>++loads,60000),2);
const plans={machine:native.prepare("EXPLAIN QUERY PLAN SELECT DISTINCT json_extract(data,'$.machine') AS machine FROM parts WHERE project_id=?").all(id),issues:native.prepare('EXPLAIN QUERY PLAN SELECT * FROM issues WHERE project_id=? ORDER BY modified_at DESC').all(id)};
assert(plans.machine.some(p=>p.detail.includes('parts_project_machine')));assert(plans.issues.some(p=>p.detail.includes('issues_project_modified')));
full=(await call('projects/'+id,'GET',undefined,lead)).data;assert.equal(full.parts.filter(p=>p.status==='Done').length,10);
// Purge includes attachment metadata and queues their private objects.
assert.equal((await call(`projects/${id}/delete`,'PUT',{},lead)).status,200);
assert.equal((await call(`projects/${id}/purge`,'POST',{confirm:'SYNTHETIC WORKLOAD',current_password:pass.team_lead},lead)).status,200);
assert.equal(native.prepare('SELECT COUNT(*) n FROM attachments').get().n,0);assert.equal(objects.size,0);
fs.mkdirSync('.sites-runtime',{recursive:true});fs.writeFileSync('.sites-runtime/performance-attachments.json',JSON.stringify({environment:'Node SQLite + in-memory R2; synthetic data; not Cloudflare latency or billed rows',engineers:10,successfulUploads:10,attemptedValidUploads:10,requests,p95SaveAndUploadMs:timings.sort((a,b)=>a-b)[9],plans},null,2));
console.log(`PASS: ${requests} requests; 10 engineers; summary cache expiry/revocation; isolated uploads, pagination, sharing, downloads, deletion retry, purge, file validation and indexed plans.`);
