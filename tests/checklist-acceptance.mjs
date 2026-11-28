import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildWorkbookBytes} from '../lib/files.mjs';
import {DatabaseSync} from 'node:sqlite';
import {handleApi} from '../lib/server.mjs';
const id=crypto.randomUUID();
import {bangkokDate} from '../lib/work-domain.mjs';
import {buildPrintReport,buildDailyProgressReport} from '../lib/print-report.mjs';

const sqlite=new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON;');
const migrations=new URL('../drizzle/',import.meta.url);
for(const file of readdirSync(migrations).filter(file=>file.endsWith('.sql')).sort()){
 sqlite.exec(readFileSync(new URL(file,migrations),'utf8'));
}
class Statement{
 constructor(sql,args=[]){this.sql=sql;this.args=args;}
 bind(...args){return new Statement(this.sql,args);}
 async all(){return {results:sqlite.prepare(this.sql).all(...this.args)};}
 async first(){return sqlite.prepare(this.sql).get(...this.args)||null;}
 async run(){return this.runSync();}
 runSync(){return {meta:{changes:Number(sqlite.prepare(this.sql).run(...this.args).changes)}};}
}
const binaryObjects=new Map();
const bucket={async put(key,bytes,options={}){binaryObjects.set(key,{bytes:new Uint8Array(bytes),httpMetadata:options.httpMetadata});},async get(key){const o=binaryObjects.get(key);return o?{body:o.bytes,httpMetadata:o.httpMetadata}:null;},async delete(key){binaryObjects.delete(key);}};
const env={BUCKET:bucket,BOOTSTRAP_TOKEN:'qa-fixture-only',DB:{
 prepare:sql=>new Statement(sql),
 async batch(statements){
  sqlite.exec('BEGIN IMMEDIATE');
  try{const result=statements.map(statement=>statement.runSync());sqlite.exec('COMMIT');return result;}
  catch(error){sqlite.exec('ROLLBACK');throw error;}
 }
}};
const origin='https://synthetic-acceptance.test';
let requests=0;
async function call(path,{method='GET',body,session,status=200}={}){
 const headers={origin,...(body instanceof FormData?{}:{'content-type':'application/json'}),...(session?{cookie:session.cookie,'x-csrf-token':session.csrf}:{})};
 const url=new URL('/api/'+path,origin);
 const response=await handleApi(new Request(url,{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)}),env,url.pathname.slice(5).split('/'));
 const data=await response.json();
 requests++;
 assert.equal(response.status,status,method+' '+path+': '+JSON.stringify(data));
 return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
const passwords={team_lead:'qa-local-lead-1',engineer:'qa-local-eng-2',customer:'qa-local-customer-3'};
await call('setup',{method:'POST',body:{setup_token:env.BOOTSTRAP_TOKEN,passwords}});
const login=(role,name)=>call('login',{method:'POST',body:{name,role,password:passwords[role]}});
const lead=await login('team_lead','admin');
for(const name of ['Synthetic outgoing engineer','Synthetic incoming engineer']){
 await call('engineers',{method:'POST',body:{name},session:lead,status:201});
}
const engineer=await login('engineer','Synthetic outgoing engineer');
const incoming=await login('engineer','Synthetic incoming engineer');
const customer=await login('customer','Synthetic customer');
const date=bangkokDate();
const midnight=Date.parse(date+'T00:00:00+07:00');
const previousDate=new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString().slice(0,10);
// Disposable synthetic project and normal HTTPS origin; no fixed-project route.
sqlite.prepare("INSERT INTO projects(id,name,start_date,end_date,status,customer_visible,revision,created_by,updated_by,updated_at,site_id) VALUES(?,?,?,?,'Active',0,1,?,?,?,'legacy')").run(id,'Synthetic seal handoff QA',previousDate,date,'admin','admin',new Date().toISOString());
const project='projects/'+id;
await call(project,{session:customer,status:404});
await call(project+'/settings',{method:'PUT',session:lead,body:{version:1,customer_visible:true}});
const partInput={machine:'K990000',category:'QA',material:'000091',designation:'Synthetic seal',quantity:1,recommended:1,ordered:1,order_no:'QA-ORDER',order_pos:'000010',status:'Not started'};
const part=await call(project+'/parts',{method:'POST',session:engineer,status:201,body:partInput});
const partPath=project+'/parts/'+part.id;
const state=(session,filter='all')=>call(project+'/onsite?filter='+filter,{session});
const revision=async()=> (await call(project+'/revision',{session:lead})).revision;
const mutate=async(session,action,extra={},status=200)=>call(project+'/onsite',{method:'POST',session,status,body:{revision:await revision(),partId:part.id,action,due_date:date,...extra}});
const version=async()=> (await call(partPath,{session:lead})).part.version;
const closeout=async status=>call(project+'/lifecycle',{method:'PUT',session:lead,status,body:{version:await revision(),status:'Finished'}});
assert.equal((await call(project,{session:lead})).project.workflow_enabled,1);
const beforeRead=sqlite.prepare('SELECT total_changes() AS n').get().n;
assert.equal((await state(lead)).enabled,true);
assert.equal(sqlite.prepare('SELECT total_changes() AS n').get().n,beforeRead,'GET onsite is read only');
await call(project+'/onsite',{method:'POST',session:engineer,status:403,body:{revision:await revision(),action:'enable'}});
await call(project+'/onsite',{method:'POST',session:customer,status:403,body:{revision:await revision(),action:'enable'}});
await call(project+'/onsite',{method:'POST',session:lead,status:409,body:{revision:0,action:'enable'}});
await call(project+'/onsite',{method:'POST',session:lead,body:{revision:await revision(),action:'enable'}});
assert.equal((await state(lead)).enabled,true);
await call(project+'/settings',{method:'PUT',session:lead,status:409,body:{version:await revision(),workflow_enabled:false}});
await closeout(409); // No flow row exists yet: enabled projects cannot bypass the gate.
assert.equal((await state(engineer)).rows[0].installed,null);
await call(partPath,{method:'PUT',session:engineer,status:400,body:{version:await version(),status:'Blocked',replaced:0}});
const blockedVersion=await version();
await call(partPath,{method:'PUT',session:engineer,body:{version:blockedVersion,status:'Blocked',replaced:0,replacement_reason:'Other',replacement_comment:'Synthetic seal found damaged'}});
await call(partPath,{method:'PUT',session:incoming,status:409,body:{version:blockedVersion,status:'Done',replaced:1}});
const blocked=(await state(lead)).rows[0];
assert.equal(blocked.installed,0);
assert.equal(blocked.state,'triage');
await closeout(409);
const issue=await call(project+'/issues',{method:'POST',session:engineer,body:{part_id:part.id,type:'Quality / warranty',severity:'High',severity_reason:'QA interruption',status:'Open',details:'SYNTHETIC PRIVATE ENGINEERING MARKER'}});
const issuePath=project+'/issues/'+issue.id;
const leadIssue=async()=> (await call(project+'?view=issues',{session:lead})).issues.find(item=>item.id===issue.id);
const engineerIssue=async()=> (await call(project+'?view=issues',{session:engineer})).issues.find(item=>item.id===issue.id);
assert.equal((await state(lead)).rows[0].state,'issue-review');
const route={owner:engineer.name,note:'Collect one replacement seal',quantity:1};
await mutate(lead,'request',route,400);
await call(issuePath,{method:'PUT',session:lead,body:{...await leadIssue(),approval:'Changes requested',review_note:'Please provide damage details'}});
assert.equal((await state(engineer)).rows[0].state,'issue-revise');
assert.equal((await state(engineer,'mine')).rows[0]?.state,'issue-revise','Changes requested returns to the submitting account');
assert.equal((await state(engineer)).rows[0].next,engineer.name);
await call(issuePath,{method:'PUT',session:engineer,body:{...await engineerIssue(),details:'SYNTHETIC PRIVATE ENGINEERING MARKER · confirmed torn seal'}});
assert.equal((await state(lead)).rows[0].state,'issue-review');
const follow={owner:'Service team',action:'Confirm installed seal',due:date};
await call(issuePath,{method:'PUT',session:lead,body:{...await leadIssue(),approval:'Approved',customer_visible:true,customer_summary:'Damaged seal awaiting replacement',follow_up:follow}});
await mutate(lead,'request',route);
const pending=(await state(customer,'mine')).rows[0];
assert.equal(pending.state,'delivery');
assert.equal(pending.next,'Customer');
assert.equal(pending.note,'');
await mutate(customer,'deliver',{quantity:1});
const resumed=(await state(engineer)).rows[0];
assert.equal(resumed.state,'resume');
assert.equal(resumed.installed,0);
assert.equal(resumed.delivered,1);
assert.equal(resumed.next.toLowerCase(),engineer.name.toLowerCase());
console.log('PASS CF-01 blank vs zero, required variance reason, stale save, triage, approval/send-back/resubmit, gated due request, delivery and separate installation.');
await mutate(incoming,'handoff',{owner:incoming.name,note:'Forbidden self-takeover by another authorized engineer'},403);
await mutate(engineer,'handoff',{owner:incoming.name,note:'SYNTHETIC PRIVATE HANDOFF MARKER'});
await mutate(engineer,'handoff',{owner:engineer.name,note:'Do not overwrite an unaccepted handoff'},403);
assert.equal((await state(incoming,'mine')).rows[0].state,'handoff');
await mutate(incoming,'accept');
assert.equal((await state(incoming)).rows[0].next.toLowerCase(),incoming.name.toLowerCase());
await closeout(409);
await call(partPath,{method:'PUT',session:incoming,body:{version:await version(),status:'Done',replaced:1}});
await closeout(409);
await call(issuePath,{method:'PUT',session:lead,body:{...await leadIssue(),status:'Resolved',resolution:'Verified installation',approval:'Approved',customer_visible:true,customer_summary:'Replacement seal installed',follow_up:follow}});
await closeout(200);
const finished=await call(project+'/report?mode=latest',{session:customer});
assert.equal(finished.project.status,'Finished');
assert.equal(finished.parts[0].replaced,1);
const printed=buildPrintReport(finished,{customer:true,origin}).html;
assert(printed.includes('Replacement seal installed'));
assert(!printed.includes('SYNTHETIC PRIVATE'));
const daily=await call(project+'/report?mode=daily&start='+date,{session:customer});
const dailyPrint=buildDailyProgressReport(daily,{customer:true,origin}).html;
assert.equal(daily.issues[0].part.order_pos,'000010');
assert.deepEqual(daily.issues[0].follow_up,follow);
assert(!dailyPrint.includes('SYNTHETIC PRIVATE'));
console.log('PASS CF-02 assigned shift acceptance, closeout gates, exact installed quantity, source order position and published latest/daily report; private markers absent.');
await call(project+'/lifecycle',{method:'PUT',session:lead,body:{version:await revision(),status:'Active'}});
const carryoverPart=await call(project+'/parts',{method:'POST',session:engineer,status:201,body:{...partInput,material:'000092',designation:'Synthetic carryover seal'}});
await mutate(lead,'carryover',{partId:carryoverPart.id,owner:incoming.name,note:'Missing follow-up date must not close',permitted:true,due_date:''},400);
await mutate(lead,'carryover',{partId:carryoverPart.id,owner:incoming.name,note:'Invalid calendar day must not close',permitted:true,due_date:'2026-02-31'},400);
await closeout(409);
await mutate(lead,'carryover',{partId:carryoverPart.id,owner:incoming.name,note:'Agreed carryover for the next visit',permitted:true});
await closeout(200);
const leadCarryover=(await call(project+'/report?mode=latest',{session:lead})).onsiteCarryover.find(row=>row.material==='000092');
const customerCarryover=(await call(project+'/report?mode=latest',{session:customer})).onsiteCarryover.find(row=>row.material==='000092');
assert.equal(leadCarryover.owner.toLowerCase(),incoming.name.toLowerCase());
assert.equal(customerCarryover.owner,'Service team','Customer report must mirror queue carryover owner masking');
assert.equal(customerCarryover.due,date,'Permitted carryover includes its follow-up date');
const carryoverReport=buildPrintReport(await call(project+'/report?mode=latest',{session:customer}),{customer:true,origin}).html;
assert(carryoverReport.includes('Agreed carryover for the next visit'),'Printed handover includes permitted follow-up');
assert(carryoverReport.includes(date),'Printed carryover has the agreed due date');
assert(!carryoverReport.toLowerCase().includes(incoming.name.toLowerCase()),'Customer printout masks the internal assignee');
console.log('PASS approved finished carryover preserves internal assignee and masks Customer report owner.');
const cutoffPath=project+'/report?mode=daily&start='+previousDate;
const snapshotRecord=sqlite.prepare("SELECT seq,recorded_at FROM record_history WHERE project_id=? AND kind='issues' AND entity_id=? ORDER BY seq DESC LIMIT 1").get(id,issue.id);
const updateRecordedAt=sqlite.prepare('UPDATE record_history SET recorded_at=? WHERE seq=?');
sqlite.prepare('UPDATE history_coverage SET started_at=? WHERE id=1').run(new Date(midnight-86400000).toISOString());
updateRecordedAt.run(new Date(midnight-1).toISOString(),snapshotRecord.seq);
assert.equal((await call(cutoffPath,{session:customer})).issues[0].summary,'Replacement seal installed');
updateRecordedAt.run(new Date(midnight).toISOString(),snapshotRecord.seq);
assert.equal((await call(cutoffPath,{session:customer})).issues.length,0,'Bangkok next-day midnight belongs outside the previous date');
updateRecordedAt.run(new Date(midnight-1).toISOString(),snapshotRecord.seq);
await call(project+'/lifecycle',{method:'PUT',session:lead,body:{version:await revision(),status:'Active'}});
await call(issuePath,{method:'PUT',session:lead,body:{...await leadIssue(),approval:'Approved',customer_visible:false}});
assert.equal((await call(cutoffPath,{session:customer})).issues.length,0,'Unpublishing an issue removes it from preceding Daily cuts for Customer');
assert.equal((await call(cutoffPath,{session:lead})).issues[0].status,'Resolved');
await call(project+'/settings',{method:'PUT',session:lead,body:{version:await revision(),customer_visible:false}});
await call(cutoffPath,{session:customer,status:404});
console.log('PASS Bangkok midnight boundary, historical issue publication revocation, and project share revocation.');






// A second project verifies ordinary project creation and account-bound handoffs.
const second=await call('projects',{method:'POST',session:lead,status:201,body:{name:'Synthetic second authorized project',start:previousDate,end:date,parts:[{...partInput,ordered:3,quantity:3,recommended:3}]}});
const secondPath='projects/'+second.id;
await call(secondPath+'/onsite',{method:'POST',session:lead,body:{revision:1,action:'enable'}});
let secondData=await call(secondPath,{session:lead});
const secondPart=secondData.parts[0];
const secondRevision=async()=> (await call(secondPath+'/revision',{session:lead})).revision;
const secondMutation=async(session,action,extra={},status=200)=>call(secondPath+'/onsite',{method:'POST',session,status,body:{revision:await secondRevision(),partId:secondPart.id,action,due_date:date,...extra}});
await call(secondPath+'/settings',{method:'PUT',session:lead,body:{version:await secondRevision(),customer_visible:true}});
// Optional display labels must never become authority. Both accounts intentionally share one label.
const roster=(await call(secondPath+'/onsite?assigneesFor='+secondPart.id,{session:engineer})).assignees;
assert(!roster.some(user=>user.id===engineer.name.toLowerCase()),'Engineer recipient list excludes own account');
const beforeSelfHandoff=await secondRevision();
await secondMutation(engineer,'handoff',{owner:engineer.name.toUpperCase(),note:'Self transfer must be rejected'},400);
const compatibilityName=engineer.name.replace(/[A-Za-z]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0));
await secondMutation(engineer,'handoff',{owner:compatibilityName,note:'Unicode-normalized self transfer must also be rejected'},400);
assert.equal(await secondRevision(),beforeSelfHandoff,'Rejected self-handover does not change project revision');
await secondMutation(customer,'handoff',{owner:incoming.name,note:'Customer cannot send a handover'},403);
await secondMutation(lead,'handoff',{owner:engineer.name,note:'Lead may route work to an actual engineer'});
await secondMutation(engineer,'accept');
sqlite.exec('ALTER TABLE engineer_users ADD COLUMN display_name TEXT');
sqlite.prepare('UPDATE engineer_users SET display_name=?').run('Duplicate engineer label');
await secondMutation(engineer,'handoff',{owner:incoming.name,note:'Verify seal after shift'});
let receiver=(await call(secondPath+'/onsite?filter=mine',{session:incoming})).rows;
assert.equal(receiver.length,1,'The intended account sees its handoff even when its display label is shared');
assert.equal(receiver[0].assignedToMe,true);
assert.equal(receiver[0].canAccept,true);
const wrong=(await call(secondPath+'/onsite?filter=all',{session:engineer})).rows[0];
assert.equal(wrong.canAccept,false,'A matching display label is not authority');
await secondMutation(engineer,'accept',{},403);
await secondMutation(incoming,'accept');
assert.equal((await call(secondPath+'/onsite?filter=mine',{session:incoming})).rows[0].assignedToMe,true);
console.log('PASS second project on HTTPS, duplicate display labels and account-bound recipient acceptance.');

await secondMutation(lead,'request',{owner:incoming.name,note:'Please supply three replacement seals',quantity:3});
await secondMutation(customer,'deliver',{quantity:4},400);
await secondMutation(customer,'deliver',{quantity:0.5},400);
const staleRevision=await secondRevision();
await secondMutation(customer,'deliver',{quantity:1});
assert.equal((await call(secondPath+'/onsite?filter=mine',{session:customer})).rows[0].state,'delivery','Partial delivery keeps remaining quantity actionable for Customer');
assert.equal((await call(secondPath+'/onsite?filter=mine',{session:incoming})).rows[0].state,'resume','Engineer can verify the received partial delivery');
await call(secondPath+'/onsite',{method:'POST',session:customer,status:409,body:{revision:staleRevision,partId:secondPart.id,action:'deliver',quantity:1}});
await secondMutation(customer,'deliver',{quantity:2});
const fullyDelivered=(await call(secondPath+'/onsite?filter=all',{session:incoming})).rows[0];
assert.equal(fullyDelivered.delivered,3);
assert.equal(fullyDelivered.installed,null,'Delivery never writes an installation quantity');
assert.equal((await call(secondPath+'/onsite?filter=mine',{session:customer})).rows.length,0);
await secondMutation(customer,'deliver',{quantity:1},400);
await secondMutation(lead,'handoff',{owner:incoming.name,note:'Follow up scope revocation'});
await call('engineers',{method:'PUT',session:lead,body:{username:incoming.name,all_projects:false,projects:[id],all_machines:true,machines:[]}});
await call(secondPath+'/onsite?filter=all',{session:incoming,status:404});
await secondMutation(incoming,'accept',{},404);
await secondMutation(lead,'assign',{owner:incoming.name,note:'Not accessible'},400);
await call('engineers',{method:'PUT',session:lead,body:{username:incoming.name,all_projects:true,projects:[],all_machines:false,machines:['SOME-OTHER-MACHINE']} ,status:400});
await call('engineers',{method:'PUT',session:lead,body:{username:incoming.name,all_projects:true,projects:[],all_machines:true,machines:[]}});
// Recreating a username creates a new principal; it cannot inherit an old handoff.
await call('engineers',{method:'DELETE',session:lead,body:{username:incoming.name,confirm:incoming.name}});
await call('engineers',{method:'POST',session:lead,status:201,body:{name:incoming.name}});
const recreated=await login('engineer',incoming.name);
await secondMutation(recreated,'accept',{},403);
await secondMutation(lead,'assign',{owner:recreated.name,note:'Lead explicitly reassigns to the recreated account'});
assert.equal((await call(secondPath+'/onsite?filter=mine',{session:recreated})).rows[0].assignedToMe,true);
console.log('PASS partial deliveries remain actionable, stale CAS, no delivery/install conflation, revoked project scope, and recreated-account isolation.');

// A-D: source bytes, contextual files, task/report values, role scope and visit retrieval.
async function binary(path,session,status=200){
 const response=await handleApi(new Request(origin+'/api/'+path,{headers:{origin,...(session?{cookie:session.cookie}:{})}}),env,path.split('?')[0].split('/'));
 requests++;assert.equal(response.status,status,path);return response;
}
const workbook=buildWorkbookBytes([{name:'Synthetic ordered parts',rows:[['Material','Order','Position','Quantity'],['000091','QA-ORDER','000010',3]]}]);
const backupForm=new FormData();backupForm.set('machine',partInput.machine);backupForm.set('file',new Blob([workbook],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'Synthetic K990000.xlsx');
const backup=await call(secondPath+'/backups',{method:'POST',session:lead,status:201,body:backupForm});
const backupMeta=(await call(secondPath+'/backups',{session:lead})).files[0];
assert.equal(backupMeta.machine,'K990000');assert.equal(backupMeta.size,workbook.byteLength);assert.equal(backupMeta.id,backup.id);
assert.deepEqual(new Uint8Array(await (await binary(secondPath+'/backups/'+backup.id,lead)).arrayBuffer()),workbook,'Stored original bytes are unchanged');
await call(secondPath+'/backups',{session:customer,status:403});
const pdf=new TextEncoder().encode('%PDF-1.4\nSynthetic issue context only\n%%EOF');
const fileForm=new FormData();fileForm.set('checklist_item_id',secondPart.id);fileForm.set('file',new Blob([pdf],{type:'application/pdf'}),'Synthetic related.pdf');
const attachment=await call(secondPath+'/attachments',{method:'POST',session:recreated,status:201,body:fileForm});
await binary(secondPath+'/attachments/'+attachment.id+'/download',customer,404);
await call(secondPath+'/attachments/'+attachment.id,{method:'PUT',session:customer,status:403,body:{customer_visible:true}});
await call(secondPath+'/attachments/'+attachment.id,{method:'PUT',session:lead,body:{customer_visible:true}});
const download=await binary(secondPath+'/attachments/'+attachment.id+'/download',customer);
assert.equal(download.headers.get('cache-control'),'private, no-store');assert.equal(download.headers.get('content-type'),'application/pdf');
assert.deepEqual(new Uint8Array(await download.arrayBuffer()),pdf);
const visibleFile=(await call(secondPath+'/attachments',{session:customer})).attachments[0];assert.equal(visibleFile.checklist_item_id,secondPart.id);assert(!('object_key' in visibleFile));assert(!('uploaded_by' in visibleFile));
await call(secondPath+'/attachments/'+attachment.id,{method:'PUT',session:lead,body:{customer_visible:false}});
await binary(secondPath+'/attachments/'+attachment.id+'/download',customer,404);
const task=await call(secondPath+'/work/tasks',{method:'POST',session:lead,status:201,body:{machine:partInput.machine,title:'Synthetic inspection',start_date:previousDate,planned_days:2}});
await call(secondPath+'/work/tasks/'+task.id+'/progress',{method:'POST',session:recreated,body:{version:1,progress:25,date:date}});
const taskWork=await call(secondPath+'/work?date='+date,{session:customer});
assert.equal(taskWork.tasks[0].metrics.plannedPercent,100);assert.equal(taskWork.tasks[0].progress,25);
await call(secondPath+'/notes',{method:'POST',session:lead,body:{date:date,summary:'INTERNAL MEETING SYNTHETIC',decisions:'Synthetic next inspection',action:'Review source order'}});
const leadNotes=(await call(secondPath,{session:lead})).notes;assert(leadNotes.some(n=>n.summary==='INTERNAL MEETING SYNTHETIC'));
assert(!JSON.stringify(await call(secondPath,{session:customer})).includes('INTERNAL MEETING SYNTHETIC'));
await call(secondPath+'/parts',{method:'POST',session:lead,status:201,body:{...partInput,machine:'K990001',material:'000093'}});
await call('engineers',{method:'PUT',session:lead,body:{username:recreated.name,all_machines:false,machines:['K990001']}});
const scopedRows=await call(secondPath+'/onsite?filter=all',{session:recreated});assert(scopedRows.rows.every(r=>r.machine==='K990001'));
await secondMutation(recreated,'handoff',{owner:engineer.name,note:'Forbidden after machine access revoked'},404);
await binary(secondPath+'/attachments/'+attachment.id+'/download',recreated,404);
await call(secondPath+'/backups',{session:recreated,status:403});
assert.equal((await call(project+'/report?mode=latest',{session:lead})).project.name,'Synthetic seal handoff QA');
await call(project+'/report?mode=latest',{session:customer,status:404});
console.log('PASS A-D source-byte roundtrip, private/shared/revoked contextual PDF, exact task plan/actual, saved internal notes, machine-scope revocation and visit isolation.');

const legacy=await call('projects',{method:'POST',session:lead,status:201,body:{name:'Synthetic legacy closeout policy',start:previousDate,end:date,parts:[partInput]}});
const legacyPath='projects/'+legacy.id;
const legacyRevision=async()=> (await call(legacyPath+'/revision',{session:lead})).revision;
assert.equal((await call(legacyPath,{session:lead})).project.workflow_enabled,1);
await call(legacyPath+'/lifecycle',{method:'PUT',session:lead,status:409,body:{version:await legacyRevision(),status:'Finished'}});
await call(legacyPath+'/lifecycle',{method:'PUT',session:lead,body:{version:await legacyRevision(),status:'Finished',override:{password:passwords.team_lead,reason:'Synthetic exception to verify finished projects cannot bypass workflow safeguards.'}}});
await call(legacyPath+'/onsite',{method:'POST',session:lead,status:409,body:{revision:await legacyRevision(),action:'enable'}});
await call(legacyPath+'/settings',{method:'PUT',session:lead,status:409,body:{version:await legacyRevision(),workflow_enabled:true}});
await call(legacyPath+'/lifecycle',{method:'PUT',session:lead,body:{version:await legacyRevision(),status:'Active'}});
await call(legacyPath+'/settings',{method:'PUT',session:lead,body:{version:await legacyRevision(),workflow_enabled:true}});
assert.equal((await call('projects/'+legacy.id,{session:lead})).project.workflow_enabled,1);
await call(legacyPath+'/lifecycle',{method:'PUT',session:lead,status:409,body:{version:await legacyRevision(),status:'Finished'}});
const enabledNew=await call('projects',{method:'POST',session:lead,status:201,body:{name:'Synthetic new guided project',start:previousDate,end:date,workflow_enabled:true,parts:[partInput]}});
assert.equal((await call('projects/'+enabledNew.id,{session:lead})).project.workflow_enabled,1);
const emptyId=crypto.randomUUID();
sqlite.prepare("INSERT INTO projects(id,name,start_date,end_date,status,customer_visible,revision,created_by,updated_by,updated_at,site_id,workflow_enabled) VALUES(?,?,?,?,'Active',0,1,?,?,?,'legacy',1)").run(emptyId,'Synthetic empty project',previousDate,date,'admin','admin',new Date().toISOString());
await call('projects/'+emptyId+'/lifecycle',{method:'PUT',session:lead,status:409,body:{version:1,status:'Finished'}});
console.log('PASS mandatory guided workflow when omitted, no finished-project enable bypass, new-project flag and empty-project closeout rejection.');
console.log('Independent synthetic in-memory handler run: '+requests+' calls. Browser and field usability are separate.');

// Traceability is a coverage index, never a replacement for original stakeholder acceptance.
const groupDefinitions={
 A:{name:'Source/import traceability',result:'passed API source-byte roundtrip; parser companion suite required',companion:['tools/test-import-portable.mjs']},
 B:{name:'Role/site/project/machine authorization',result:'passed synthetic API checks',companion:['tests/api.mjs','tests/sites-history.mjs','tests/access.mjs']},
 C:{name:'Plans/status/history/cutoff/report correctness',result:'passed synthetic API checks',companion:['tests/work-planning.mjs','tests/print-report.mjs','tests/report.mjs']},
 D:{name:'Contextual files/publication/privacy',result:'passed synthetic API checks',companion:['tests/performance-attachments.mjs','tests/report-photos.mjs']},
 E:{name:'CF-01/CF-02 identity/concurrency/closeout',result:'passed synthetic API checks',companion:['tests/offline.mjs']},
 F:{name:'Browser traversal/form retention/accessibility',result:'not executed by this API script; require separate browser run',companion:[]}
};
const mapping={
 TL:['AB','A','A','AD','B','B','C','CE','C','CF','E','CE','E','CE','E','C','D','C','C','C','CE','C','C','C'],
 EN:['BE','CF','AF','AF','A','E','E','E','EF','CE','C','C','D','DE','DE','AE','EF','EF','E','EF','BD','C'],
 CU:['B','C','C','C','CF','CE','CF','D','EF','C','EF','C','CF','CE']
};
const humanJudgments={
 'TL-Q01':'Confirm real site/project/machine/time scope',
 'TL-Q02':'Lead checks whether the real source workbook is correct',
 'TL-Q03':'Confirm real source-material/order/quantity agreement',
 'TL-Q04':'Confirm retained source is the actual agreed source',
 'TL-Q17':'Lead reviews customer publication appropriateness',
 'TL-Q22':'Team uses history during real stock review',
 'TL-Q23':'Lead chooses next inspection points from recurring issues',
 'TL-Q24':'Lead explains and agrees next-cycle replanning decisions',
 'EN-Q04':'Engineer identifies the right physical machine and source row',
 'EN-Q05':'Engineer uses catalogue information appropriately when needed',
 'EN-Q15':'Lead confirms impact details support a real decision',
 'CU-Q05':'Customer explains cumulative results through the cutoff',
 'CU-Q07':'Customer explains impact and chooses next action',
 'CU-Q09':'Customer chooses an appropriate response to the request',
 'CU-Q11':'Customer distinguishes own actions from Service-team work',
 'CU-Q13':'Customer finds information for meeting/internal forwarding'
};
const traceability=Object.entries(mapping).flatMap(([role,groups])=>groups.map((group,index)=>{
 const requirement=role+'-Q'+String(index+1).padStart(2,'0');
 return {requirement,technicalGroups:[...group],browserRequired:group.includes('F'),stakeholderAcceptance:'not reassessed by automated API run',humanConfirmation:humanJudgments[requirement]||'Original field/SOP acceptance remains unchanged; this run verifies synthetic technical behavior only'};
}));
assert.equal(traceability.length,60);assert.equal(new Set(traceability.map(r=>r.requirement)).size,60);
const evidence={schema:1,executedAt:new Date().toISOString(),environment:'Disposable in-memory SQLite plus in-memory file bucket; synthetic accounts/data; normal HTTPS origin',script:'tests/checklist-acceptance.mjs',apiCalls:requests,apiRun:'passed',productionWrites:0,humanUAT:'not performed',groups:groupDefinitions,traceability};
mkdirSync('.sites-runtime',{recursive:true});writeFileSync('.sites-runtime/checklist-acceptance.json',JSON.stringify(evidence,null,2));
console.log('Traceability index: 60 original requirement IDs; F/browser and all original human acceptance remain separate.');
