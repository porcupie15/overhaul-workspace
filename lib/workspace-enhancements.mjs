import {ensureMachineModels} from './machine-model-schema.mjs';
import {check,str,issueView,relatedPartView} from './domain.mjs';
import {issueSources} from './issue-sources.mjs';
const guardedEvent=(db,s,p,id,action,detail,guard,args)=>db.prepare(`INSERT INTO audit(id,project_id,entity_id,action,name,role,detail,created_at) SELECT ?,?,?,?,?,?,?,? WHERE ${guard}`).bind(crypto.randomUUID(),p,id,action,s.name,s.role,JSON.stringify(detail),new Date().toISOString(),...args);
export async function machineTypeApi({request,db,s,p,all,one,body,json,role,statement}){
 role(s,'team_lead');const method=request.method,time=new Date().toISOString();
 if(!p){
  if(method==='GET')return json({types:await all(db,'SELECT * FROM machine_types ORDER BY name')});
  check(['POST','PUT'].includes(method),'Method not allowed.',405);const b=await body(request),name=str(b.name,80);check(name,'Enter a machine type.');const old=b.id?await one(db,'SELECT * FROM machine_types WHERE id=?',b.id):null;
  if(method==='PUT')check(old&&b.version===old.version,'Machine type changed. Refresh first.',409);
  check(!(await one(db,'SELECT id FROM machine_types WHERE name=? COLLATE NOCASE AND id!=?',name,old?.id||'')),'This machine type already exists.');
  if(!old)check((await one(db,'SELECT COUNT(*) n FROM machine_types')).n<100,'Keep fewer than 100 machine types.');
  const id=old?.id||crypto.randomUUID(),active=b.active??true;check(typeof active==='boolean','Choose whether this type is enabled.');
  const save=old?statement(db,'UPDATE machine_types SET name=?,active=?,version=version+1 WHERE id=? AND version=?',name,active?1:0,id,old.version):statement(db,'INSERT INTO machine_types(id,name,active) VALUES(?,?,?)',id,name,active?1:0);
  const r=await db.batch([save,guardedEvent(db,s,null,id,old?'Machine type edited':'Machine type created',{name},'changes()>0',[])]);check(r[0].meta.changes>0,'Machine type changed. Refresh first.',409);return json({id},old?200:201);
 }
 check(method==='PUT','Method not allowed.',405);const b=await body(request),machine=str(b.machine,160),typeId=b.type_id||null;
 check(await one(db,'SELECT 1 FROM part_totals WHERE project_id=? AND machine=? LIMIT 1',p.id,machine),'Machine not found.',404);
 await ensureMachineModels(db);
 const old=await one(db,'SELECT * FROM project_machine_types WHERE project_id=? AND machine=?',p.id,machine);check((old?.version||0)===(b.version||0),'Machine classification changed. Refresh first.',409);
 if(typeId&&typeId!==old?.type_id)check(await one(db,'SELECT id FROM machine_types WHERE id=? AND active=1',typeId),'Choose an enabled machine type.');
 const model=b.model===undefined?old?.model||'':str(b.model,120);
 const save=old?statement(db,'UPDATE project_machine_types SET type_id=?,model=?,version=version+1,updated_at=? WHERE project_id=? AND machine=? AND version=?',typeId,model,time,p.id,machine,old.version):statement(db,'INSERT INTO project_machine_types(project_id,machine,type_id,model,updated_at) VALUES(?,?,?,?,?)',p.id,machine,typeId,model,time);
 const r=await db.batch([save,statement(db,'UPDATE projects SET revision=revision+1 WHERE id=? AND changes()>0',p.id),guardedEvent(db,s,p.id,machine,'Machine classification saved',{type_id:typeId,model},'changes()>0',[])]);check(r[0].meta.changes>0,'Machine classification changed. Refresh first.',409);return json({ok:true});
}
export async function issueArchiveApi(c){
 const {request,db,p,s,all,one,body,json,role,statement,machineAllowed,issuePartAccess}=c,segments=c.segments,id=segments[3],restore=segments[4]==='restore',time=new Date().toISOString();role(s,'team_lead','engineer');
 if(request.method==='GET'){
  const rows=await all(db,'SELECT * FROM issues WHERE project_id=? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC',p.id),sources=new Map((await issueSources(db,p.id,rows.map(r=>r.part_id))).filter(r=>machineAllowed(s,JSON.parse(r.data).machine)).map(r=>[r.id,r]));
  return json({issues:rows.filter(r=>sources.has(r.part_id)&&(s.role==='team_lead'||r.owner===s.name)).map(r=>({...issueView(r,s.role),deleted_at:r.deleted_at,deleted_by:r.deleted_by,part:relatedPartView({id:r.part_id,...JSON.parse(sources.get(r.part_id).data)})}))});
 }
 const b=await body(request),row=await one(db,'SELECT * FROM issues WHERE id=? AND project_id=?',id,p.id);check(row,'Issue not found.',404);await issuePartAccess(db,s,p.id,row.part_id);
 const d=JSON.parse(row.data);check(s.role==='team_lead'||row.owner===s.name&&['Pending','Changes requested'].includes(d.approval),'Only Administration can archive or restore approved issues.',403);check(b.version===row.version,'Issue changed. Refresh first.',409);check(restore?!!row.deleted_at:!row.deleted_at,restore?'Issue is not archived.':'Issue already archived.',409);
 const mutation=crypto.randomUUID(),guard='EXISTS(SELECT 1 FROM issues WHERE id=? AND mutation=?)',r=await db.batch([statement(db,'UPDATE issues SET deleted_at=?,deleted_by=?,version=version+1,mutation=? WHERE id=? AND project_id=? AND version=?',restore?null:time,restore?null:s.name,mutation,id,p.id,row.version),statement(db,'UPDATE projects SET revision=revision+1 WHERE id=? AND '+guard,p.id,id,mutation),guardedEvent(db,s,p.id,id,restore?'Issue restored':'Issue archived',{part_id:row.part_id},guard,[id,mutation])]);check(r[0].meta.changes>0,'Issue changed. Refresh first.',409);return json({ok:true});
}
