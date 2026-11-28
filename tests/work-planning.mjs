import {partData} from '../lib/domain.mjs';
import {buildFinalReport} from '../lib/report.mjs';import {buildPrintReport} from '../lib/print-report.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import {handleApi} from '../lib/server.mjs';import {taskMetrics,weightedProgress} from '../lib/work-domain.mjs';
const native=new DatabaseSync(':memory:');native.exec('PRAGMA foreign_keys=ON');for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())native.exec(fs.readFileSync('drizzle/'+file,'utf8'));
class Statement{constructor(sql,args=[]){this.sql=sql;this.args=args;}bind(...args){return new Statement(this.sql,args);}async all(){return {results:native.prepare(this.sql).all(...this.args)};}async first(){return native.prepare(this.sql).get(...this.args)||null;}_run(){return {meta:{changes:Number(native.prepare(this.sql).run(...this.args).changes)}};}async run(){return this._run();}}
const db={prepare:sql=>new Statement(sql),batch:async rows=>{native.exec('BEGIN IMMEDIATE');try{const r=rows.map(s=>s._run());native.exec('COMMIT');return r;}catch(e){native.exec('ROLLBACK');throw e;}}},objects=new Map(),env={DB:db,BOOTSTRAP_TOKEN:'work-tests-only',BUCKET:{put:async(k,b)=>objects.set(k,b),get:async k=>objects.has(k)?{body:objects.get(k)}:null,delete:async k=>objects.delete(k)}};
const origin='https://work.test';let requests=0;
async function response(path,method='GET',value,who){requests++;return handleApi(new Request(origin+'/api/'+path,{method,headers:{origin,...(value instanceof FormData?{}:{'content-type':'application/json'}),...(who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{})},...(value===undefined?{}:{body:value instanceof FormData?value:JSON.stringify(value)})}),env,path.split('?')[0].split('/'));}
async function call(...args){const r=await response(...args);return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
const pass={team_lead:'work-lead',engineer:'work-engineer',customer:'work-customer'};await call('setup','POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords:pass});
async function login(role,name,company,password=pass[role]){const r=await call('login','POST',{role,name,company,password});assert.equal(r.status,200,JSON.stringify(r.data));return {...r.data,cookie:r.cookie};}
const lead=await login('team_lead','admin'),customer=await login('customer','Legacy customer');
async function site(name){const r=await call('sites','POST',{name},lead);assert.equal(r.status,201);return r.data.id;}
const sid=await site('Synthetic site'),sid2=await site('Other site'),empty=await site('Empty site');
const emptyRow=(await call('sites','GET',undefined,lead)).data.sites.find(s=>s.id===empty);assert.equal((await call('sites/'+empty,'DELETE',{confirm:'Empty site',version:emptyRow.version},lead)).status,200);assert(!(await call('sites','GET',undefined,lead)).data.sites.some(s=>s.id===empty));assert.equal((await call(`sites/${empty}/restore`,'PUT',{},lead)).status,200);
const base={machine:'K123456',category:'Synthetic',material:'000123',designation:'Test seal',quantity:2,recommended:2,ordered:2,order_no:'TEST-ORDER',order_pos:'10',status:'Not started'};
async function project(site_id,name){const r=await call('projects','POST',{site_id,name,start:'2026-11-01',end:'2026-11-30',parts:[base,{...base,machine:'K654321',material:'000124'}]},lead);assert.equal(r.status,201);return r.data.id;}
const pid=await project(sid,'Work plan tests'),other=await project(sid2,'Other work');let full=(await call('projects/'+pid,'GET',undefined,lead)).data;await call(`projects/${pid}/settings`,'PUT',{version:full.project.revision,customer_visible:true},lead);
assert.equal((await call('sites/'+sid,'DELETE',{confirm:'Synthetic site',version:1},lead)).status,409);
for(const name of ['Worker One','Worker Two'])assert.equal((await call('engineers','POST',{name,all_sites:false,sites:[sid],all_projects:true,projects:[],all_machines:false,machines:['K123456']},lead)).status,201);
const a=await login('engineer','Worker One'),b=await login('engineer','Worker Two');
const technology=(await call('machine-types','GET',undefined,lead)).data.types.find(t=>t.name==='FU');
assert.equal((await call('engineers','PUT',{username:'Worker One',technology_id:technology.id},lead)).status,200);
assert.equal((await call('engineers','PUT',{username:'Worker One',technology_id:'unknown-technology'},lead)).status,400);
assert.equal((await call('engineers','GET',undefined,lead)).data.users.find(u=>u.name==='Worker One').technology_id,technology.id);
assert.equal((await call(`projects/${pid}/report?mode=latest&format=xlsx`,'GET',undefined,a)).status,409);
assert.equal((await call(`projects/${pid}/report?mode=latest`,'GET',undefined,a)).status,200);
assert.equal((await call('projects/'+other,'GET',undefined,a)).status,404);assert.equal((await call(`sites/${sid2}/machines`,'GET',undefined,a)).status,404);
assert.equal((await call('engineers','PUT',{username:'Worker One',all_sites:false,sites:[sid2],all_projects:false,projects:[pid],all_machines:true},lead)).status,400);
const tid=(await call(`projects/${pid}/work/tasks`,'POST',{machine:'K123456',title:'A: inspect pump',start_date:'2026-11-01',planned_days:4},a)).data.id;assert(tid);
assert.equal((await call(`projects/${pid}/work/tasks`,'POST',{machine:'K654321',title:'Forbidden',start_date:'2026-11-01',planned_days:4},a)).status,404);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}`,'PUT',{version:1,title:'Stolen',planned_days:4,start_date:'2026-11-01'},b)).status,403);
const anotherEngineer=(await call(`projects/${pid}/work?date=2026-11-01`,'GET',undefined,b)).data.tasks.find(t=>t.id===tid);
assert.equal(anotherEngineer.can_edit,false);
assert.equal(anotherEngineer.can_record_progress,true);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:1,progress:25,date:'2026-11-01'},customer)).status,403);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:1,progress:25,date:'2026-11-01'},b)).status,200);
let work=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-01`,'GET',undefined,a)).data;assert.equal(work.score.earnedPoints,1);assert.equal(work.score.totalPoints,4);assert.equal(work.tasks[0].metrics.plannedPercent,25);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:1,progress:50,date:'2026-11-02'},a)).status,409);assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:2,progress:101,date:'2026-11-02'},a)).status,400);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}`,'PUT',{version:2,title:'A: inspect pump',start_date:'2026-11-01',planned_days:5},a)).status,200);
work=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-01`,'GET',undefined,a)).data;assert.equal(work.tasks[0].plan_changes,1);assert.equal(work.tasks[0].baseline_days,4);assert.equal(work.plan_history.length,1);assert.equal(work.score.earnedPoints,1.25,'no edit penalty');
assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:3,progress:100,date:'2026-11-07'},a)).status,200);
work=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-07`,'GET',undefined,a)).data;assert.equal(work.tasks[0].metrics.lateDays,2);assert(work.tasks[0].metrics.actualWidth>work.tasks[0].metrics.planWidth);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:4,progress:80,date:'2026-11-02'},a)).status,409);
const entry=(await call(`projects/${pid}/work/entries`,'PUT',{machine:'K123456',date:'2026-11-07',internal_comment:'PRIVATE DAILY DETAILS',external_comment:'Shared work update'},a)).data.id;assert(entry);
work=(await call(`projects/${pid}/work?date=2026-11-07`,'GET',undefined,customer)).data;assert(!JSON.stringify(work).includes('PRIVATE DAILY'));assert.equal(work.entries[0].external_comment,'Shared work update');assert(!('owner_key' in work.tasks[0]));assert.deepEqual(work.plan_history,[]);
const png=new Uint8Array([137,80,78,71,13,10,26,10]);const form=new FormData();form.set('file',new Blob([png],{type:'image/png'}),'synthetic.png');const ph=(await call(`projects/${pid}/work/entries/${entry}/photos`,'POST',form,a)).data.id;assert(ph);assert.equal((await response(`projects/${pid}/work/photos/${ph}`,'GET',undefined,customer)).status,404);assert.equal((await call(`projects/${pid}/work/photos/${ph}`,'PUT',{customer_visible:true},b)).status,403);assert.equal((await call(`projects/${pid}/work/photos/${ph}`,'PUT',{customer_visible:true},a)).status,200);assert.equal((await response(`projects/${pid}/work/photos/${ph}`,'GET',undefined,customer)).status,200);

assert.equal((await call(`projects/${pid}/work/photos/${ph}`,'DELETE',{},b)).status,403);
assert.equal((await call(`projects/${pid}/work/photos/${ph}`,'DELETE',{},customer)).status,403);
assert.equal((await call(`projects/${pid}/work/photos/${ph}`,'DELETE',{},a)).status,200);
assert.equal((await response(`projects/${pid}/work/photos/${ph}`,'GET',undefined,customer)).status,404);
let deletedPhotos=(await call(`projects/${pid}/work?date=2026-11-07`,'GET',undefined,a)).data.entries[0];assert.equal(deletedPhotos.photos.length,0);assert.equal(deletedPhotos.deleted_photos.length,1);assert(objects.has('work-notes/'+pid+'/'+ph),'deletion retains the object for restore');
assert.equal((await call(`projects/${pid}/work/photos/${ph}/restore`,'PUT',{},a)).status,200);
assert.equal((await response(`projects/${pid}/work/photos/${ph}`,'GET',undefined,customer)).status,200);
const sharePart=(await call('projects/'+pid,'GET',undefined,lead)).data.parts[0];
assert.equal((await call(`projects/${pid}/parts/${sharePart.id}`,'PUT',{version:1,replaced:1},lead)).status,400);
assert.equal((await call(`projects/${pid}/parts/${sharePart.id}`,'PUT',{version:1,replaced:1,replacement_reason:'Other'},lead)).status,400);
assert.equal((await call(`projects/${pid}/parts/${sharePart.id}`,'PUT',{version:1,replaced:1,replacement_reason:'Other',replacement_comment:'Customer supplied an existing spare',note:'CUSTOMER SHARED WORK',note_customer_visible:true},lead)).status,200);
let sharedData=(await call('projects/'+pid,'GET',undefined,customer)).data;assert.equal(sharedData.parts[0].note,'CUSTOMER SHARED WORK');assert(JSON.stringify(buildFinalReport(sharedData,{customer:true})).includes('CUSTOMER SHARED WORK'));assert(buildPrintReport(sharedData,{customer:true}).html.includes('CUSTOMER SHARED WORK'));
assert.equal((await call(`projects/${pid}/parts/${sharePart.id}`,'PUT',{version:2,note_customer_visible:false},lead)).status,200);
sharedData=(await call('projects/'+pid,'GET',undefined,customer)).data;assert(!JSON.stringify(sharedData).includes('CUSTOMER SHARED WORK'));
assert.throws(()=>partData({...base,replaced:0}),/replacement reason/);
assert.equal((await call(`projects/${pid}/catalog`,'POST',{parts:[{...base,material:'000999',order_no:'',source_file:'all-parts.xlsx',source_row:10}]},lead)).status,200);
const catalog=(await call(`projects/${pid}/catalog?machine=K123456&search=000999`,'GET',undefined,a)).data.parts;assert.equal(catalog.length,1);assert.equal(JSON.parse(catalog[0].data).order_no,'');assert.equal((await call('projects/'+pid,'GET',undefined,a)).data.parts.length,1,'unordered catalogue rows never enter checklist');assert.equal((await call(`projects/${pid}/catalog`,'GET',undefined,customer)).status,403);
const rid=(await call(`projects/${pid}/work/recommendations`,'POST',{catalog_id:catalog[0].id,quantity:3,reason:'Recommended for next service'},a)).data.id;assert(rid);
assert.equal((await call(`projects/${pid}/work/recommendations/${rid}/status`,'PUT',{version:1,status:'Paid'},customer)).status,400);assert.equal((await call(`projects/${pid}/work/recommendations/${rid}/status`,'PUT',{version:1,status:'Ordered'},a)).status,403);assert.equal((await call(`projects/${pid}/work/recommendations/${rid}/status`,'PUT',{version:1,status:'Ordered'},customer)).status,200);assert.equal((await call(`projects/${pid}/work/recommendations/${rid}/status`,'PUT',{version:2,status:'Delivered'},customer)).status,200);

const catalogueIssueBody={part_id:catalog[0].id,type:'Quality / warranty',severity:'Medium',status:'Open',details:'PRIVATE catalogue-only issue',severity_reason:'Inspect during the next visit'};
const catalogueIssue=(await call(`projects/${pid}/issues`,'POST',catalogueIssueBody,a));assert.equal(catalogueIssue.status,200,JSON.stringify(catalogueIssue.data));const ci=catalogueIssue.data.id;
let projectWithIssue=(await call('projects/'+pid,'GET',undefined,lead)).data;assert.equal(projectWithIssue.parts.length,2,'catalogue-only issue must not create a checklist item');assert.equal(projectWithIssue.issues.find(i=>i.id===ci).part.material,'000999');assert.equal(projectWithIssue.issues.find(i=>i.id===ci).part.source_kind,'catalogue');
assert((await call('notifications','GET',undefined,lead)).data.items.some(i=>i.id===ci),'catalogue issues enter the approval queue');
assert.equal((await call(`projects/${pid}/dashboard-summary`,'GET',undefined,lead)).data.summary.openIssues,1);
assert.equal((await call(`projects/${pid}/issues/${ci}`,'PUT',{...catalogueIssueBody,version:1,approval:'Approved',customer_visible:true,customer_summary:'Inspect the recommended spare'},lead)).status,200);
const issuePhoto=new FormData();issuePhoto.set('image',new Blob([png],{type:'image/png'}),'issue.png');issuePhoto.set('version','2');assert.equal((await call(`projects/${pid}/issues/${ci}/image`,'POST',issuePhoto,a)).status,200);
projectWithIssue=(await call('projects/'+pid,'GET',undefined,customer)).data;const publicIssue=projectWithIssue.issues.find(i=>i.id===ci);assert.equal(publicIssue.part.material,'000999');assert(!JSON.stringify(publicIssue).includes('PRIVATE'));assert.equal((await response(`projects/${pid}/issues/${ci}/image`,'GET',undefined,customer)).status,404,'unshared issue image remains private');
assert.equal((await call(`projects/${other}/issues`,'POST',catalogueIssueBody,lead)).status,404,'catalogue references cannot cross projects');
projectWithIssue=(await call('projects/'+pid,'GET',undefined,lead)).data;const report=buildFinalReport(projectWithIssue,{origin});assert(JSON.stringify(report.sheets.find(s=>s.name==='Issue history').rows).includes('000999'));const print=buildPrintReport(projectWithIssue,{origin}).html;assert(print.includes('000999'));assert(print.includes('PRIVATE catalogue-only issue'));assert(!buildPrintReport(projectWithIssue,{origin,customer:true}).html.includes('PRIVATE catalogue-only issue'));
const foreignPart={...base,machine:'K654321',material:'0027000575',designation:'Other machine filter',order_no:'',source_row:25,source_file:'foreign.xlsx'};assert.equal((await call(`projects/${pid}/catalog`,'POST',{parts:[foreignPart]},lead)).status,200);
const foreignRows=(await call(`projects/${pid}/catalog?search=27000575`,'GET',undefined,lead)).data.parts;assert.equal(foreignRows.length,1);assert.equal((await call(`projects/${pid}/catalog?search=27000575`,'GET',undefined,a)).data.parts.length,0,'all-project search retains machine restrictions');
assert.equal((await call(`projects/${pid}/work/recommendations`,'POST',{task_id:tid,catalog_id:foreignRows[0].id,quantity:1,reason:'Use this source part on the task machine'},lead)).status,201);
const crossWork=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-09`,'GET',undefined,lead)).data;const cross=crossWork.recommendations.find(r=>r.catalog_id===foreignRows[0].id);assert.equal(cross.machine,'K123456');assert.equal(cross.source_machine,'K654321');assert.equal(cross.task_id,tid);
assert.equal((await call(`projects/${pid}/issues`,'POST',{...catalogueIssueBody,part_id:foreignRows[0].id},a)).status,404);
// Legacy reports that previously decreased cannot lower achieved actual progress.
native.prepare('UPDATE work_tasks SET progress=90,completed_date=NULL WHERE id=?').run(tid);
native.prepare('INSERT INTO task_progress VALUES(?,?,?,?,?,?,?)').run('legacy-decrease',pid,tid,'2026-11-08',90,'Worker One','2026-11-08T12:00:00Z');
work=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-09`,'GET',undefined,a)).data;assert.equal(work.tasks[0].progress,100);assert.equal(work.tasks[0].minimum_progress,100);assert.equal((await call(`projects/${pid}/work/tasks/${tid}/progress`,'POST',{version:4,progress:99,date:'2026-11-09'},a)).status,400);
// Task rows keep independent comments/photos, enforce monotonic progress, and
// retain published scores through additions, plan changes and soft deletion.
const t2=(await call(`projects/${pid}/work/tasks`,'POST',{machine:'K123456',title:'Second task',start_date:'2026-11-01',planned_days:4},a)).data.id;
work=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-09`,'GET',undefined,a)).data;assert.equal(work.score.percentage,100,'adding tasks cannot lower an achieved machine score');assert(work.score.calculatedPercentage<100);
assert.equal((await call(`projects/${pid}/work/tasks/${t2}/progress`,'POST',{version:1,progress:50,date:'2026-11-08'},a)).status,200);
for(const [value,date] of [[49,'2026-11-09'],[49,'2026-11-08'],[101,'2026-11-09'],[-1,'2026-11-09']])assert.equal((await call(`projects/${pid}/work/tasks/${t2}/progress`,'POST',{version:2,progress:value,date},a)).status,400);
assert.equal((await call(`projects/${pid}/work/tasks/${t2}/progress`,'POST',{version:2,progress:50,date:'2026-11-09'},a)).status,200,'equal percentage is allowed');
assert.equal((await call(`projects/${pid}/work/tasks/${t2}`,'PUT',{version:3,title:'Second task revised',start_date:'2026-11-01',planned_days:10},a)).status,200);
for(const task_id of [tid,t2])assert.equal((await call(`projects/${pid}/work/entries`,'PUT',{machine:'K123456',task_id,date:'2026-11-09',internal_comment:'PRIVATE '+task_id,external_comment:'Task-specific update'},a)).status,200);
assert.equal((await call(`projects/${pid}/work/entries`,'PUT',{machine:'K123456',task_id:tid,date:'2026-11-07',internal_comment:'PRIVATE earlier task comment',external_comment:'Earlier shared update'},a)).status,200);
assert.equal((await call(`projects/${pid}/work/entries`,'PUT',{machine:'K123456',task_id:tid,date:'2026-11-08',internal_comment:'PRIVATE only'},a)).status,200);
const commentsPath=`projects/${pid}/work/comments?machine=K123456&task=${tid}`;
assert.deepEqual((await call(commentsPath,'GET',undefined,a)).data.comments.map(row=>row.report_date),['2026-11-09','2026-11-08','2026-11-07']);
const sharedHistory=(await call(commentsPath,'GET',undefined,customer)).data.comments;
assert.deepEqual(sharedHistory.map(row=>row.external_comment),['Task-specific update','Earlier shared update']);
assert(sharedHistory.every(row=>!('owner' in row)&&!('internal_comment' in row)));
assert.equal((await call(commentsPath.replace('K123456','K654321'),'GET',undefined,a)).status,404);
const taskDashboard=(await call(`projects/${pid}/timeline/tasks`,'GET',undefined,a)).data;
assert.equal(taskDashboard.tasks.find(task=>task.id===tid).completed_date,'2026-11-07');
assert(taskDashboard.tasks.every(task=>task.machine==='K123456'));
work=(await call(`projects/${pid}/work?machine=K123456&date=2026-11-09`,'GET',undefined,a)).data;assert.equal(work.entries.length,2);assert.equal(work.score.percentage,100);assert.equal(work.tasks.find(t=>t.id===t2).minimum_progress,50);
const e2=work.entries.find(e=>e.task_id===t2);const taskPhoto=new FormData();taskPhoto.set('file',new Blob([png],{type:'image/png'}),'task.png');assert.equal((await call(`projects/${pid}/work/entries/${e2.id}/photos`,'POST',taskPhoto,a)).status,201);
for(const query of ['sEaL','123','Synthetic','all-parts.xlsx'])assert((await call(`projects/${pid}/catalog?machine=K123456&search=${encodeURIComponent(query)}`,'GET',undefined,a)).data.parts.length>0,'substring search: '+query);
assert.equal((await call(`projects/${pid}/catalog?machine=K123456&search=%`,'GET',undefined,a)).data.parts.length,0,'wildcard is a literal character');
assert.equal((await call(`projects/${pid}/work/tasks/${t2}`,'DELETE',{version:4},b)).status,403);assert.equal((await call(`projects/${pid}/work/tasks/${t2}`,'DELETE',{version:3},a)).status,409);
assert.equal((await call(`projects/${pid}/work/tasks/${t2}`,'DELETE',{version:4},a)).status,200);
assert.equal((await call(`projects/${pid}/work/tasks/${t2}/progress`,'POST',{version:5,progress:100,date:'2026-11-09'},a)).status,404);
work=(await call(`projects/${pid}/work?machine=K123456&date=${new Date(Date.now()+7*3600000).toISOString().slice(0,10)}`,'GET',undefined,a)).data;assert(!work.tasks.some(t=>t.id===t2));assert.equal(work.score.percentage,100);assert(native.prepare('SELECT deleted_at FROM work_tasks WHERE id=?').get(t2).deleted_at);assert.equal(native.prepare('SELECT COUNT(*) AS n FROM work_entries WHERE task_id=?').get(t2).n,1);
assert.equal((await call(`projects/${pid}/work/tasks/${tid}`,'DELETE',{version:4},a)).status,200);
work=(await call(`projects/${pid}/work?machine=K123456&date=${new Date(Date.now()+7*3600000).toISOString().slice(0,10)}`,'GET',undefined,a)).data;assert.equal(work.tasks.length,0);assert.equal(work.score.percentage,100,'deleting all tasks retains achieved progress');
assert.equal((await call(`projects/${pid}/work/tasks/${t2}`,'DELETE',{version:4},a)).status,200,'Repeated deletion is safe');
for(const date of ['2026-11-01','2026-11-09']){const oldView=(await call(`projects/${pid}/work?date=${date}`,'GET',undefined,a)).data;assert(!oldView.tasks.some(t=>t.id===t2||t.id===tid),'Deleted tasks disappear from daily work on earlier dates');}
const mt=(await call(`projects/${pid}/work/tasks`,'POST',{machine:'K654321',title:'Other machine task',start_date:'2026-11-01',planned_days:4},lead)).data.id;
let dash=(await call(`projects/${pid}/dashboard-summary`,'GET',undefined,lead)).data;assert.equal(dash.taskProgress.byMachine.find(m=>m.machine==='K654321').percentage,0);
assert.equal((await call(`projects/${pid}/work/tasks/${mt}/progress`,'POST',{version:1,progress:40,date:'2026-11-09'},lead)).status,200);
for(const who of [lead,customer]){dash=(await call(`projects/${pid}/dashboard-summary`,'GET',undefined,who)).data;assert.equal(dash.taskProgress.byMachine.find(m=>m.machine==='K654321').percentage,40,'dashboard cache invalidated by task save');assert(!JSON.stringify(dash.taskProgress).includes('PRIVATE'));}
dash=(await call(`projects/${pid}/dashboard-summary`,'GET',undefined,a)).data;assert(!dash.taskProgress.byMachine.some(m=>m.machine==='K654321'),'restricted dashboard excludes other machines');

const noteBody={at_time:'2026-11-04T10:30',comment:'SKU change and ramp up',customer_visible:true};
assert.equal((await call(`projects/${pid}/timeline/notes`,'POST',noteBody,a)).status,403);assert.equal((await call(`projects/${pid}/timeline/notes`,'POST',noteBody,customer)).status,403);
const tn=(await call(`projects/${pid}/timeline/notes`,'POST',noteBody,lead));assert.equal(tn.status,200,JSON.stringify(tn.data));const tni=tn.data.id;
assert.equal((await call(`projects/${pid}/timeline/notes`,'POST',{...noteBody,at_time:'2026-12-01T12:00'},lead)).status,400);
await call(`projects/${pid}/timeline/notes`,'POST',{...noteBody,at_time:'2026-11-05T14:00',comment:'PRIVATE TIMELINE',customer_visible:false},lead);
for(const who of [lead,a,customer]){const timeline=(await call(`projects/${pid}/timeline`,'GET',undefined,who)).data;assert(Array.isArray(timeline.tasks));assert(timeline.notes.some(n=>n.id===tni));if(who===customer)assert(!JSON.stringify(timeline).includes('PRIVATE TIMELINE'));if(who===a)assert(!timeline.tasks.some(t=>t.machine==='K654321'));}
assert.equal((await call(`projects/${pid}/timeline/notes/${tni}`,'PUT',{...noteBody,at_time:'2026-11-06T08:00',version:1},lead)).status,200);assert.equal((await call(`projects/${pid}/timeline/notes/${tni}`,'PUT',{...noteBody,version:1},lead)).status,409);
for(const who of [a,customer])assert.equal((await call(`projects/${pid}/timeline/notes/${tni}`,'DELETE',{version:2},who)).status,403);
assert.equal((await call(`projects/${pid}/timeline/notes/${tni}`,'DELETE',{version:1},lead)).status,409);
assert.equal((await call(`projects/${pid}/timeline/notes/${tni}`,'DELETE',{version:2},lead)).status,200);
assert(!(await call(`projects/${pid}/timeline`,'GET',undefined,lead)).data.notes.some(n=>n.id===tni));
assert.equal(native.prepare('SELECT snapshot FROM record_history WHERE project_id=? AND kind=? AND entity_id=? ORDER BY seq DESC LIMIT 1').get(pid,'project_timeline_notes',tni).snapshot,null,'Deleted comments leave a historical tombstone');
assert(native.prepare('SELECT COUNT(*) n FROM record_history WHERE entity_id=? AND snapshot IS NOT NULL').get(tni).n>=2,'Old timeline text remains in verified history');
const firstRec=native.prepare('SELECT * FROM part_recommendations WHERE project_id=? LIMIT 1').get(pid);for(let n=0;n<102;n++)native.prepare('INSERT INTO part_recommendations(id,project_id,machine,catalog_id,material,designation,quantity,reason,owner_key,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(crypto.randomUUID(),pid,firstRec.machine,firstRec.catalog_id,firstRec.material,firstRec.designation,1,'Synthetic pagination',firstRec.owner_key,firstRec.created_by,firstRec.created_at,firstRec.updated_at);
let pageData=(await call(`projects/${pid}/timeline`,'GET',undefined,lead)).data;assert.equal(pageData.recommendations.length,100);assert(pageData.nextAfter);const more=(await call(`projects/${pid}/timeline/recommendations?after=${pageData.nextAfter}`,'GET',undefined,lead)).data;assert(more.recommendations.length>0);assert.equal(new Set([...pageData.recommendations,...more.recommendations].map(r=>r.id)).size,104);assert.equal(more.nextAfter,null);
await call('engineers','PUT',{username:'Worker One',all_sites:false,sites:[sid2],all_projects:true,projects:[],all_machines:true},lead);assert.equal((await call(`projects/${pid}/work`,'GET',undefined,a)).status,404,'live site revocation applies to existing sessions');
assert.equal((await call('companies','POST',{name:'Scoped customer',password:'scope-customer',current_password:pass.team_lead,active:true,all_sites:false,sites:[sid],all_projects:true,projects:[]},lead)).status,201);const scoped=await login('customer','Visitor','Scoped customer','scope-customer');assert.equal((await call('projects/'+other,'GET',undefined,scoped)).status,404);assert.equal((await call('projects/'+pid,'GET',undefined,scoped)).status,200);
assert.equal(taskMetrics({planned_days:4,start_date:'2026-11-01',progress:25},'2026-11-01').earnedPoints,1);assert.equal(weightedProgress([{planned_days:4,progress:25},{planned_days:1,progress:100}]).percentage,40);
full=(await call('projects/'+pid,'GET',undefined,lead)).data;await call(`projects/${pid}/delete`,'PUT',{},lead);assert.equal((await call(`projects/${pid}/purge`,'POST',{confirm:'Work plan tests',current_password:pass.team_lead},lead)).status,200);assert.equal(objects.size,0);assert.equal(native.prepare('SELECT COUNT(*) AS n FROM work_tasks WHERE project_id=?').get(pid).n,0);
const otherRevision=(await call('projects/'+other,'GET',undefined,lead)).data.project.revision;
assert.equal((await call(`projects/${other}/lifecycle`,'PUT',{version:otherRevision,status:'Finished'},lead)).status,409);
assert.equal((await call(`projects/${other}/lifecycle`,'PUT',{version:otherRevision,status:'Finished',override:{password:pass.team_lead,reason:'Controlled planning fixture closeout with outstanding work retained.'}},lead)).status,200);
assert.equal((await call(`projects/${other}/report?mode=latest&format=xlsx`,'GET',undefined,lead)).status,200);
for(const endpoint of ['engineers','companies']){
 assert.equal((await call(endpoint,'GET',undefined,lead)).data.projects.find(project=>project.id===other).status,'Finished');
}
console.log(`PASS: ${requests} requests; site scope/revocation, empty-site deletion, task ownership/CAS, weighted progress, plan history, lateness, internal/external privacy, photos, full catalogue, recommendation statuses, task rows/deletion, monotonic scores/progress and dashboard privacy.`);
