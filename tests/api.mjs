import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {handleApi,passwordHash} from '../lib/server.mjs';
import {receipt,summary} from '../lib/domain.mjs';
const native=new DatabaseSync(':memory:');native.exec('PRAGMA foreign_keys=ON;');
for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())native.exec(fs.readFileSync('drizzle/'+file,'utf8'));
class Statement{constructor(sql,args=[]){this.sql=sql;this.args=args;}bind(...args){return new Statement(this.sql,args);}async all(){return {results:native.prepare(this.sql).all(...this.args)};}async first(){return native.prepare(this.sql).get(...this.args)||null;}async run(){return this._run();}_run(){const r=native.prepare(this.sql).run(...this.args);return {meta:{changes:Number(r.changes)}};}}
const db={prepare:sql=>new Statement(sql),batch:async stmts=>{native.exec('BEGIN IMMEDIATE');try{const values=stmts.map(s=>s._run());native.exec('COMMIT');return values;}catch(e){native.exec('ROLLBACK');throw e;}}};
let failDelete=false;const objects=new Map();const bucket={async put(key,bytes,options){objects.set(key,{bytes:new Uint8Array(bytes),httpMetadata:options.httpMetadata});},async get(key){const o=objects.get(key);return o?{...o,body:o.bytes}:null;},async delete(key){if(failDelete)throw Error('Synthetic cleanup failure');objects.delete(key);}};
const env={DB:db,BUCKET:bucket,BOOTSTRAP_TOKEN:'synthetic-test-setup-key-only'};
const origin='https://overhaul.test';let count=0;
async function call(path,method='GET',value,who,extra={}){const headers={'content-type':'application/json','origin':origin,'cf-connecting-ip':'192.0.2.1',...(who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{}),...extra};const req=new Request(origin+'/api/'+path,{method,headers,...(value===undefined?{}:{body:JSON.stringify(value)})});const response=await handleApi(req,env,path.split('?')[0].split('/'));const json=await response.json();count++;return {status:response.status,json,cookie:response.headers.get('set-cookie')?.split(';')[0]};}
const pass={team_lead:'1234',engineer:'2345',customer:'3456'};
assert.equal((await call('projects')).status,401);
assert.equal((await call('setup','POST',{setup_token:'wrong',passwords:pass})).status,403);
assert.equal((await call('setup','POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords:pass})).status,200);
assert.equal((await call('setup','POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords:pass})).status,409);
for(const row of native.prepare('SELECT role,password FROM role_credentials').all()){const stored=JSON.parse(row.password);assert.equal(stored.iterations,100000);assert.match(stored.hash,/^[0-9a-f]{64}$/);assert.notEqual(stored.hash,pass[row.role]);assert.equal((await passwordHash(pass[row.role],stored.salt)).hash,stored.hash);}
async function login(role,name){const r=await call('login','POST',{name,password:pass[role]});assert.equal(r.status,200,JSON.stringify(r.json));return {...r.json,cookie:r.cookie};}
assert.equal((await call('login','POST',{name:'Not admin',password:pass.team_lead})).status,401);
const lead=await login('team_lead','admin');
assert.equal((await call('login','POST',{name:'Unapproved engineer',password:pass.engineer})).status,401);
assert.equal((await call('engineers','POST',{name:'Synthetic Engineer A'},lead)).status,201);
assert.equal((await call('engineers','POST',{name:'Synthetic Engineer B'},lead)).status,201);
assert.equal((await call('engineers','POST',{name:'Admin'},lead)).status,400);
assert.equal((await call('engineers','POST',{name:'K. Should not include prefix'},lead)).status,400);
const a=await login('engineer','synthetic engineer a'),b=await login('engineer','Synthetic Engineer B'),customer=await login('customer','Customer test');
assert.equal(a.name,'Synthetic Engineer A');
assert.equal((await call('engineers','GET',undefined,customer)).status,403);
assert.equal((await call('engineers','POST',{name:'Unapproved'},a)).status,403);
assert.equal((await call('engineers','PUT',{username:'Synthetic Engineer A',active:false},lead)).status,200);
assert.equal((await call('me','GET',undefined,a)).status,401);
assert.equal((await call('login','POST',{name:'Synthetic Engineer A',password:pass.engineer})).status,401);
assert.equal((await call('engineers','PUT',{username:'Synthetic Engineer A',active:true},lead)).status,200);
Object.assign(a,await login('engineer','Synthetic Engineer A'));
assert.equal((await call('login','POST',{name:'admin',password:pass.team_lead,role:'customer'})).status,401);

const part={machine:'SYNTHETIC-MACHINE',category:'001 Synthetic category',material:'000001',designation:'SYNTHETIC PART — TEST ONLY',quantity:2,recommended:2,ordered:2,replaced:null,order_no:'TEST-ORDER',order_pos:'000010',status:'Not started',note:'PRIVATE TEST NOTE'};
assert.equal((await call('projects','POST',{name:'TEST',start:'2026-11-01',end:'2026-11-20',parts:[part]},a)).status,403);
assert.equal((await call('passwords','GET',undefined,a)).status,403);
const created=await call('projects','POST',{name:'SYNTHETIC INTEGRATION TEST',start:'2026-11-01',end:'2026-11-20',parts:[part,{...part,material:'000002',order_pos:'000020'}]},lead);assert.equal(created.status,201,JSON.stringify(created.json));const id=created.json.id;
assert.equal((await call('projects','GET',undefined,customer)).json.projects.length,0);
assert.equal((await call('projects/'+id,'GET',undefined,customer)).status,404);
let full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.parts.length,2);const first=full.parts[0];assert(!('due' in first));assert.equal(first.owner,'');
assert.equal((await call(`projects/${id}/settings`,'PUT',{version:full.project.revision,customer_visible:true},lead)).status,200);
let saved=await call(`projects/${id}/parts/${first.id}`,'PUT',{version:1,status:'Done',replaced:1,replacement_reason:'Partial replacement / work pending',note:'PRIVATE UPDATED NOTE',owner:'FORGED',modified_at:'1999-01-01',due:'2026-01-01'},a);assert.equal(saved.status,200,JSON.stringify(saved.json));
full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.parts[0].owner,a.name);assert.equal(full.parts[0].receipt,'Short');assert.equal(full.parts[0].modified_at.slice(0,4),String(new Date().getUTCFullYear()));assert(!('due' in full.parts[0]));
const stale=await call(`projects/${id}/parts/${first.id}`,'PUT',{version:1,status:'Blocked',replaced:10,note:'STALE'},b);assert.equal(stale.status,409);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:2,status:'Done',replaced:2,note:'LATEST'},b)).status,200);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,status:'Done',replaced:0,note:'MALICIOUS'},customer)).status,403);
let visible=(await call('projects/'+id,'GET',undefined,customer)).json;assert(!('owner' in visible.parts[0]));assert(!('note' in visible.parts[0]));assert(!('source_file' in visible.parts[0]));assert.deepEqual(visible.notes,[]);assert(!('audit' in visible));assert(!('created_by' in visible.project));
assert.equal((await call(`projects/${id}/parts`,'POST',{...part,order_no:''},a)).status,400);
assert.equal((await call(`projects/${id}/parts`,'POST',{...part,quantity:-1},a)).status,400);
assert.equal((await call(`projects/${id}/parts`,'POST',{...part,material:'000003'},a)).status,201);
const issue={part_id:first.id,type:'Quality / warranty',severity:'High',severity_reason:'Restart prevented without an acceptable workaround',status:'Open',details:'PRIVATE ENGINEERING DETAILS',resolution:'',customer_visible:true,customer_summary:'NOT APPROVED'};
let issueCreated=await call(`projects/${id}/issues`,'POST',issue,a);assert.equal(issueCreated.status,200,JSON.stringify(issueCreated.json));
full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.issues.length,1);assert.equal(full.issues[0].customer_visible,false);assert.equal((await call('projects/'+id,'GET',undefined,customer)).json.issues.length,1);
const actual=full.issues[0];assert.equal((await call(`projects/${id}/issues/${actual.id}`,'PUT',{...actual,approval:'Approved',customer_visible:true,customer_summary:'APPROVED CUSTOMER SUMMARY'},lead)).status,200);
visible=(await call('projects/'+id,'GET',undefined,customer)).json;assert.equal(visible.issues[0].customer_summary,'APPROVED CUSTOMER SUMMARY');assert(!JSON.stringify(visible).includes('PRIVATE ENGINEERING DETAILS'));assert(!('details' in visible.issues[0]));assert(!('owner' in visible.issues[0]));
assert.equal((await call(`projects/${id}/notes`,'POST',{date:'2026-11-05',summary:'PRIVATE MEETING',decisions:'INTERNAL',action:'TEST'},a)).status,200);
full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.notes[0].owner,a.name);assert(!JSON.stringify((await call('projects/'+id,'GET',undefined,customer)).json).includes('PRIVATE MEETING'));
assert.equal(full.project.workflow_enabled,1);
assert.equal((await call(`projects/${id}/settings`,'PUT',{version:full.project.revision,workflow_enabled:false},lead)).status,409);
assert.equal((await call(`projects/${id}/lifecycle`,'PUT',{version:full.project.revision,status:'Finished'},lead)).status,409);
const closeReason='Synthetic test: close this visit with outstanding work recorded for follow-up.';
const overrideBody={version:full.project.revision,status:'Finished',override:{password:pass.team_lead,reason:closeReason}};
assert.equal((await call(`projects/${id}/lifecycle`,'PUT',overrideBody,a)).status,403);
assert.equal((await call(`projects/${id}/lifecycle`,'PUT',{...overrideBody,override:{password:pass.team_lead,reason:''}},lead)).status,400);
assert.equal((await call(`projects/${id}/lifecycle`,'PUT',{...overrideBody,override:{password:'wrong-password',reason:closeReason}},lead,{'cf-connecting-ip':'192.0.2.198'})).status,403);
assert.equal((await call(`projects/${id}/lifecycle`,'PUT',overrideBody,lead)).status,200);
const closeHistory=(await call(`projects/${id}/closeout-overrides`,'GET',undefined,lead)).json.overrides;
assert.equal(closeHistory.length,1);assert.equal(closeHistory[0].reason,closeReason);assert(closeHistory[0].snapshot.pending.length>0);
assert(!JSON.stringify(closeHistory).includes('"password"'));
assert.equal((await call(`projects/${id}/closeout-overrides`,'GET',undefined,customer)).status,403);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,status:'Done',replaced:2,note:''},a)).status,409);
full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal((await call(`projects/${id}/lifecycle`,'PUT',{version:full.project.revision,status:'Active'},lead)).status,200);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,status:'Done',replaced:2,note:''},a,{'origin':'https://untrusted.test'})).status,403);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,status:'Done',replaced:2,note:''},a,{'x-csrf-token':''})).status,403);

// Editable identity/quantities, server-owned fields, and authenticated photo storage.
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,status:'Done',replaced:null},a)).status,400);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,material:'000007',ordered:3},a)).status,400);
let edited=await call(`projects/${id}/parts/${first.id}`,'PUT',{version:3,replaced:2,status:'Done',image_key:'FORGED'},a);assert.equal(edited.status,200,JSON.stringify(edited.json));
full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.parts[0].material,'000001');assert.equal(full.parts[0].ordered,2);assert.equal(full.parts[0].receipt,'Matched');assert.equal(full.parts[0].has_image,false);
const extra=await call(`projects/${id}/parts`,'POST',{...part,order_pos:'',recommended:null,quantity:0},a);assert.equal(extra.status,201);
assert.equal((await call(`projects/${id}/parts/${extra.json.id}`,'PUT',{version:1,recommended:7,order_pos:'000099'},a)).status,200);
assert.equal((await call(`projects/${id}/parts/${extra.json.id}`,'PUT',{version:2,recommended:8},a)).status,400);
assert.equal((await call(`projects/${id}/parts/${extra.json.id}`,'PUT',{version:2,quantity:1},a)).status,400);
const png=new Uint8Array([137,80,78,71,13,10,26,10]);
async function photo(who,version,bytes=png,type='image/png') {const form=new FormData();form.set('version',String(version));form.set('image',new Blob([bytes],{type}),'test.png');const r=await handleApi(new Request(origin+`/api/projects/${id}/parts/${first.id}/image`,{method:'POST',headers:{origin,cookie:who.cookie,'x-csrf-token':who.csrf},body:form}),env,['projects',id,'parts',first.id,'image']);count++;return {status:r.status,json:await r.json()};}
assert.equal((await photo(customer,4)).status,403);assert.equal((await photo(a,3)).status,409);assert.equal((await photo(a,4,new TextEncoder().encode('<svg/>'),'image/svg+xml')).status,400);assert.equal((await photo(a,4,new Uint8Array(2000001))).status,413);
assert.equal((await photo(a,4)).status,200);assert.equal(objects.size,1);
full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.parts[0].has_image,true);assert(!('image_key' in full.parts[0]));assert.equal(full.parts[0].owner,a.name);
const path=['projects',id,'parts',first.id,'image'];let image=await handleApi(new Request(origin+'/api/'+path.join('/'),{headers:{cookie:lead.cookie}}),env,path);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/png');assert.deepEqual(new Uint8Array(await image.arrayBuffer()),png);
assert.equal((await handleApi(new Request(origin+'/api/'+path.join('/')),env,path)).status,401);
assert.equal((await photo(b,5)).status,200);assert.equal(objects.size,2);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:6,status:'In progress',image_key:'FORGED'},a)).status,200);full=(await call('projects/'+id,'GET',undefined,lead)).json;assert.equal(full.parts[0].has_image,true);
assert.equal((await call('passwords','PUT',{role:'engineer',password:'123',current_password:pass.team_lead},lead)).status,400);

// Issue photos use issue visibility, retain their key on metadata saves and obey CAS.
async function issuePhoto(projectId,issueId,who,version){const form=new FormData();form.set('version',String(version));form.set('image',new Blob([png],{type:'image/png'}),'synthetic.png');const path=['projects',projectId,'issues',issueId,'image'];const r=await handleApi(new Request(origin+'/api/'+path.join('/'),{method:'POST',headers:{origin,cookie:who.cookie,'x-csrf-token':who.csrf},body:form}),env,path);count++;return {status:r.status,json:await r.json()};}
async function getPhoto(projectId,type,entityId,who){const path=['projects',projectId,type,entityId,'image'];const r=await handleApi(new Request(origin+'/api/'+path.join('/'),{headers:who?{cookie:who.cookie}:{}}),env,path);count++;return r;}
full=(await call('projects/'+id,'GET',undefined,lead)).json;let sharedIssue=full.issues[0];
assert.equal((await issuePhoto(id,sharedIssue.id,a,sharedIssue.version)).status,200);
assert.equal((await issuePhoto(id,sharedIssue.id,a,sharedIssue.version)).status,409);
assert.equal((await getPhoto(id,'issues',sharedIssue.id,customer)).status,404);
full=(await call('projects/'+id,'GET',undefined,lead)).json;sharedIssue=full.issues[0];assert.equal(sharedIssue.has_image,true);assert(!('image_key' in sharedIssue));
assert.equal((await call(`projects/${id}/issues/${sharedIssue.id}`,'PUT',{...sharedIssue,customer_visible:false,details:'Private synthetic issue',image_key:'FORGED'},lead)).status,200);
assert.equal((await getPhoto(id,'issues',sharedIssue.id,customer)).status,404);
assert.equal((await getPhoto(id,'issues',sharedIssue.id,a)).status,200);

// Pending reviews are visible to the Team Lead, never exposed to customers.
assert.equal((await call('notifications','GET',undefined,a)).status,403);
assert((await call('notifications','GET',undefined,lead)).json.items.some(n=>n.id===sharedIssue.id));
let review=(await call('projects/'+id,'GET',undefined,lead)).json.issues.find(i=>i.id===sharedIssue.id);
assert.equal((await call(`projects/${id}/issues/${review.id}`,'PUT',{...review,approval:'Changes requested',review_note:''},lead)).status,400);
assert.equal((await call(`projects/${id}/issues/${review.id}`,'PUT',{...review,approval:'Approved',customer_visible:true,customer_summary:'Approved after review'},lead)).status,200);
assert.equal((await getPhoto(id,'issues',review.id,customer)).status,404);
review=(await call('projects/'+id,'GET',undefined,lead)).json.issues.find(i=>i.id===review.id);
assert.equal((await call(`projects/${id}/issues/${review.id}`,'PUT',{...review,approval:'Approved',customer_visible:true,details:'Engineer changed impact'},a)).status,200);
review=(await call('projects/'+id,'GET',undefined,lead)).json.issues.find(i=>i.id===review.id);
assert.equal(review.approval,'Pending');assert.equal(review.customer_visible,false);
assert.equal((await getPhoto(id,'issues',review.id,customer)).status,404);
// Multiple images preserve earlier evidence, enforce maximum and prevent key leakage.
for(let v=review.version;v<review.version+7;v++)assert.equal((await issuePhoto(id,review.id,a,v)).status,200);
assert.equal((await issuePhoto(id,review.id,a,review.version+7)).status,400);
let gallery=(await call('projects/'+id,'GET',undefined,lead)).json.issues.find(i=>i.id===review.id);
assert.equal(gallery.image_count,8);assert(!('image_keys' in gallery));
const galleryPath=['projects',id,'issues',gallery.id,'image'];
assert.equal((await handleApi(new Request(origin+'/api/'+galleryPath.join('/')+'?index=7',{headers:{cookie:a.cookie}}),env,galleryPath)).status,200);
assert.equal((await handleApi(new Request(origin+'/api/'+galleryPath.join('/')+'?index=8',{headers:{cookie:a.cookie}}),env,galleryPath)).status,404);
// Original backups are byte-exact, deduplicated, permission protected and do not import extra parts.
async function backup(projectId,who,bytes=new Uint8Array([80,75,3,4,99])){const form=new FormData();form.set('file',new Blob([bytes]),'Synthetic-original.xlsx');form.set('machine',part.machine);const path=['projects',projectId,'backups'];const res=await handleApi(new Request(origin+'/api/'+path.join('/'),{method:'POST',headers:{origin,cookie:who.cookie,'x-csrf-token':who.csrf},body:form}),env,path);count++;return {status:res.status,json:await res.json()};}
const partCount=(await call('projects/'+id,'GET',undefined,lead)).json.parts.length;
assert.equal((await backup(id,a)).status,403);assert.equal((await backup(id,customer)).status,403);
let backed=await backup(id,lead);assert.equal(backed.status,201,JSON.stringify(backed.json));assert.equal((await backup(id,lead)).status,200);
assert.equal((await call(`projects/${id}/backups`,'GET',undefined,customer)).status,403);
assert.equal((await call(`projects/${id}/backups`,'GET',undefined,lead)).json.files.length,1);
const backupPath=['projects',id,'backups',backed.json.id];const original=await handleApi(new Request(origin+'/api/'+backupPath.join('/'),{headers:{cookie:a.cookie}}),env,backupPath);assert.equal(original.status,200);assert.deepEqual(new Uint8Array(await original.arrayBuffer()),new Uint8Array([80,75,3,4,99]));
assert.equal((await call('projects/'+id,'GET',undefined,lead)).json.parts.length,partCount);

// Machine restrictions apply to project lists, records, photos, edits, issue relinking and notes.
const outside=await call(`projects/${id}/parts`,'POST',{...part,machine:'SYNTHETIC-OTHER'},b);assert.equal(outside.status,201);
const hidden=await call('projects','POST',{name:'SYNTHETIC OTHER MACHINE ONLY',start:'2026-11-01',end:'2026-11-20',parts:[{...part,machine:'SYNTHETIC-OTHER'}]},lead);assert.equal(hidden.status,201);
let outsideIssue=await call(`projects/${id}/issues`,'POST',{...issue,part_id:outside.json.id},b);assert.equal(outsideIssue.status,200);
assert.equal((await call('engineers','PUT',{username:a.name,all_machines:false,machines:[]},lead)).status,400);
assert.equal((await call('engineers','PUT',{username:a.name,all_machines:false,machines:['SYNTHETIC-MACHINE']},lead)).status,200);
const scoped=(await call('projects/'+id,'GET',undefined,a)).json;assert(!scoped.parts.some(p=>p.machine==='SYNTHETIC-OTHER'));assert(!scoped.issues.some(i=>i.part_id===outside.json.id));assert.equal(scoped.restricted,true);assert.equal((await call(`projects/${id}/backups`,'GET',undefined,a)).status,403);assert(!('notes' in scoped));
assert(!(await call('projects','GET',undefined,a)).json.projects.some(p=>p.id===hidden.json.id));assert.equal((await call('projects/'+hidden.json.id,'GET',undefined,a)).status,404);
assert.equal((await call(`projects/${id}/parts/${outside.json.id}`,'PUT',{version:1,replaced:1},a)).status,404);
assert.equal((await call(`projects/${id}/parts`,'POST',{...part,machine:'SYNTHETIC-OTHER'},a)).status,403);
assert.equal((await call(`projects/${id}/issues/${outsideIssue.json.id}`,'PUT',{...issue,version:1,part_id:outside.json.id},a)).status,404);
assert.equal((await call(`projects/${id}/issues`,'POST',{...issue,part_id:outside.json.id},a)).status,404);
assert.equal((await getPhoto(id,'parts',outside.json.id,a)).status,404);
assert.equal((await issuePhoto(id,outsideIssue.json.id,a,1)).status,404);
assert.equal((await call(`projects/${id}/notes`,'POST',{date:'2026-11-05',summary:'Must not save'},a)).status,403);
assert.equal((await call('engineers','PUT',{username:a.name,all_machines:true,machines:[]},lead)).status,200);
assert((await call('projects/'+id,'GET',undefined,a)).json.parts.some(p=>p.machine==='SYNTHETIC-OTHER'));
// Removing and recreating a username never resurrects its previous sessions.
assert.equal((await call('engineers','POST',{name:'Synthetic Delete User',all_machines:false,machines:['SYNTHETIC-MACHINE']},lead)).status,201);
const disposable=await login('engineer','Synthetic Delete User');
assert.equal((await call('engineers','DELETE',{username:disposable.name,confirm:disposable.name},customer)).status,403);
assert.equal((await call('engineers','DELETE',{username:disposable.name,confirm:'wrong'},lead)).status,400);
assert.equal((await call('engineers','DELETE',{username:disposable.name,confirm:disposable.name},lead)).status,200);
assert.equal((await call('me','GET',undefined,disposable)).status,401);
assert.equal((await call('engineers','POST',{name:disposable.name},lead)).status,201);
assert.equal((await call('me','GET',undefined,disposable)).status,401);
// Purge is limited to trash and requires name + current admin password; photos have retryable cleanup.
const doomed=await call('projects','POST',{name:'SYNTHETIC PURGE ONLY',start:'2026-11-01',end:'2026-11-20',parts:[part]},lead),did=doomed.json.id;
assert.equal((await call(`projects/${did}/purge`,'POST',{confirm:'SYNTHETIC PURGE ONLY',current_password:pass.team_lead},lead)).status,404);
const doomedData=(await call('projects/'+did,'GET',undefined,lead)).json;
const doomedIssue=await call(`projects/${did}/issues`,'POST',{...issue,part_id:doomedData.parts[0].id},b);assert.equal((await issuePhoto(did,doomedIssue.json.id,b,1)).status,200);
assert.equal((await call(`projects/${did}/delete`,'PUT',{},lead)).status,200);
assert.equal((await call(`projects/${did}/purge`,'POST',{confirm:'wrong',current_password:pass.team_lead},lead)).status,400);
assert.equal((await call(`projects/${did}/purge`,'POST',{confirm:'SYNTHETIC PURGE ONLY',current_password:'wrong'},lead)).status,403);
assert.equal((await call(`projects/${did}/purge`,'POST',{confirm:'SYNTHETIC PURGE ONLY',current_password:pass.team_lead},customer)).status,403);
failDelete=true;const purged=await call(`projects/${did}/purge`,'POST',{confirm:'SYNTHETIC PURGE ONLY',current_password:pass.team_lead},lead);assert.equal(purged.status,200);assert.equal(purged.json.pendingPhotos,1);
for(const table of ['parts','issues','notes','audit'])assert.equal(native.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE project_id=?`).get(did).n,0);
assert.equal((await call(`projects/${did}/restore`,'PUT',{},lead)).status,404);
assert.equal((await call('deleted/cleanup','POST',{},customer)).status,403);failDelete=false;assert.equal((await call('deleted/cleanup','POST',{},lead)).json.pendingPhotos,0);

// Company scope, independent visits, customer-only notes, explicit photo sharing and online sessions.
let current=(await call('projects/'+id,'GET',undefined,lead)).json;
assert.equal((await call(`projects/${id}/settings`,'PUT',{version:current.project.revision,name:'SYNTHETIC VISIT A',start:'2026-11-01',end:'2026-11-21'},lead)).status,200);
assert.equal((await call(`projects/${id}/settings`,'PUT',{version:current.project.revision,name:'STALE'},lead)).status,409);
current=(await call('projects/'+id,'GET',undefined,lead)).json;
assert.equal((await call(`projects/${id}/settings`,'PUT',{version:current.project.revision,start:'2026-11-10',end:'2026-11-21'},lead)).status,400,'Meeting dates cannot be orphaned');
const visit=await call('projects','POST',{name:'SYNTHETIC VISIT B',start:'2026-12-01',end:'2026-12-20',parts:[part]},lead);assert.equal(visit.status,201);
let next=(await call('projects/'+visit.json.id,'GET',undefined,lead)).json;assert.notEqual(next.parts[0].id,first.id);assert.equal(next.parts[0].replaced,null);
assert.equal((await call(`projects/${visit.json.id}/settings`,'PUT',{version:next.project.revision,customer_visible:true},lead)).status,200);
assert.equal((await call('companies','POST',{name:'Synthetic Company A',password:'A123',current_password:pass.team_lead,all_projects:false,projects:[id]},lead)).status,201);
assert.equal((await call('me','GET',undefined,customer)).status,401,'Legacy sessions revoked');
assert.equal((await call('login','POST',{role:'customer',name:'Legacy',password:pass.customer})).status,401);
async function customerLogin(company,password,name='Synthetic visitor'){const r=await call('login','POST',{role:'customer',name,company,password});assert.equal(r.status,200,JSON.stringify(r.json));return {...r.json,cookie:r.cookie};}
const ca=await customerLogin('Synthetic Company A','A123');Object.assign(customer,ca);
assert.equal((await call('projects','GET',undefined,ca)).json.projects.length,1);
assert.equal((await call('projects/'+visit.json.id,'GET',undefined,ca)).status,404,'Same machine on another visit is not granted');
assert.equal((await call('companies','GET',undefined,ca)).status,403);
assert.equal((await call('companies','POST',{name:'Synthetic Company B',password:'B123',current_password:pass.team_lead,all_projects:false,projects:[visit.json.id]},lead)).status,201);
const cb=await customerLogin('Synthetic Company B','B123','Other visitor');
assert.equal((await call('projects/'+id,'GET',undefined,cb)).status,404);
assert.equal((await call(`projects/${id}/notes`,'POST',{date:'2026-11-05',summary:'CUSTOMER SHARED NOTE',customer_visible:true},lead)).status,200);
const cv=(await call('projects/'+id,'GET',undefined,ca)).json;assert.equal(cv.notes.length,1);assert(!JSON.stringify(cv).includes('PRIVATE MEETING'));assert(!('owner' in cv.notes[0]));assert(cv.issues.length>0);assert(cv.issues.every(i=>!('details' in i)&&!('review_note' in i)&&!('severity_reason' in i)));
const pp=(await call('projects/'+id,'GET',undefined,lead)).json.parts.find(p=>p.id===first.id);
assert.equal((await getPhoto(id,'parts',first.id,ca)).status,404,'New photos default internal');
assert.equal((await call(`projects/${id}/parts/${first.id}/image`,'PUT',{version:pp.version,index:0,shared:true},a)).status,403);
assert.equal((await call(`projects/${id}/parts/${first.id}/image`,'PUT',{version:pp.version,index:0,shared:true},lead)).status,200);
assert.equal((await getPhoto(id,'parts',first.id,ca)).status,200);
assert.equal((await call(`projects/${id}/parts/${first.id}`,'PUT',{version:pp.version+1,status:pp.status},lead)).status,200);assert.equal((await getPhoto(id,'parts',first.id,ca)).status,200,'Sharing survives part metadata saves');
let photos=(await call('projects/'+id,'GET',undefined,ca)).json.parts.find(p=>p.id===first.id);assert.equal(photos.image_count,1);assert(!('photo_sharing' in photos));assert(!JSON.stringify(photos).includes('shared_image_keys'));
assert.equal((await call(`projects/${id}/parts/${first.id}/image`,'PUT',{version:pp.version,index:0,shared:false},lead)).status,409);
assert.equal((await call(`projects/${id}/parts/${first.id}/image`,'PUT',{version:pp.version+2,index:0,shared:false},lead)).status,200);
assert.equal((await getPhoto(id,'parts',first.id,ca)).status,404);
let photoIssue=(await call('projects/'+id,'GET',undefined,lead)).json.issues.find(i=>i.image_count);
assert.equal((await call(`projects/${id}/issues/${photoIssue.id}/image`,'PUT',{version:photoIssue.version,index:0,shared:true},lead)).status,400,'Pending issue photos cannot be published');
assert.equal((await call(`projects/${id}/issues/${photoIssue.id}`,'PUT',{...photoIssue,approval:'Approved',customer_visible:false},lead)).status,200);
assert.equal((await call(`projects/${id}/issues/${photoIssue.id}/image`,'PUT',{version:photoIssue.version+1,index:0,shared:true},lead)).status,200);
assert.equal((await getPhoto(id,'issues',photoIssue.id,ca)).status,200,'Photo sharing is independent of unpublished comment');
const latestIssue=(await call('projects/'+id,'GET',undefined,ca)).json.issues.find(i=>i.id===photoIssue.id);assert.equal(latestIssue.customer_summary,'');assert.equal(latestIssue.image_count,1);
await call('presence','POST',{project_id:id,machine:part.machine},lead);await call('presence','POST',{project_id:id},ca);await call('presence','POST',{project_id:visit.json.id},cb);
// A user can be online on the Sites page before selecting a project.
assert.equal((await call('presence','POST',{},a)).status,200);
const pr=(await call('presence','POST',{},lead)).json;assert(pr.team_leads>=1);assert(pr.customers.some(c=>c.company==='Synthetic Company A'));assert(!JSON.stringify(pr).includes('csrf'));assert(!JSON.stringify(pr).includes('token'));
const cp=(await call('presence','POST',{project_id:id},ca)).json;assert(cp.customers.every(c=>c.company!=='Synthetic Company B'));
const ep=(await call('presence','POST',{},a)).json;
assert(pr.counts.team_leads>=1&&pr.counts.engineers>=1&&pr.counts.customers>=2);
assert.deepEqual(cp.counts,pr.counts,'Customer count includes active sessions outside the visible roster');
assert.deepEqual(ep.counts,pr.counts,'Engineer count includes active sessions on the Sites page');
assert(!cp.engineers.some(e=>e.name===a.name),'An engineer without a selected project is counted without exposing their name to customers');
assert(!JSON.stringify(cp).includes(cb.name),'Customer presence does not disclose another company visitor');
const companies=(await call('companies','GET',undefined,lead)).json;assert(!JSON.stringify(companies).includes('A123'));assert(!JSON.stringify(companies).includes('salt'));const companyB=companies.companies.find(c=>c.name==='Synthetic Company B');
assert.equal((await call('companies','PUT',{id:companyB.id,active:false},lead)).status,200);assert.equal((await call('me','GET',undefined,cb)).status,401);
assert.equal((await call('companies','DELETE',{id:companyB.id,confirm:companyB.name},lead)).status,200);

// Project machine management: reversible scope changes, repeat-visit isolation, roles and CAS.
const machineEndpoint=`projects/${id}/machines`;
let machineState=await call(machineEndpoint,'GET',undefined,lead);assert.equal(machineState.status,200);assert(machineState.json.machines.some(m=>m.machine===part.machine&&!m.removed));
assert.equal((await call(machineEndpoint,'GET',undefined,ca)).status,403);assert.equal((await call(machineEndpoint,'GET',undefined,a)).status,403);
const originalParts=(await call('projects/'+id,'GET',undefined,lead)).json.parts.filter(p=>p.machine===part.machine),originalPhotoCount=objects.size;
const managementRevision=machineState.json.version;
const incoming={...part,machine:'SYNTHETIC-ADDED',status:'Done',replaced:99};
assert.equal((await call(machineEndpoint,'POST',{version:managementRevision,parts:[incoming]},a)).status,403);
assert.equal((await call(machineEndpoint,'POST',{version:managementRevision,parts:[{...incoming,order_no:''}]},lead)).status,400);
assert.equal((await call(machineEndpoint,'POST',{version:managementRevision,parts:[incoming]},lead)).status,201);
const addedPart=(await call('projects/'+id,'GET',undefined,lead)).json.parts.find(p=>p.machine==='SYNTHETIC-ADDED');assert(addedPart);assert.equal(addedPart.status,'Not started');assert.equal(addedPart.replaced,null);
assert.equal((await call(machineEndpoint,'POST',{version:managementRevision,parts:[{...incoming,machine:'SYNTHETIC-STALE'}]},lead)).status,409);
machineState=(await call(machineEndpoint,'GET',undefined,lead)).json;
assert.equal((await call(machineEndpoint,'POST',{version:machineState.version,parts:[incoming]},lead)).status,400,'Existing machines cannot be duplicated');
assert.equal((await call('engineers','PUT',{username:a.name,all_projects:false,projects:[visit.json.id],all_machines:false,machines:['SYNTHETIC-ADDED']},lead)).status,400,'Machine belongs to another selected project');
assert.equal((await call('engineers','PUT',{username:a.name,all_projects:false,projects:[id],all_machines:false,machines:[part.machine]},lead)).status,200);
const engineerOptions=(await call('engineers','GET',undefined,lead)).json.projects;assert(engineerOptions.find(p=>p.id===id).machines.includes('SYNTHETIC-ADDED'));assert(!engineerOptions.find(p=>p.id===visit.json.id).machines.includes('SYNTHETIC-ADDED'));
assert.equal((await call(machineEndpoint,'PUT',{version:machineState.version,action:'remove',machine:part.machine,confirm:'WRONG'},lead)).status,400);
assert.equal((await call(machineEndpoint,'PUT',{version:machineState.version,action:'remove',machine:part.machine,confirm:part.machine},ca)).status,403);
assert.equal((await call(machineEndpoint,'PUT',{version:machineState.version,action:'remove',machine:part.machine,confirm:part.machine},lead)).status,200);
const remaining=(await call('projects/'+id,'GET',undefined,ca)).json;assert(!remaining.parts.some(p=>p.machine===part.machine));assert(!remaining.issues.some(i=>originalParts.some(p=>p.id===i.part_id)));assert(!('removed_machines' in remaining.project));
assert.equal((await call('projects/'+id,'GET',undefined,a)).status,404,'Restricted engineer has no active assigned machine');
assert.equal((await getPhoto(id,'parts',first.id,ca)).status,404,'Removed machine evidence is not accessible');
assert.equal(objects.size,originalPhotoCount,'Removal keeps all evidence for restoration');
assert((await call('projects/'+visit.json.id,'GET',undefined,lead)).json.parts.some(p=>p.machine===part.machine),'Same machine in another visit is unchanged');
assert(!(await call('engineers','GET',undefined,lead)).json.projects.find(p=>p.id===id).machines.includes(part.machine));
assert.equal((await call('engineers','PUT',{username:a.name,all_machines:false,machines:[part.machine]},lead)).status,400,'Removed machine cannot receive new access');
machineState=(await call(machineEndpoint,'GET',undefined,lead)).json;assert(machineState.machines.find(m=>m.machine===part.machine).removed);
assert.equal((await call(machineEndpoint,'POST',{version:machineState.version,parts:[part]},lead)).status,400,'Restore preserves history instead of reimporting');
assert.equal((await call(machineEndpoint,'PUT',{version:managementRevision,action:'restore',machine:part.machine,confirm:part.machine},lead)).status,409);
assert.equal((await call(machineEndpoint,'PUT',{version:machineState.version,action:'restore',machine:part.machine,confirm:part.machine},lead)).status,200);
const restored=(await call('projects/'+id,'GET',undefined,lead)).json.parts.filter(p=>p.machine===part.machine);assert.deepEqual(restored,originalParts,'Stable IDs, quantities, photos and history restored unchanged');
assert.equal((await call('projects/'+id,'GET',undefined,a)).status,200,'Restored machine returns assigned access');
assert.equal((await call('engineers','PUT',{username:a.name,all_projects:true,projects:[],all_machines:true,machines:[]},lead)).status,200);
machineState=(await call(machineEndpoint,'GET',undefined,lead)).json;assert.equal((await call(`projects/${id}/lifecycle`,'PUT',{version:machineState.version,status:'Finished',override:{password:pass.team_lead,reason:closeReason}},lead)).status,200);
assert.equal((await call(machineEndpoint,'POST',{version:machineState.version+1,parts:[{...part,machine:'NO-FINISHED-IMPORT'}]},lead)).status,409);
assert.equal((await call(machineEndpoint,'PUT',{version:machineState.version+1,action:'remove',machine:part.machine,confirm:part.machine},lead)).status,409);
assert.equal((await call(`projects/${id}/lifecycle`,'PUT',{version:machineState.version+1,status:'Active'},lead)).status,200);
assert.equal((await call('passwords','PUT',{role:'engineer',password:'Another-Synthetic-Engineer-Password!',current_password:pass.team_lead},customer)).status,403);
assert.equal((await call('passwords','PUT',{role:'engineer',password:pass.customer,current_password:pass.team_lead},lead)).status,400);
assert.equal((await call('passwords','PUT',{role:'engineer',password:'Another-Synthetic-Engineer-Password!',current_password:'wrong'},lead)).status,403);
assert.equal((await call('passwords','PUT',{role:'engineer',password:'Another-Synthetic-Engineer-Password!',current_password:pass.team_lead},lead)).status,200);
assert.equal((await call('me','GET',undefined,a)).status,401);assert.equal((await call('me','GET',undefined,b)).status,401);assert.equal((await call('me','GET',undefined,customer)).status,200);
assert.equal((await call(`projects/${id}/delete`,'PUT',{},lead)).status,200);assert.equal((await call('projects/'+id,'GET',undefined,customer)).status,404);assert.equal((await call('deleted','GET',undefined,lead)).json.projects.length,1);assert.equal((await call(`projects/${id}/restore`,'PUT',{},lead)).status,200);
assert.equal(receipt({ordered:2,replaced:0}),'Short');assert.equal(receipt({ordered:0,replaced:0}),'Matched');assert.equal(receipt({ordered:2,replaced:null}),'Not recorded');assert.equal(receipt({ordered:null,replaced:2}),'Unknown expected');
for(let i=0;i<10;i++)assert.equal((await call('login','POST',{name:'Synthetic test',password:'wrong'},undefined,{'cf-connecting-ip':'192.0.2.99'})).status,401);
assert.equal((await call('login','POST',{name:'Synthetic test',password:'wrong'},undefined,{'cf-connecting-ip':'192.0.2.99'})).status,429);

// Admin-only offline recovery codes. Only hashes persist and codes are single-use.
assert.equal((await call('recovery','GET',undefined,customer)).status,403);
assert.equal((await call('recovery','GET',undefined,lead)).json.remaining,0);
assert.equal((await call('recovery','POST',{current_password:'wrong'},lead)).status,403);
const recovery=await call('recovery','POST',{current_password:pass.team_lead},lead);assert.equal(recovery.status,200);assert.equal(recovery.json.codes.length,8);
for(const row of native.prepare('SELECT code_hash FROM admin_recovery').all())assert(!recovery.json.codes.includes(row.code_hash));
const oldCodes=recovery.json.codes;
const fresh=await call('recovery','POST',{current_password:pass.team_lead},lead);const code=fresh.json.codes[0];assert.equal((await call('recover','POST',{code:oldCodes[0],password:'New-admin-2026'})).status,403);
assert.equal((await call('recover','POST',{code,password:pass.customer})).status,400);
assert.equal((await call('recover','POST',{code,password:'New-admin-2026'})).status,200);
assert.equal((await call('recover','POST',{code,password:'Other-admin-2026'})).status,403);
assert.equal((await call('me','GET',undefined,lead)).status,401);
assert.equal((await call('login','POST',{name:'admin',password:pass.team_lead})).status,401);
const reset=await call('login','POST',{name:'admin',password:'New-admin-2026'});assert.equal(reset.status,200);assert.equal((await call('recovery','GET',undefined,{...reset.json,cookie:reset.cookie})).json.remaining,7);

// Individual credentials and project scope are independent of global machine names.
native.exec('DELETE FROM rate_limits');
const recoveredLead={...reset.json,cookie:reset.cookie};
const scopedProject=await call('projects','POST',{name:'SYNTHETIC SCOPE PROJECT',start:'2026-11-01',end:'2026-11-20',parts:[part]},recoveredLead);assert.equal(scopedProject.status,201);
const account={name:'Personal Engineer',password:'Personal-123',current_password:'New-admin-2026',all_projects:false,projects:[scopedProject.json.id],all_machines:true,machines:[]};
assert.equal((await call('engineers','POST',account,recoveredLead)).status,201);
const personalLogin=await call('login','POST',{name:account.name,password:account.password,role:'engineer'});assert.equal(personalLogin.status,200);const personal={...personalLogin.json,cookie:personalLogin.cookie};
assert.equal((await call('login','POST',{name:account.name,password:pass.engineer,role:'engineer'})).status,401);
assert.equal((await call('projects/'+scopedProject.json.id,'GET',undefined,personal)).status,200);
assert.equal((await call('projects/'+id,'GET',undefined,personal)).status,404);
assert.deepEqual((await call('projects','GET',undefined,personal)).json.projects.map(p=>p.id),[scopedProject.json.id]);
const accounts=(await call('engineers','GET',undefined,recoveredLead)).json;assert(!JSON.stringify(accounts).includes('salt'));assert(!JSON.stringify(accounts).includes('Personal-123'));assert(accounts.users.find(u=>u.name===account.name).has_password);
assert.equal((await call('engineers','PUT',{username:account.name,password:'New-Personal-123',current_password:'New-admin-2026'},recoveredLead)).status,200);
assert.equal((await call('me','GET',undefined,personal)).status,401);
assert.equal((await call('login','POST',{name:account.name,password:account.password,role:'engineer'})).status,401);
assert.equal((await call('login','POST',{name:account.name,password:'New-Personal-123',role:'engineer'})).status,200);
// Legacy receipt values must not count as replacements.
assert.equal(receipt({ordered:2,received:2}),'Not recorded');

// Retrying a save whose acknowledgement was lost must not duplicate writes or audit history.
const retryProject=await call('projects','POST',{name:'SYNTHETIC OFFLINE RETRY',start:'2026-11-01',end:'2026-11-20',parts:[part]},recoveredLead);assert.equal(retryProject.status,201);
let retryView=(await call('projects/'+retryProject.json.id,'GET',undefined,recoveredLead)).json;const retryPart=retryView.parts[0],token=crypto.randomUUID();
const queuedBody={version:retryPart.version,status:'Done',replaced:2,note:'Synthetic offline save',client_mutation:token};
assert.equal((await call(`projects/${retryProject.json.id}/parts/${retryPart.id}`,'PUT',queuedBody,recoveredLead)).status,200);
retryView=(await call('projects/'+retryProject.json.id,'GET',undefined,recoveredLead)).json;const afterRevision=retryView.project.revision,afterVersion=retryView.parts[0].version,auditCount=retryView.audit.length;
const duplicate=await call(`projects/${retryProject.json.id}/parts/${retryPart.id}`,'PUT',queuedBody,recoveredLead);assert.equal(duplicate.status,200);assert.equal(duplicate.json.duplicate,true);
retryView=(await call('projects/'+retryProject.json.id,'GET',undefined,recoveredLead)).json;assert.equal(retryView.project.revision,afterRevision);assert.equal(retryView.parts[0].version,afterVersion);assert.equal(retryView.audit.length,auditCount);
assert.equal((await call(`projects/${retryProject.json.id}/parts/${retryPart.id}`,'PUT',{...queuedBody,client_mutation:crypto.randomUUID()},recoveredLead)).status,409);
assert(reset.json.account_id);
console.log(`PASS: ${count} API requests; role boundaries, private fields, owner/date stamping, quantity checks, optimistic conflicts, password rotation, rate limits and recovery.`);

// Compare five independently specified values per issue in a synthetic report.
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const reportFixture=[
 {machine:'K111111',material:'001111',status:'Open',owner:'Fixture coordinator A',action:'Check local stock'},
 {machine:'K222222',material:'002222',status:'Investigating',owner:'Fixture coordinator B',action:'Review incoming item'},
 {machine:'K333333',material:'003333',status:'Resolved',owner:'Fixture coordinator C',action:'File evidence'}
];
const fixture=await call('projects','POST',{name:'SYNTHETIC QFD REPORT',start:today,end:today,
 parts:reportFixture.map(row=>({...part,machine:row.machine,material:row.material}))},recoveredLead);
assert.equal(fixture.status,201);
const fixturePath='projects/'+fixture.json.id;
const fixtureParts=(await call(fixturePath,'GET',undefined,recoveredLead)).json.parts;
for(const row of reportFixture){
 const source=fixtureParts.find(p=>p.machine===row.machine);
 const saved=await call(fixturePath+'/issues','POST',{part_id:source.id,type:'Damaged',severity:'Medium',status:row.status,
  details:'Synthetic controlled record',severity_reason:'Fixture impact only',resolution:'Synthetic action recorded',
  follow_up:{owner:row.owner,action:row.action,due:today}},recoveredLead);
 assert.equal(saved.status,200,JSON.stringify(saved.json));
}
const fixtureDaily=await call(fixturePath+'/report?mode=daily&start='+today,'GET',undefined,recoveredLead);
assert.equal(fixtureDaily.status,200);
assert.deepEqual(fixtureDaily.json.issues.sort((a,b)=>a.machine.localeCompare(b.machine)).map(row=>
 [row.machine,row.part.material,row.status,row.follow_up.owner,[row.follow_up.action,row.follow_up.due]]),
 reportFixture.map(row=>[row.machine,row.material,row.status,row.owner,[row.action,today]]));
console.log('PASS QFD cutoff report: 15/15 source values for three synthetic issues.');

