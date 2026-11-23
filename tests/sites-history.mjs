import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {handleApi} from '../lib/server.mjs';import {partData} from '../lib/domain.mjs';import {servicePeriod} from '../lib/site-api.mjs';import {enqueuePart} from '../lib/offline.mjs';import {buildFinalReport} from '../lib/report.mjs';
// Rehearse the migration with populated tables, rather than only an empty schema.
const existing=new DatabaseSync(':memory:');existing.exec('PRAGMA foreign_keys=ON');for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')&&f<'0008').sort())existing.exec(fs.readFileSync('drizzle/'+file,'utf8'));
existing.exec("INSERT INTO projects(id,name,start_date,end_date,created_by,updated_by,updated_at) VALUES('old','Existing visit','2025-01-01','2025-01-20','admin','admin','2025-01-01')");
existing.exec(fs.readFileSync('drizzle/0008_sites_history.sql','utf8'));assert.equal(existing.prepare("SELECT site_id FROM projects WHERE id='old'").get().site_id,'legacy');assert.deepEqual(existing.prepare('PRAGMA foreign_key_check').all(),[]);existing.close();
const native=new DatabaseSync(':memory:');native.exec('PRAGMA foreign_keys=ON');for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())native.exec(fs.readFileSync('drizzle/'+file,'utf8'));
class Statement{constructor(sql,args=[]){this.sql=sql;this.args=args;}bind(...args){return new Statement(this.sql,args);}async all(){return {results:native.prepare(this.sql).all(...this.args)};}async first(){return native.prepare(this.sql).get(...this.args)||null;}_run(){return {meta:{changes:Number(native.prepare(this.sql).run(...this.args).changes)}};}async run(){return this._run();}}
const db={prepare:sql=>new Statement(sql),batch:async rows=>{native.exec('BEGIN IMMEDIATE');try{const r=rows.map(s=>s._run());native.exec('COMMIT');return r;}catch(e){native.exec('ROLLBACK');throw e;}}},env={DB:db,BOOTSTRAP_TOKEN:'synthetic-sites-only'},origin='https://sites.test';let requests=0;
async function call(path,method='GET',value,who){const r=await handleApi(new Request(origin+'/api/'+path,{method,headers:{origin,'content-type':'application/json',...(who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{})},...(value===undefined?{}:{body:JSON.stringify(value)})}),env,path.split('?')[0].split('/'));requests++;return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
const pass={team_lead:'site-lead',engineer:'site-engineer',customer:'site-customer'};await call('setup','POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords:pass});
async function login(role,name){const r=await call('login','POST',{name,role,password:pass[role]});assert.equal(r.status,200);return {...r.data,cookie:r.cookie};}
const lead=await login('team_lead','admin'),customer=await login('customer','Synthetic customer');
const createSite=async name=>{const r=await call('sites','POST',{name},lead);assert.equal(r.status,201);return r.data.id;};
const site=await createSite('Singha Banglen'),other=await createSite('Other site');
assert.equal((await call('sites','POST',{name:' singha banglen '},lead)).status,409);assert.equal((await call('sites','POST',{name:'Forbidden'},customer)).status,403);
let sites=(await call('sites','GET',undefined,lead)).data.sites;const s=sites.find(s=>s.id===site);assert.equal((await call('sites/'+site,'PUT',{name:'Singha Banglen Plant',version:s.version},lead)).status,200);assert.equal((await call('sites/'+site,'PUT',{name:'Stale rename',version:s.version},lead)).status,409);
const base={machine:'K123456',category:'Inspection',material:'000123',designation:'SYNTHETIC BEARING',quantity:2,recommended:2,ordered:2,order_no:'DEMO-ORDER',order_pos:'000010',status:'Not started',replaced:null};
async function createProject(site_id,start,end,replaced){const r=await call('projects','POST',{site_id,name:'SYNTHETIC '+start,start,end,parts:[{...base,replaced,replacement_reason:'Replacement not required',status:replaced==null?'Not started':'Done'}, {...base,material:'000456',machine:'K999999'}]},lead);assert.equal(r.status,201,JSON.stringify(r.data));return r.data.id;}
const p24=await createProject(site,'2024-10-01','2024-10-20',0),p25=await createProject(site,'2025-10-25','2025-11-10',2),p26=await createProject(site,'2026-11-01','2026-11-20',null),secret=await createProject(other,'2025-11-01','2025-11-20',8);
assert.equal((await call('projects','POST',{site_id:'missing',name:'Invalid'},lead)).status,404);
let data=(await call('projects/'+p25,'GET',undefined,lead)).data;
await call(`projects/${p25}/settings`,'PUT',{version:data.project.revision,customer_visible:true},lead);
await call('engineers','POST',{name:'History engineer',all_projects:false,projects:[p25,p26],all_machines:false,machines:['K123456']},lead);const engineer=await login('engineer','History engineer');
assert.equal((await call('sites','GET',undefined,customer)).data.sites.length,1);
assert.equal((await call(`sites/${other}/history?machine=K123456`,'GET',undefined,customer)).status,404);
let r=await call(`sites/${site}/history?machine=K123456`,'GET',undefined,lead);assert.equal(r.data.records.length,3);assert.deepEqual(r.data.records.map(p=>p.replaced),[null,2,0]);assert(!r.data.records.some(p=>p.project_id===secret));
r=await call(`sites/${site}/history?machine=K123456&year=2025&month=11`,'GET',undefined,lead);assert.equal(r.data.records.length,1);assert.equal(r.data.records[0].project_id,p25,'overlapping service dates appear in both months');
assert.equal((await call(`sites/${site}/history?machine=K123456&month=11`,'GET',undefined,lead)).status,400);assert.equal((await call(`sites/${site}/history?machine=K123456&year=2025&month=13`,'GET',undefined,lead)).status,400);
assert.equal((await call(`sites/${site}/history?machine=K999999`,'GET',undefined,engineer)).status,404);
assert.equal((await call(`sites/${site}/history?machine=K123456`,'GET',undefined,engineer)).data.records.length,2);
assert.equal((await call(`sites/${site}/history?machine=K123456&material=000123`,'GET',undefined,lead)).data.records.length,3);assert.equal((await call(`sites/${site}/history?machine=K123456&material=123`,'GET',undefined,lead)).data.records.length,0);
const ids=new Set();let cursor='';do{r=await call(`sites/${site}/history?machine=K123456&limit=1${cursor?'&cursor='+encodeURIComponent(cursor):''}`,'GET',undefined,lead);assert.equal(r.status,200);for(const p of r.data.records){assert(!ids.has(p.id));ids.add(p.id);}cursor=r.data.nextCursor;}while(cursor);assert.equal(ids.size,3);
assert.equal((await call(`sites/${site}/history?machine=K123456&cursor=bad`,'GET',undefined,lead)).status,400);
const groupedPath=`sites/${site}/history?machine=K123456&grouped=1&years=2024&years=2026&limit=1`;
r=await call(groupedPath,'GET',undefined,lead);
assert.equal(r.status,200);
assert.deepEqual(r.data.records.map(record=>[record.visit.start_date.slice(0,4),record.material,record.replaced]),[['2026','000123',null],['2024','000123',0]]);
assert.equal(r.data.nextCursor,null,'one material group keeps every matching visit on the same page');
assert.equal((await call(groupedPath,'GET',undefined,engineer)).data.records.length,1);
assert.equal((await call(groupedPath,'GET',undefined,customer)).data.records.length,0);
const catalogueParts=[
 {...base,source_file:'Original.xlsx',source_row:3},
 {...base,material:'000124',category:'Seals',designation:'Inspection seal',order_no:'',order_pos:'',source_file:'Original.xlsx',source_row:4},
 {...base,machine:'K111111',material:'000125',order_no:'',order_pos:'',source_file:'Original.xlsx',source_row:5}
];
assert.equal((await call(`projects/${p25}/catalog`,'POST',{parts:catalogueParts},lead)).status,200);
const staffHistory=`sites/${site}/history?grouped=1&years=2025&machine=K123456&limit=1`;
const orderedPage=(await call(staffHistory,'GET',undefined,lead)).data;
assert.deepEqual(orderedPage.records.map(row=>[row.material,row.replaced]),[['000123',2]]);
const cataloguePage=(await call(staffHistory+'&cursor='+encodeURIComponent(orderedPage.nextCursor),'GET',undefined,lead)).data;
assert.equal(cataloguePage.records[0].material,'000124');
assert.equal(cataloguePage.records[0].catalogue_only,true);
assert(!('replaced' in cataloguePage.records[0]));
assert.equal((await call(staffHistory+'&material=inspection%20seal','GET',undefined,engineer)).data.records[0].material,'000124');
assert.deepEqual((await call(staffHistory,'GET',undefined,customer)).data.records.map(row=>row.material),['000123']);
const filteredHistory=staffHistory+'&categories=1&category=Seals';
const filteredPage=(await call(filteredHistory,'GET',undefined,engineer)).data;
assert.deepEqual(filteredPage.categories,['Inspection','Seals']);
assert.deepEqual(filteredPage.records.map(row=>row.material),['000124'],'filter reaches catalogue records outside the first unfiltered page');
assert.equal(filteredPage.nextCursor,null);
assert.deepEqual((await call(filteredHistory+'&material=bearing','GET',undefined,engineer)).data.records,[]);
const filteredCustomer=(await call(filteredHistory,'GET',undefined,customer)).data;
assert.deepEqual(filteredCustomer.categories,['Inspection'],'catalogue-only categories are private');
assert.deepEqual(filteredCustomer.records,[]);
const directory=`sites/${site}/machines?grouped=1&years=2025`;
assert((await call(directory,'GET',undefined,lead)).data.machines.some(row=>row.machine==='K111111'));
assert(!(await call(directory,'GET',undefined,customer)).data.machines.some(row=>row.machine==='K111111'));
data=(await call('projects/'+p26,'GET',undefined,lead)).data;const part=data.parts[0];
assert.equal((await call(`projects/${p26}/parts/${part.id}`,'PUT',{version:1,status:'Done',replaced:1},engineer)).status,400,'variance explanations are required');
assert.equal((await call(`projects/${p26}/parts/${part.id}`,'PUT',{version:1,status:'Done',replaced:1,replacement_reason:'Partial replacement / work pending'},engineer)).status,200);
const reason="Used customer's spare stock",comment='PRIVATE OPTIONAL REASON';
assert.equal((await call(`projects/${p26}/parts/${part.id}`,'PUT',{version:2,replaced:3,replacement_reason:reason,replacement_comment:comment},engineer)).status,200);
r=await call(`sites/${site}/history?machine=K123456&year=2026`,'GET',undefined,engineer);assert.equal(r.data.records[0].replacement_reason,reason);assert.equal(r.data.records[0].replacement_comment,comment);
data=(await call('projects/'+p26,'GET',undefined,lead)).data;await call(`projects/${p26}/settings`,'PUT',{version:data.project.revision,customer_visible:true},lead);
r=await call(`sites/${site}/history?machine=K123456&year=2026`,'GET',undefined,customer);assert(!JSON.stringify(r.data).includes(comment));assert(!('owner' in r.data.records[0]));
assert.equal((await call(`projects/${p26}/parts/${part.id}`,'PUT',{version:3,replaced:4,replacement_reason:'forged'},engineer)).status,400);
assert.equal((await call(`projects/${p26}/parts/${part.id}`,'PUT',{version:3,replaced:2},engineer)).status,200);data=(await call('projects/'+p26,'GET',undefined,lead)).data;assert.equal(data.parts[0].replacement_reason,'');assert.equal(data.parts[0].replacement_comment,'');
assert.equal(partData({...base,replaced:0,replacement_reason:'Replacement not required'}).replacement_reason,'Replacement not required');
const store={list:async()=>[],save:async job=>job};const job=await enqueuePart(store,{session:engineer,project:data.project,part:data.parts[0],value:{version:4,replaced:0,replacement_reason:'Replacement not required',replacement_comment:'Checked onsite'}});assert.equal(job.body.replacement_reason,'Replacement not required');assert.equal(job.body.replacement_comment,'Checked onsite');
const report=buildFinalReport({...data,parts:[{...data.parts[0],replacement_reason:reason,replacement_comment:comment}]});assert(JSON.stringify(report).includes(comment));assert(!JSON.stringify(buildFinalReport({...data,parts:[{...data.parts[0],replacement_reason:reason,replacement_comment:comment}]},{customer:true})).includes(comment));
data=(await call('projects/'+p26,'GET',undefined,lead)).data;await call(`projects/${p26}/machines`,'PUT',{version:data.project.revision,action:'remove',machine:'K123456',confirm:'K123456'},lead);
assert.equal((await call(`sites/${site}/history?machine=K123456&year=2026`,'GET',undefined,lead)).data.records.length,0);
data=(await call('projects/'+p25,'GET',undefined,lead)).data;await call(`projects/${p25}/settings`,'PUT',{version:data.project.revision,site_id:other},lead);
assert.equal((await call(`sites/${site}/history?machine=K123456&year=2025`,'GET',undefined,lead)).data.records.length,0);
assert.deepEqual(servicePeriod('2024','02'),{start:'2024-02-01',end:'2024-02-29'});
console.log(`PASS: ${requests} requests; sites, renaming/CAS, project assignment, period overlap, paginated machine history, role isolation, required reasons, offline persistence and report privacy.`);
