import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {handleApi} from '../lib/server.mjs';import {clearReadCache} from '../lib/dashboard.mjs';import {summary} from '../lib/domain.mjs';import {visiblePoll} from '../lib/visible-poll.mjs';
const native=new DatabaseSync(':memory:');native.exec('PRAGMA foreign_keys=ON');
const migrations=fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort();
for(const file of migrations.filter(f=>f<'0013'))native.exec(fs.readFileSync('drizzle/'+file,'utf8'));
// Keep the read-model migration under test unapplied, but use the current independent project/workflow schema.
native.exec(fs.readFileSync('drizzle/0015_guided_workflow.sql','utf8'));
let queries=[];
class Statement{constructor(sql,args=[]){this.sql=sql;this.args=args;}bind(...args){return new Statement(this.sql,args);}async all(){queries.push(this.sql);return {results:native.prepare(this.sql).all(...this.args)};}async first(){return (await this.all()).results[0]||null;}async run(){return this._run();}_run(){queries.push(this.sql);return {meta:{changes:Number(native.prepare(this.sql).run(...this.args).changes)}};}}
const db={prepare:sql=>new Statement(sql),batch:async stmts=>{native.exec('BEGIN');try{const r=stmts.map(s=>s._run());native.exec('COMMIT');return r;}catch(e){native.exec('ROLLBACK');throw e;}}},env={DB:db,BOOTSTRAP_TOKEN:'read-test-only'},origin='https://read.test';let requests=0;
async function call(path,who,method='GET',body){requests++;const r=await handleApi(new Request(origin+'/api/'+path,{method,headers:{origin,'content-type':'application/json',...who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{}},...body===undefined?{}:{body:JSON.stringify(body)}}),env,path.split('?')[0].split('/'));return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers};}
const passwords={team_lead:'read-lead',engineer:'read-engineer',customer:'read-customer'};
assert.equal((await call('setup',null,'POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords})).status,200);
async function login(role,name){const r=await call('login',null,'POST',{role,name,password:passwords[role]});assert.equal(r.status,200);return {...r.data,cookie:r.cookie};}
const lead=await login('team_lead','admin'),customer=await login('customer','Read customer');
const base={machine:'K123456',category:'Seal',material:'000123',designation:'Bearing seal',quantity:1,ordered:1,recommended:1,order_no:'ORDER-01',order_pos:'1',status:'Not started'};
const created=await call('projects',lead,'POST',{name:'Read tests',start:'2026-11-01',end:'2026-11-30',parts:Array.from({length:121},(_,i)=>({...base,machine:i%2?'K123456':'KB65432',material:String(i).padStart(9,'0'),designation:i===120?'Special %_" valve วาล์ว':'Bearing seal '+i}))});assert.equal(created.status,201);const id=created.data.id;
await call(`projects/${id}/catalog`,lead,'POST',{parts:[{...base,machine:'K123456',material:'99000001',designation:'Unordered bearing',order_no:'',source_file:'SYNTHETIC.xlsx',source_row:999}]});
const initial=native.prepare('SELECT * FROM parts WHERE project_id=? ORDER BY rowid LIMIT 1').get(id),issueId=crypto.randomUUID(),time=new Date().toISOString();
native.prepare('INSERT INTO issues(id,project_id,part_id,checklist_part_id,data,version,owner,modified_at,mutation) VALUES(?,?,?,?,?,1,?,?,?)').run(issueId,id,initial.id,initial.id,JSON.stringify({part_id:initial.id,type:'Missing / short shipment',severity:'High',severity_reason:'Synthetic',details:'Synthetic only',status:'Open',approval:'Approved'}),'admin',time,crypto.randomUUID());
native.prepare('UPDATE parts SET data=?,version=version+1 WHERE id=?').run(JSON.stringify({...JSON.parse(initial.data),status:'In progress'}),initial.id);
for(const [entity,action] of [[issueId,'Issue created'],[initial.id,'Part saved']])native.prepare('INSERT INTO audit VALUES(?,?,?,?,?,?,?,?)').run(crypto.randomUUID(),id,entity,action,'admin','team_lead','{}',time);
// Rehearse backfill against records that predate the new migration.
native.exec(fs.readFileSync('drizzle/0013_read_models_search.sql','utf8'));native.exec(fs.readFileSync('drizzle/0014_machine_types_issue_archive_history.sql','utf8'));
const full=(await call(`projects/${id}`,lead)).data;assert.equal(native.prepare('SELECT SUM(n) n FROM issue_totals').get().n,1);assert.equal(native.prepare('SELECT SUM(n) n FROM audit_daily').get().n,1);
assert.equal(native.prepare('SELECT SUM(n) n FROM part_totals').get().n,121);
assert.equal(native.prepare('SELECT COUNT(*) n FROM checklist_search').get().n,121);
assert.equal(native.prepare('SELECT COUNT(*) n FROM catalog_search').get().n,122);
queries=[];clearReadCache(db);let dashboard=await call(`projects/${id}?view=dashboard`,lead);
assert.equal(dashboard.data.parts.length,0);assert.equal(dashboard.data.dashboard.totalItems,121);assert(!queries.some(q=>q.startsWith('SELECT * FROM parts ')));
assert.equal(dashboard.headers.get('X-D1-Queries'),String(queries.length));
let ids=[],after=0;do{const r=await call(`projects/${id}?view=checklist&limit=50&after=${after}`,lead);assert.equal(r.status,200);assert(r.data.parts.length<=50);ids.push(...r.data.parts.map(p=>p.id));after=r.data.nextAfter;}while(after!=null);
assert.equal(ids.length,121);assert.equal(new Set(ids).size,121);
const needle=full.parts.at(-1),terms=['0','01','seal','earing','000000120','ORDER-01','%_"','วาล์ว','nothing found','" OR *'];
for(const term of terms){let result=[],cursor=0;do{const r=await call(`projects/${id}/parts?limit=50&after=${cursor}&search=${encodeURIComponent(term)}`,lead);assert.equal(r.status,200,JSON.stringify(r.data));result.push(...r.data.parts);cursor=r.data.nextAfter;}while(cursor!=null);const expected=full.parts.filter(p=>[p.material,p.designation,p.order_no].some(v=>String(v).toLowerCase().includes(term.toLowerCase())));assert.deepEqual(result.map(p=>p.id),expected.map(p=>p.id),'Checklist literal search: '+term);}
const catalogAll=[];let cursor=null;do{const r=await call(`projects/${id}/catalog?search=0${cursor?'&cursor='+encodeURIComponent(cursor):''}`,lead);assert.equal(r.status,200);catalogAll.push(...r.data.parts);cursor=r.data.nextCursor;}while(cursor);
assert.equal(catalogAll.length,122);assert.equal(new Set(catalogAll.map(p=>p.id)).size,122);
for(const term of ['99000001','unordered','ordered bearing','0','01','%_"','วาล์ว']){const r=await call(`projects/${id}/catalog?search=${encodeURIComponent(term)}`,lead);assert.equal(r.status,200);assert(r.data.parts.length,'Recommendation/issue catalogue search: '+term);}
assert(!(await call(`projects/${id}/parts?search=99000001`,lead)).data.parts.length,'Unordered rows stay outside checklist');
const row=full.parts[0];assert.equal((await call(`projects/${id}/parts/${row.id}`,lead,'PUT',{version:row.version,status:'Done',replaced:1})).status,200);
assert.equal((await call(`projects/${id}/parts/${row.id}`,lead,'PUT',{version:row.version,status:'Done',replaced:1})).status,409);
clearReadCache(db);dashboard=await call(`projects/${id}?view=dashboard`,lead);assert.equal(dashboard.data.dashboard.completedItems,1);
const changedFull=(await call(`projects/${id}`,lead)).data;const normalize=m=>({...m,byMachine:m.byMachine.map(({statuses,...r})=>r).sort((a,b)=>a.machine.localeCompare(b.machine))});assert.deepEqual(normalize(dashboard.data.dashboard.summary),normalize(summary(changedFull.parts,changedFull.issues)));
await call(`projects/${id}/settings`,lead,'PUT',{version:changedFull.project.revision,customer_visible:true});
assert.equal((await call(`projects/${id}/catalog?search=seal`,customer)).status,403);
assert.equal((await call(`projects/${id}?view=dashboard`,customer)).data.dashboard.totalItems,121);
await call('engineers',lead,'POST',{name:'Scoped read',all_projects:false,projects:[id],all_machines:false,machines:['K123456']});const engineer=await login('engineer','Scoped read');
for(const path of [`projects/${id}?view=checklist`,`projects/${id}/catalog?search=0`]){const r=await call(path,engineer);assert.equal(r.status,200);assert(r.data.parts.every(p=>p.machine==='K123456'));}
assert.equal((await call(`projects/${id}/parts/${needle.id}`,engineer)).status,404);
native.exec('BEGIN');native.prepare('DELETE FROM parts WHERE id=?').run(needle.id);native.exec('ROLLBACK');assert.equal(native.prepare('SELECT SUM(n) n FROM part_totals').get().n,121);assert.equal(native.prepare('SELECT COUNT(*) n FROM checklist_search').get().n,121);
native.prepare('DELETE FROM parts WHERE id=?').run(needle.id);assert.equal(native.prepare('SELECT SUM(n) n FROM part_totals').get().n,120);assert.equal(native.prepare('SELECT COUNT(*) n FROM checklist_search').get().n,120);assert.deepEqual(native.prepare('PRAGMA foreign_key_check').all(),[]);
// Sales exports may contain non-machine service lines. Keep source and catalogue access.
const sales=await call('projects',lead,'POST',{name:'Sales export',start:'2026-11-01',end:'2026-11-30',parts:[
 {...base,machine:'DL',category:'Service',material:'99998765'},
 {...base,machine:'KB80B24',material:'99998766',status:'Done',replaced:1}
]});
assert.equal(sales.status,201);
const salesPath='projects/'+sales.data.id;
const salesChecklist=(await call(salesPath+'?view=checklist',lead)).data;
assert.deepEqual(salesChecklist.parts.map(part=>part.machine),['KB80B24']);
assert.deepEqual(salesChecklist.options.map(option=>option.machine),['KB80B24']);
assert.equal(salesChecklist.dashboard.completionPercentage,100);
assert.equal((await call(salesPath+'/parts?search=99998765',lead)).data.parts.length,0);
assert.equal((await call(salesPath,lead)).data.parts.length,1,'Full project view excludes the DL auxiliary record');
assert.equal((await call(salesPath+'/catalog?search=99998765',lead)).data.parts.length,0,'DL is a delivery-list record, not an operational machine');
// Global file store: role isolation, service-year filtering and bounded pagination.
for(let i=0;i<102;i++)native.prepare('INSERT INTO import_backups(id,project_id,name,machine,digest,object_key,size,created_at) VALUES(?,?,?,?,?,?,?,?)').run('file-'+i,id,'machine-'+i+'.xlsx','K123456','hash'+i,'imports/'+i,100,time);
let store=await call('machine-files',lead);assert.equal(store.status,200);assert.equal(store.data.files.length,100);assert.equal(store.data.nextOffset,100);assert(store.data.files.every(f=>f.year==='2026'&&f.project_id===id));
assert.equal((await call('machine-files?offset=100',lead)).data.files.length,2);
assert.equal((await call('machine-files?year=2025',lead)).data.files.length,0);
assert.equal((await call('machine-files?project=other',lead)).data.files.length,0);
assert.equal((await call('machine-files',engineer)).status,403);assert.equal((await call('machine-files',customer)).status,403);
// Deterministic scheduler checks: hidden/offline tabs do no work; wake performs
// one immediate refresh and a slow request never overlaps the next request.
const doc=new EventTarget(),win=new EventTarget(),nav={onLine:true};doc.hidden=true;const timers=new Map();let next=0,calls=0,release;
const stop=visiblePoll(async()=>{calls++;await new Promise(r=>release=r);},{immediate:true,document:doc,window:win,navigator:nav,setTimeout:fn=>{timers.set(++next,fn);return next;},clearTimeout:id=>timers.delete(id)});
assert.equal(calls,0);assert.equal(timers.size,0);doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(calls,1);win.dispatchEvent(new Event('online'));assert.equal(calls,1);release();await Promise.resolve();await Promise.resolve();assert.equal(calls,2);release();await Promise.resolve();await Promise.resolve();assert.equal(timers.size,1);doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(timers.size,0);nav.onLine=false;doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(calls,2);stop();
console.log(`PASS: ${requests} requests; populated migration, transactional totals/rollback, bounded pages, literal short/name/number/punctuation/Thai searches, unordered catalogue paging, scoped isolation, stale save rejection and hidden/offline/no-overlap polling.`);
