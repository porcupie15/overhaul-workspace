import assert from 'node:assert/strict';
import {buildPortfolioReport,closureMonthRows} from '../lib/portfolio-report.mjs';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {handleApi} from '../lib/server.mjs';
import {addDays,bangkokDate} from '../lib/work-domain.mjs';

const native=new DatabaseSync(':memory:');
for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())native.exec(fs.readFileSync('drizzle/'+file,'utf8'));
class Statement{
 constructor(sql,args=[]){this.sql=sql;this.args=args;}
 bind(...args){return new Statement(this.sql,args);}
 async all(){return {results:native.prepare(this.sql).all(...this.args)};}
 async first(){return (await this.all()).results[0]||null;}
 async run(){return {meta:{changes:Number(native.prepare(this.sql).run(...this.args).changes)}};}
}
const db={prepare:sql=>new Statement(sql),batch:async rows=>{
 native.exec('BEGIN');
 try{const result=[];for(const row of rows)result.push(await row.run());native.exec('COMMIT');return result;}
 catch(error){native.exec('ROLLBACK');throw error;}
}};
const origin='https://portfolio.test',env={DB:db,BOOTSTRAP_TOKEN:'portfolio-fixture'};
async function call(path,who,method='GET',body){
 const response=await handleApi(new Request(origin+'/api/'+path,{method,
  headers:{origin,'content-type':'application/json',...who?{cookie:who.cookie,'x-csrf-token':who.csrf}:{}},
  body:body===undefined?undefined:JSON.stringify(body)}),env,path.split('?')[0].split('/'));
 return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
await call('setup',null,'POST',{setup_token:env.BOOTSTRAP_TOKEN,passwords:{team_lead:'portfolio-admin',engineer:'portfolio-engineer',customer:'portfolio-customer'}});
async function login(role,name,password){const r=await call('login',null,'POST',{role,name,password});assert.equal(r.status,200);return {...r.data,cookie:r.cookie};}
const admin=await login('team_lead','admin','portfolio-admin');
const customer=await login('customer','Test customer','portfolio-customer');
const now=bangkokDate(),y=Number(now.slice(0,4));
native.exec("INSERT INTO sites(id,name,name_key,created_at,updated_at) VALUES('site-a','Plant A','plant a','',''),('site-b','Plant B','plant b','','')");
const project=native.prepare(`INSERT INTO projects(id,name,start_date,end_date,status,revision,updated_at,created_by,updated_by,site_id,removed_machines,deleted_at)
 VALUES(?,?,?,?,?,1,'','admin','admin',?,?,?)`);
project.run('early','Cross-year visit',(y-2)+'-12-28',(y-1)+'-01-06','Finished','site-a','["K888888"]',null);
project.run('late','Late visit',(y-1)+'-01-01',(y-1)+'-01-05','Finished','site-b','[]',null);
project.run('unknown','Undated finish',(y-1)+'-01-01',(y-1)+'-01-07','Finished','site-a','[]',null);
project.run('deleted','Deleted visit',(y-1)+'-01-01',(y-1)+'-01-08','Finished','site-a','[]',now);
project.run('overdue','Open overdue visit',addDays(now,-10),addDays(now,-1),'Active','site-a','[]',null);
project.run('soon','Due soon visit',now,addDays(now,4),'Active','site-a','[]',null);
const audit=native.prepare("INSERT INTO audit(id,project_id,entity_id,action,name,role,detail,created_at) VALUES(?,?,?,'Project Finished','admin','team_lead','{}',?)");
audit.run('a','early','early',(y-1)+'-01-05T17:00:00.000Z');
audit.run('b','late','late',(y-1)+'-01-05T17:00:00.000Z');
const task=native.prepare(`INSERT INTO work_tasks(id,project_id,machine,title,owner_key,owner,start_date,planned_days,baseline_start,baseline_days,progress,completed_date,created_at,updated_at,deleted_at)
 VALUES(?,?,?,'Test task','team_lead:admin','admin',?,1,?,1,?,?,'','',?)`);
task.run('t1','early','K123456',(y-1)+'-01-01',(y-1)+'-01-01',100,(y-1)+'-01-02',null);
task.run('t2','early','K888888',(y-1)+'-01-01',(y-1)+'-01-01',0,null,null);
task.run('t3','early','K123456',(y-1)+'-01-01',(y-1)+'-01-01',0,null,now);
task.run('t4','overdue','K123456',addDays(now,-3),addDays(now,-3),40,null,null);
native.exec("INSERT INTO part_totals VALUES('early','K123456','Seal','Done','Matched',5),('early','K888888','Seal','Blocked','Short',9),('early','DL','Service','Blocked','Short',2); INSERT INTO issue_totals VALUES('early','K123456','Open','Critical',2),('early','K123456','Resolved','High',4);");
const window='portfolio-dashboard?from='+(y-2)+'-12&to='+(y-1)+'-01';
const response=await call(window,admin);
assert.equal(response.status,200,JSON.stringify(response.data));
assert.equal(response.data.projects.length,3);
const byId=Object.fromEntries(response.data.projects.map(p=>[p.id,p]));
assert.deepEqual([byId.early.delivery,byId.late.delivery,byId.unknown.delivery],['on_time','late','finish_unknown']);
assert.equal(byId.early.recorded_finish,(y-1)+'-01-06');
assert.deepEqual([byId.early.task_total,byId.early.task_done,byId.early.late_tasks,byId.early.task_state], [1,1,1,'complete']);
assert.deepEqual([byId.early.part_total,byId.early.blocked_parts,byId.early.open_issues,byId.early.serious_issues],[5,0,2,2]);
assert.equal(byId.unknown.task_state,'no_plan');
assert.equal((await call(window+'&site=site-a',admin)).data.projects.length,2);
assert.equal((await call(window+'&site=missing',admin)).status,404);
assert.equal((await call(window,customer)).status,403);
assert.equal((await call('portfolio-dashboard?from=2025-04&to=2025-03',admin)).status,400);
assert.equal((await call('portfolio-dashboard?from=2021-01&to=2024-01',admin)).status,400);
const openWindow='portfolio-dashboard?from='+addDays(now,-15).slice(0,7)+'&to='+addDays(now,15).slice(0,7);
const open=await call(openWindow,admin);
assert.equal(open.data.projects.find(p=>p.id==='overdue').overdue_tasks,1);
assert.equal(open.data.projects.find(p=>p.id==='soon').delivery,'due_soon');
const life='projects/soon/lifecycle';
// Normal closeout now requires an accounted-for checklist, even in a portfolio fixture.
native.prepare("INSERT INTO parts(id,project_id,data,version,owner,modified_at,mutation) VALUES('soon-part','soon',?,1,'admin',?,'soon-part')").run(JSON.stringify({machine:'K123456',material:'0001',designation:'Seal',category:'Seal',quantity:1,recommended:1,ordered:1,replaced:1,status:'Done',order_no:'781',order_pos:'0010'}),now+'T00:00:00Z');
assert.equal((await call(life,admin,'PUT',{status:'Finished',version:1})).status,200);
assert.equal((await call(life,admin,'PUT',{status:'Finished',version:2})).status,200);
assert.equal(native.prepare("SELECT count(*) n FROM audit WHERE project_id='soon' AND action='Project Finished'").get().n,1);
const again=await call(openWindow,admin);
assert.equal(again.data.projects.find(p=>p.id==='soon').recorded_finish,now);
assert.equal((await call(life,admin,'PUT',{status:'Active',version:2})).status,200);
assert.equal((await call(openWindow,admin)).data.projects.find(p=>p.id==='soon').recorded_finish,null);
native.prepare("UPDATE projects SET status='Finished' WHERE id='overdue'").run();
const recovered=(await call(openWindow,admin)).data.projects.find(p=>p.id==='overdue');
assert.equal(recovered.status,'Finished');
assert.equal(recovered.recorded_finish,now);
assert.equal(recovered.delivery,'late');
const scoped=(await call(window+'&site=site-a',admin)).data;
const months=closureMonthRows(scoped.projects,scoped.start,scoped.end);
assert.deepEqual(months,[{month:(y-1)+'-01',closed:2,open:0,overdue:0}]);
const report=buildPortfolioReport(scoped,'site-a').html;
assert.match(report,/Executive Portfolio Report/);
assert.match(report,/Plant A/);
assert.match(report,/Cross-year visit/);
assert.match(report,/Closed · date unavailable/);
assert.doesNotMatch(report,/Late visit|Plant B/);
const openMonthRows=closureMonthRows(open.data.projects,open.data.start,open.data.end);
assert.equal(openMonthRows.reduce((n,row)=>n+row.overdue,0),1);
assert.equal(openMonthRows.reduce((n,row)=>n+row.open,0),1);
assert.equal(openMonthRows.reduce((n,row)=>n+row.closed+row.open+row.overdue,0),2);
console.log('PASS: cross-year overlap, site and role scope, Bangkok finish dates, missing finish records, incomplete work, aggregate exclusions and atomic lifecycle logging.');
