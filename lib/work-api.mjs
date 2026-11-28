import {cached,scopeKey} from './dashboard.mjs';
import {operationalMachineSql} from './operational-machines.mjs';
import {scoreStatements,workScores} from './work-scores.mjs';
import {check,str,dateValid,partData} from './domain.mjs';
import {fileType,bounded} from './attachments.mjs';
import {bangkokDate,addDays,taskMetrics,weightedProgress,PROCUREMENT_STATUSES} from './work-domain.mjs';
export async function workApi(c){
 const {request,env,p,s,segments,all,one,run,statement,json,body,role,event,machineAllowed}=c,db=env.DB,id=p.id,method=request.method;
 const resource=segments[2],action=segments[3],entityId=segments[4],sub=segments[5],url=new URL(request.url),time=new Date().toISOString(),owner=s.account_id||s.role+':'+s.name;
 const editable=()=>{role(s,'team_lead','engineer');check(p.status==='Active','This project is finished. Reopen it before changing work records.',409);};
 async function machine(value){const m=str(value,160);check(m&&machineAllowed(s,m),'Machine access is not allowed.',404);check(await one(db,"SELECT id FROM parts WHERE project_id=? AND json_extract(data,'$.machine')=? LIMIT 1",id,m)||await one(db,'SELECT id FROM parts_catalog WHERE project_id=? AND machine=? LIMIT 1',id,m),'Machine not found.',404);return m;}
 const own=row=>check(s.role==='team_lead'||row.owner_key===owner,'Only the author or Administration can edit this record.',403);
 const reportDate=value=>{check(dateValid(value)&&value>=p.start_date&&value<=p.end_date&&value<=bangkokDate(),'Choose a recorded date within the project and no later than today.');return value;};
 const scores=(m,date=bangkokDate())=>scoreStatements(db,id,m,date);
 const touch=()=>statement(db,'UPDATE projects SET revision=revision+1,updated_at=?,updated_by=? WHERE id=?',time,s.name,id);
 const scope=(alias='')=>({sql:`${operationalMachineSql(alias+'machine')} AND ${alias}machine NOT IN (SELECT value FROM json_each(?))`+(s.role==='engineer'&&!s.all_machines?` AND ${alias}machine IN (SELECT value FROM json_each(?))`:''),args:[p.removed_machines||'[]',...(s.role==='engineer'&&!s.all_machines?[JSON.stringify(s.machines)]:[])]});
 if(resource==='timeline'){
  const sc=scope();
  if(method==='GET'){
   const loadTasks=async()=>{
    const tasks=await all(db,`SELECT id,machine,title,start_date,planned_days,
     MAX(progress,COALESCE((SELECT MAX(pr.progress) FROM task_progress pr WHERE pr.task_id=work_tasks.id),0)) AS progress,
     COALESCE(completed_date,(SELECT MIN(pr.report_date) FROM task_progress pr WHERE pr.task_id=work_tasks.id AND pr.progress=100)) AS completed_date
     FROM work_tasks WHERE project_id=? AND deleted_at IS NULL AND ${sc.sql} ORDER BY start_date,machine,created_at,id`,id,...sc.args);
    return tasks.map(t=>({...t,end_date:addDays(t.start_date,t.planned_days-1)}));
   };
   if(action==='tasks')return json({tasks:await loadTasks()});
   const after=Number(url.searchParams.get('after')||0),limit=100;check(Number.isSafeInteger(after)&&after>=0,'Invalid recommendation page.');
   const recommendations=await all(db,`SELECT rowid AS page_key,id,machine,material,designation,quantity,reason,status,version,created_at FROM part_recommendations WHERE project_id=? AND ${sc.sql} AND rowid>? ORDER BY rowid LIMIT ?`,id,...sc.args,after,limit+1);
   const page=recommendations.slice(0,limit),nextAfter=recommendations.length>limit?page.at(-1).page_key:null;
   if(action==='recommendations')return json({recommendations:page,nextAfter});
   const tasks=await loadTasks();
   const notes=await all(db,`SELECT id,at_time,comment,customer_visible,version FROM project_timeline_notes WHERE project_id=?${s.role==='customer'?' AND customer_visible=1':''} ORDER BY at_time,id`,id);
   return json({tasks,notes,recommendations:page,nextAfter});
  }
  role(s,'team_lead');
  if(action==='notes'&&entityId&&method==='DELETE'){const b=await body(request),old=await one(db,'SELECT id,version FROM project_timeline_notes WHERE id=? AND project_id=?',entityId,id);check(old,'Timeline comment not found.',404);check(b.version===old.version,'Timeline comment changed. Refresh first.',409);const result=await db.batch([statement(db,'DELETE FROM project_timeline_notes WHERE id=? AND project_id=? AND version=?',entityId,id,old.version),statement(db,"INSERT INTO audit(id,project_id,entity_id,action,name,role,detail,created_at) SELECT ?,?,?,?,?,?,?,? WHERE changes()=1",crypto.randomUUID(),id,entityId,'Timeline comment deleted',s.name,s.role,'{}',time),statement(db,'UPDATE projects SET revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND changes()>0',time,s.name,id)]);check(result[0].meta.changes>0,'Timeline comment changed. Refresh first.',409);return json({ok:true});}
  check(action==='notes'&&['POST','PUT'].includes(method),'Method not allowed.',405);const b=await body(request),at=str(b.at_time,16),comment=str(b.comment,4000);check(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)&&dateValid(at.slice(0,10))&&Number(at.slice(11,13))<24&&Number(at.slice(14,16))<60&&at.slice(0,10)>=p.start_date&&at.slice(0,10)<=p.end_date&&comment,'Enter a comment and time within this project.');
  const old=entityId?await one(db,'SELECT * FROM project_timeline_notes WHERE id=? AND project_id=?',entityId,id):null;if(entityId)check(old,'Timeline comment not found.',404);check(old?method==='PUT':method==='POST','Method not allowed.',405);if(old)check(b.version===old.version,'Timeline comment changed. Refresh first.',409);
  if(!old)check((await one(db,'SELECT COUNT(*) AS n FROM project_timeline_notes WHERE project_id=?',id)).n<500,'Keep fewer than 500 timeline comments per project.');
  const nid=old?.id||crypto.randomUUID(),visible=b.customer_visible!==false?1:0;
  const save=old?statement(db,'UPDATE project_timeline_notes SET at_time=?,comment=?,customer_visible=?,version=version+1,updated_by=?,updated_at=? WHERE id=? AND project_id=? AND version=?',at,comment,visible,s.name,time,nid,id,old.version):statement(db,'INSERT INTO project_timeline_notes(id,project_id,at_time,comment,customer_visible,created_by,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',nid,id,at,comment,visible,s.name,s.name,time,time);
  const result=await db.batch([save,touch(),event(db,s,id,nid,old?'Timeline comment edited':'Timeline comment added',{at_time:at,customer_visible:!!visible})]);check(result[0].meta.changes>0,'Timeline comment changed. Refresh first.',409);return json({id:nid});
 }
 if(resource==='catalog'){
  role(s,'team_lead','engineer');
  if(method==='GET'){
   const q=str(url.searchParams.get('search'),160),m=str(url.searchParams.get('machine'),160),sc=scope();if(m)await machine(m);
   const fields=['material','designation','machine','category','data'],searchSql=q?' AND ('+fields.map(f=>'INSTR(LOWER('+f+'),LOWER(?))>0').join(' OR ')+')':'';
   const cursor=Number(url.searchParams.get('cursor')||0);check(Number.isSafeInteger(cursor)&&cursor>=0,'Invalid catalogue page.');
   const indexed=[...q].length>=3;
   return json(await cached(db,JSON.stringify(['catalog',id,p.revision,scopeKey(s),m,q,cursor]),async()=>{
    // FTS drives rowid-ordered results directly. Sorting by material would force
    // SQLite to scan/sort all matches before returning the first 40 records.
    const from=indexed?'catalog_search JOIN parts_catalog NOT INDEXED ON parts_catalog.rowid=catalog_search.rowid':'parts_catalog INDEXED BY catalog_project_page',rowKey=indexed?'catalog_search.rowid':'parts_catalog.rowid';
    const rows=await all(db,'SELECT parts_catalog.rowid AS page_key,id,machine,material,designation,category,data FROM '+from+' WHERE '+(indexed?'catalog_search MATCH ? AND ':'')+rowKey+'>? AND project_id=? AND '+sc.sql+(m?' AND machine=?':'')+searchSql+' ORDER BY '+rowKey+' LIMIT 41',...indexed?[([...(p.id||'')].length>=3?'"'+p.id.replaceAll('"','""')+'" AND ':'')+'"'+q.replaceAll('"','""')+'"']:[],cursor,id,...sc.args,...m?[m]:[],...q?fields.map(()=>q):[]);
    const parts=rows.slice(0,40);return {parts,nextCursor:rows.length>40?String(parts.at(-1).page_key):null};
   }));
  }
  role(s,'team_lead');check(method==='POST','Method not allowed.',405);const b=await body(request);check(Array.isArray(b.parts)&&b.parts.length>0&&b.parts.length<=1000,'Import 1–1,000 catalogue parts at a time.');
  const rows=b.parts.map(raw=>{const d=partData({...raw,status:'Not started',replaced:null,order_no:raw.order_no||'CATALOG'});d.order_no=str(raw.order_no,160);return {id:crypto.randomUUID(),machine:d.machine,material:d.material,designation:d.designation,category:d.category,data:d,source_key:JSON.stringify([d.source_file,d.source_row,d.machine,d.material,d.order_no,d.order_pos])};});
  check((await one(db,'SELECT COUNT(*) AS n FROM parts_catalog WHERE project_id=?',id)).n+rows.length<=25000,'Keep the project catalogue under 25,000 records.');
  await db.batch([statement(db,`INSERT INTO parts_catalog(id,project_id,machine,material,designation,category,data,source_key,created_at) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.machine'),json_extract(value,'$.material'),json_extract(value,'$.designation'),json_extract(value,'$.category'),json_extract(value,'$.data'),json_extract(value,'$.source_key'),? FROM json_each(?) WHERE 1 ON CONFLICT(project_id,source_key) DO UPDATE SET designation=excluded.designation,category=excluded.category,data=excluded.data`,id,time,JSON.stringify(rows)),touch()]);return json({ok:true,imported:rows.length});
 }
 if(method==='GET'&&action==='comments'){
  const m=str(url.searchParams.get('machine'),160),taskId=str(url.searchParams.get('task'),160);
  const sc=scope(),pageSize=20;
  let cursor=null;
  try{cursor=JSON.parse(url.searchParams.get('cursor')||'null');}catch{check(false,'Invalid comment history cursor.');}
  check(!cursor||Array.isArray(cursor)&&cursor.length===2&&dateValid(cursor[0])&&Number.isSafeInteger(cursor[1])&&cursor[1]>0,'Invalid comment history cursor.');
  check(m&&machineAllowed(s,m),'Machine access is not allowed.',404);
  if(taskId){
   const task=await one(db,'SELECT id FROM work_tasks WHERE project_id=? AND id=? AND machine=? AND deleted_at IS NULL',id,taskId,m);
   check(task,'Task not found.',404);
  }
  const customer=s.role==='customer';
  const side="CASE WHEN substr(owner_key,1,9)='customer:' THEN 'Customer' ELSE 'Krones' END AS comment_side";
  const columns=customer?'id,report_date,external_comment':'id,report_date,owner,internal_comment,external_comment';
  const visible=customer?"external_comment<>''":"(internal_comment<>'' OR external_comment<>'')";
  const records=await all(db,`SELECT rowid AS page_key,${columns},${side} FROM work_entries
   WHERE project_id=? AND ${sc.sql} AND machine=? AND task_id IS ? AND ${visible}
   ${cursor?'AND (report_date,rowid)<(?,?)':''}
   ORDER BY report_date DESC,rowid DESC LIMIT ?`,id,...sc.args,m,taskId||null,...(cursor||[]),pageSize+1);
  const page=records.slice(0,pageSize),last=page.at(-1);
  return json({comments:page.map(({page_key,...comment})=>comment),nextCursor:records.length>pageSize?JSON.stringify([last.report_date,last.page_key]):null});
 }
 if(method==='GET'&&!action){
  const m=str(url.searchParams.get('machine'),160),date=url.searchParams.get('date')||bangkokDate(),sc=scope();check(dateValid(date),'Choose a valid date.');if(m)await machine(m);
  const args=[id,...sc.args,...m?[m]:[]],where=`project_id=? AND ${sc.sql}${m?' AND machine=?':''}`;
  const tasks=await all(db,`SELECT * FROM work_tasks WHERE ${where} AND deleted_at IS NULL ORDER BY machine,owner,created_at,id`,...args);
  const progress=tasks.length?await all(db,'SELECT * FROM task_progress WHERE project_id=? AND task_id IN (SELECT value FROM json_each(?)) AND report_date<=? ORDER BY report_date DESC,created_at DESC',id,JSON.stringify(tasks.map(t=>t.id)),date):[];
  const outputTasks=tasks.map(t=>{const history=progress.filter(r=>r.task_id===t.id),achieved=history.reduce((n,r)=>Math.max(n,r.progress),0),completed=achieved===100?history.filter(r=>r.progress===100).at(-1)?.report_date:null;const visible={...t,progress:achieved,completed_date:completed,can_edit:s.role==='team_lead'||t.owner_key===owner,can_record_progress:p.status==='Active'&&['team_lead','engineer'].includes(s.role)};visible.minimum_progress=Math.max(Number(t.progress),achieved);visible.metrics=taskMetrics(visible,date);delete visible.owner_key;if(s.role==='customer'){delete visible.owner;visible.can_edit=false;}return visible;});
  let entries=await all(db,`SELECT * FROM work_entries WHERE ${where} AND report_date=? ORDER BY created_at,id`,...args,date);
  const photos=entries.length?await all(db,`SELECT id,entry_id,customer_visible,deleted_at FROM work_photos WHERE project_id=? AND entry_id IN (SELECT value FROM json_each(?))${s.role==='customer'?' AND customer_visible=1 AND deleted_at IS NULL':''}`,id,JSON.stringify(entries.map(e=>e.id))):[];
  entries=entries.map(e=>{const out={...e,comment_side:e.owner_key.startsWith('customer:')?'Customer':'Krones',can_edit:s.role==='team_lead'||e.owner_key===owner,is_own:e.owner_key===owner,photos:photos.filter(ph=>ph.entry_id===e.id&&!ph.deleted_at),...s.role!=='customer'&&(s.role==='team_lead'||e.owner_key===owner)?{deleted_photos:photos.filter(ph=>ph.entry_id===e.id&&ph.deleted_at)}:{}};delete out.owner_key;if(s.role==='customer'){delete out.internal_comment;delete out.owner;delete out.is_own;out.can_edit=false;}return out;}).filter(e=>s.role!=='customer'||e.external_comment||e.photos.length);
  let recommendations=await all(db,`SELECT r.*,(SELECT c.machine FROM parts_catalog c WHERE c.id=r.catalog_id) AS source_machine,(SELECT c.category FROM parts_catalog c WHERE c.id=r.catalog_id) AS category FROM part_recommendations r WHERE ${where} ORDER BY created_at DESC LIMIT 200`,...args);recommendations=recommendations.map(({owner_key,...r})=>{if(s.role==='customer')delete r.created_by;return r;});
  const plans=s.role==='customer'?[]:await all(db,'SELECT * FROM task_plan_history WHERE project_id=? ORDER BY created_at DESC LIMIT 100',id);const allowedTaskIds=new Set(tasks.map(t=>t.id));
  const scoresView=await workScores(db,p,s,date,outputTasks,m);return json({date,tasks:outputTasks,entries,recommendations,...scoresView,plan_history:plans.filter(r=>allowedTaskIds.has(r.task_id))});
 }
 if(action==='tasks'){
  editable();const b=await body(request),old=entityId?await one(db,'SELECT * FROM work_tasks WHERE id=? AND project_id=? AND (deleted_at IS NULL OR ?)',entityId,id,method==='DELETE'?1:0):null;if(entityId)check(old,'Task not found.',404);if(old){await machine(old.machine);if(sub!=='progress')own(old);if(method==='DELETE'&&old.deleted_at&&!sub)return json({ok:true,already_deleted:true});check(b.version===old.version,'Task changed. Refresh first.',409);}
  if(method==='DELETE'&&old&&!sub){const r=await db.batch([...scores(old.machine),statement(db,'UPDATE work_tasks SET deleted_at=?,version=version+1,updated_at=? WHERE id=? AND version=? AND deleted_at IS NULL AND EXISTS(SELECT 1 FROM projects WHERE id=work_tasks.project_id AND status=\'Active\' AND deleted_at IS NULL)',time,time,old.id,old.version),...scores(old.machine),touch(),event(db,s,id,old.id,'Task deleted',{title:old.title,machine:old.machine})]);check(r[2].meta.changes>0,'Task changed. Refresh first.',409);return json({ok:true});}
  if(sub==='progress'){
   check(old&&method==='POST','Method not allowed.',405);const date=reportDate(b.date||bangkokDate());check(typeof b.progress==='number'&&Number.isFinite(b.progress)&&b.progress>=0&&b.progress<=100,'Enter progress from 0 to 100.');

   const latest=await one(db,'SELECT report_date,(SELECT MAX(progress) FROM task_progress WHERE task_id=?) AS maximum_progress FROM task_progress WHERE task_id=? ORDER BY report_date DESC LIMIT 1',old.id,old.id);check(!latest||date>=latest.report_date,'Use the latest recorded day or a later day. Older reports are retained.',409);check(b.progress>=Math.max(old.progress,latest?.maximum_progress||0),'Progress cannot be lower than the latest recorded percentage.');const completed=b.progress===100?(old.progress===100?old.completed_date:date):null;
   const r=await db.batch([...scores(old.machine,date),statement(db,'UPDATE work_tasks SET progress=?,completed_date=?,version=version+1,updated_at=? WHERE id=? AND version=? AND EXISTS(SELECT 1 FROM projects WHERE id=work_tasks.project_id AND status=\'Active\' AND deleted_at IS NULL)',b.progress,completed,time,old.id,old.version),statement(db,'INSERT INTO task_progress(id,project_id,task_id,report_date,progress,recorded_by,created_at) SELECT ?,?,?,?,?,?,? WHERE changes()=1 ON CONFLICT(task_id,report_date) DO UPDATE SET progress=excluded.progress,recorded_by=excluded.recorded_by,created_at=excluded.created_at',crypto.randomUUID(),id,old.id,date,b.progress,s.name,time),...scores(old.machine,date),touch()]);check(r[2].meta.changes>0,'Task changed. Refresh first.',409);return json({ok:true});
  }
  check(old?method==='PUT':method==='POST','Method not allowed.',405);const m=old?old.machine:await machine(b.machine),title=str(b.title??old?.title,250),start=b.start_date??old?.start_date,days=Number(b.planned_days??old?.planned_days);check(title&&dateValid(start)&&Number.isInteger(days)&&days>=1&&days<=366&&start>=p.start_date&&addDays(start,days-1)<=p.end_date,'Enter a title and planned dates within this project.');
  if(old){const changed=start!==old.start_date||days!==old.planned_days;const r=await db.batch([...scores(old.machine),statement(db,'UPDATE work_tasks SET title=?,start_date=?,planned_days=?,plan_changes=plan_changes+?,version=version+1,updated_at=? WHERE id=? AND version=? AND EXISTS(SELECT 1 FROM projects WHERE id=work_tasks.project_id AND status=\'Active\' AND deleted_at IS NULL)',title,start,days,changed?1:0,time,old.id,old.version),...(changed?[statement(db,'INSERT INTO task_plan_history(id,project_id,task_id,previous_start,previous_days,new_start,new_days,changed_by,created_at) SELECT ?,?,?,?,?,?,?,?,? WHERE changes()=1',crypto.randomUUID(),id,old.id,old.start_date,old.planned_days,start,days,s.name,time)]:[]),...scores(old.machine),touch()]);check(r[2].meta.changes>0,'Task changed. Refresh first.',409);return json({ok:true});}
  check((await one(db,'SELECT COUNT(*) AS n FROM work_tasks WHERE project_id=?',id)).n<500,'Keep the plan under 500 tasks per project.');const tid=crypto.randomUUID();await db.batch([...scores(m),statement(db,'INSERT INTO work_tasks(id,project_id,machine,title,owner_key,owner,start_date,planned_days,baseline_start,baseline_days,late_plan,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',tid,id,m,title,owner,s.name,start,days,start,days,bangkokDate()>p.start_date?1:0,time,time),...scores(m),touch()]);return json({id:tid},201);
 }
 if(action==='entries'&&!entityId&&(method==='PUT'||method==='POST')){
  if(method==='PUT'||s.role!=='customer')editable();
  else check(p.status==='Active','This project is finished.',409);
  const b=await body(request);
  const m=await machine(b.machine),date=reportDate(b.date||bangkokDate()),taskId=str(b.task_id,160)||null;
  if(taskId){
   const task=await one(db,'SELECT id FROM work_tasks WHERE project_id=? AND id=? AND machine=? AND deleted_at IS NULL',id,taskId,m);
   check(task,'Task not found.',404);
  }
  const internal=str(b.internal_comment,8000),external=str(b.external_comment,8000);
  const old=method==='PUT'?await one(db,'SELECT id,version FROM work_entries WHERE project_id=? AND machine=? AND owner_key=? AND report_date=? AND task_id IS ?',id,m,owner,date,taskId):null;
  if(old)check(b.version===old.version,'Daily note changed. Refresh first.',409);
  if(method==='POST'){
   check(!internal,'Conversation messages must be shared.',403);
   check(external,'Enter a comment.');
  }
  const eid=old?.id||crypto.randomUUID(),entryOwner=method==='POST'?owner+':message:'+eid:owner;
  const active="EXISTS(SELECT 1 FROM projects WHERE id=? AND status='Active' AND deleted_at IS NULL)";
  const save=old
   ?statement(db,`UPDATE work_entries SET internal_comment=?,external_comment=?,version=version+1,updated_at=? WHERE id=? AND version=? AND ${active}`,internal,external,time,eid,old.version,id)
   :statement(db,`INSERT INTO work_entries(id,project_id,machine,task_id,owner_key,owner,report_date,internal_comment,external_comment,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ${active}`,eid,id,m,taskId,entryOwner,s.name,date,internal,external,time,time,id);
  const result=await db.batch([save,statement(db,'UPDATE projects SET revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND changes()=1',time,s.name,id)]);
  check(result[0].meta.changes>0,'The project or daily note changed. Refresh first.',409);
  return json({id:eid});
 }
 if(action==='recommendations'){
  if(entityId&&sub==='status'&&method==='PUT'){
   role(s,'team_lead','customer');const old=await one(db,'SELECT * FROM part_recommendations WHERE id=? AND project_id=?',entityId,id);check(old,'Recommendation not found.',404);await machine(old.machine);const b=await body(request);check(PROCUREMENT_STATUSES.includes(b.status),'Choose Requested, Ordered or Delivered.');check(b.version===old.version,'Recommendation changed. Refresh first.',409);const r=await db.batch([statement(db,'UPDATE part_recommendations SET status=?,version=version+1,updated_at=? WHERE id=? AND version=?',b.status,time,old.id,old.version),statement(db,'INSERT INTO audit(id,project_id,entity_id,action,name,role,detail,created_at) SELECT ?,?,?,?,?,?,?,? WHERE changes()=1',crypto.randomUUID(),id,old.id,'Recommendation status updated',s.name,s.role,JSON.stringify({from:old.status,to:b.status}),time)]);check(r[0].meta.changes>0,'Recommendation changed. Refresh first.',409);return json({ok:true});
  }
  editable();check(method==='POST'&&!entityId,'Method not allowed.',405);const b=await body(request),catalog=await one(db,'SELECT * FROM parts_catalog WHERE id=? AND project_id=?',str(b.catalog_id,160),id);check(catalog,'Catalogue part not found.',404);await machine(catalog.machine);const taskId=str(b.task_id,160)||null;let targetMachine=catalog.machine;if(taskId){const task=await one(db,'SELECT machine FROM work_tasks WHERE id=? AND project_id=? AND deleted_at IS NULL',taskId,id);check(task,'Task not found.',404);targetMachine=await machine(task.machine);}else if(b.target_machine)targetMachine=await machine(b.target_machine);const quantity=Number(b.quantity),reason=str(b.reason,4000);check(Number.isFinite(quantity)&&quantity>0&&quantity<=1e9&&reason,'Enter a positive quantity and a recommendation reason.');const rid=crypto.randomUUID();await run(db,'INSERT INTO part_recommendations(id,project_id,machine,task_id,catalog_id,material,designation,quantity,reason,owner_key,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',rid,id,targetMachine,taskId,catalog.id,catalog.material,catalog.designation,quantity,reason,owner,s.name,time,time);return json({id:rid},201);
 }
 if(action==='entries'&&entityId&&sub==='photos'&&method==='POST'){
  editable();const entry=await one(db,'SELECT * FROM work_entries WHERE id=? AND project_id=?',entityId,id);check(entry,'Daily note not found.',404);await machine(entry.machine);own(entry);check(env.BUCKET,'Photo storage is not connected.',503);check((await one(db,'SELECT COUNT(*) AS n FROM work_photos WHERE entry_id=? AND deleted_at IS NULL',entry.id)).n<8,'Maximum eight photos per daily note.');const form=await bounded(request),file=form.get('file');check(file&&typeof file.arrayBuffer==='function'&&file.size>0&&file.size<=2000000,'Choose a photo under 2 MB.');const bytes=new Uint8Array(await file.arrayBuffer()),type=fileType(bytes);check(type&&type.startsWith('image/'),'Use JPEG, PNG or WebP.');const pid=crypto.randomUUID(),key='work-notes/'+id+'/'+pid;await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:type}});try{await run(db,'INSERT INTO work_photos(id,project_id,entry_id,object_key,content_type,created_at) VALUES(?,?,?,?,?,?)',pid,id,entry.id,key,type,time);}catch(e){try{await env.BUCKET.delete(key);}catch{await run(db,'INSERT OR IGNORE INTO file_cleanup(key,created_at) VALUES(?,?)',key,time);}throw e;}return json({id:pid},201);
 }
 if(action==='photos'&&entityId){
  const photo=await one(db,'SELECT ph.*,e.machine,e.owner_key FROM work_photos ph JOIN work_entries e ON e.id=ph.entry_id WHERE ph.id=? AND ph.project_id=?',entityId,id);check(photo&&(s.role!=='customer'||(photo.customer_visible&&!photo.deleted_at)),'Photo not found.',404);await machine(photo.machine);
  if(method==='GET'){if(photo.deleted_at)own(photo);check(env.BUCKET,'Photo storage is not connected.',503);const o=await env.BUCKET.get(photo.object_key);check(o,'Photo not found.',404);return new Response(o.body,{headers:{'Content-Type':photo.content_type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
  editable();own(photo);
  if(method==='DELETE'){check(!photo.deleted_at,'Photo already deleted.',409);await db.batch([statement(db,'UPDATE work_photos SET deleted_at=? WHERE id=? AND deleted_at IS NULL',time,photo.id),touch(),event(db,s,id,photo.id,'Daily photo deleted')]);return json({ok:true});}
  if(method==='PUT'&&sub==='restore'){check(photo.deleted_at,'Photo is not deleted.',409);check((await one(db,'SELECT COUNT(*) AS n FROM work_photos WHERE entry_id=? AND deleted_at IS NULL',photo.entry_id)).n<8,'Maximum eight photos per daily note.');await db.batch([statement(db,'UPDATE work_photos SET deleted_at=NULL WHERE id=?',photo.id),touch()]);return json({ok:true});}
  check(!photo.deleted_at,'Photo is deleted. Restore it first.',409);check(method==='PUT','Method not allowed.',405);const b=await body(request);check(typeof b.customer_visible==='boolean','Choose photo visibility.');await run(db,'UPDATE work_photos SET customer_visible=? WHERE id=?',b.customer_visible?1:0,photo.id);return json({ok:true});
 }
 check(false,'Endpoint not found.',404);
}
