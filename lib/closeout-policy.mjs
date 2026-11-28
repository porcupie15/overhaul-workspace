import {check} from './domain.mjs';
import {readOnsite} from './onsite-flow.mjs';

export async function closeoutHistory({db,p,s,all,json,role}){
 role(s,'team_lead');
 const rows=await all(db,'SELECT id,actor,reason,snapshot,created_at FROM project_closeout_overrides WHERE project_id=? ORDER BY created_at DESC,id DESC',p.id);
 return json({overrides:rows.map(r=>({...r,snapshot:JSON.parse(r.snapshot)}))});
}

export async function discloseCloseout(ctx,report){
 if(!ctx.p.closeout_override_id)return report;
 const row=await ctx.one(ctx.db,'SELECT id,created_at FROM project_closeout_overrides WHERE id=? AND project_id=?',ctx.p.closeout_override_id,ctx.p.id);
 if(row)report.currentCloseoutException={reference:row.id,closedAt:row.created_at,currentStateOnly:true};
 return report;
}

export async function closeoutLifecycle(ctx){
 const {request,db,p,s,body,json,role,one,statement,now,limited,failed,verifyPassword}=ctx;
 role(s,'team_lead');
 const b=await body(request);
 check(['Active','Finished'].includes(b.status),'Choose a valid project status.');
 check(Number(b.version)===p.revision,'Project changed on another device. Refresh first.',409);
 if(b.status===p.status)return json({ok:true});
 let gate=null,exception=null;
 if(b.status==='Finished'){
  gate=await readOnsite(ctx);
  const blocked=!gate.rows.length||gate.pending.length||gate.externalIssues.length;
  if(b.override){
   check(typeof b.override==='object'&&!Array.isArray(b.override),'Invalid closeout override.');
   const reason=typeof b.override.reason==='string'?b.override.reason.trim():'';
   check(reason.length>=20&&reason.length<=2000,'Explain the closeout exception in 20–2,000 characters.');
   const key=await limited(request,db),lead=await one(db,"SELECT password FROM role_credentials WHERE role='team_lead'");
   const password=b.override.password;
   if(typeof password!=='string'||password.length>128||!lead||!await verifyPassword(password,lead.password)){
    await failed(db,key);check(false,'Your current admin password was not accepted.',403);
   }
   exception={id:crypto.randomUUID(),reason,snapshot:{revision:p.revision,total:gate.rows.length,pending:gate.pending.map(r=>({id:r.part.id,machine:r.part.machine,material:r.part.material,status:r.part.status,replaced:r.part.replaced??null,state:r.state,next:r.next,issueIds:r.open.map(i=>i.id),handoffPending:!!r.f.handoff})),externalIssues:gate.externalIssues.map(i=>({id:i.id,partId:i.partId,status:i.status,severity:i.severity}))}};
  }else check(!blocked,`Closeout blocked: ${gate.pending.length} part record(s) and ${gate.externalIssues.length} catalogue issue(s) require action.`,409);
 }
 const time=now();
 const writes=[];
 if(exception)writes.push(statement(db,`INSERT INTO project_closeout_overrides(id,project_id,actor,reason,snapshot,created_at)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND revision=? AND status='Active' AND deleted_at IS NULL)`,exception.id,p.id,s.name,exception.reason,JSON.stringify(exception.snapshot),time,p.id,p.revision));
 writes.push(statement(db,`INSERT INTO audit(id,project_id,entity_id,action,name,role,detail,created_at)
 SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND revision=? AND deleted_at IS NULL)`,crypto.randomUUID(),p.id,p.id,exception?'Project closed with admin override':'Project '+b.status,s.name,s.role,JSON.stringify(exception?{overrideId:exception.id,reason:exception.reason,pendingParts:exception.snapshot.pending.length,externalIssues:exception.snapshot.externalIssues.length}:{}),time,p.id,p.revision));
 writes.push(statement(db,'UPDATE projects SET status=?,closeout_override_id=?,workflow_enabled=1,revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND revision=? AND deleted_at IS NULL',b.status,exception?.id||null,time,s.name,p.id,p.revision));
 const results=await db.batch(writes);
 check(results.at(-1).meta.changes>0,'Project changed on another device. Refresh first.',409);
 return json({ok:true,overrideId:exception?.id||null});
}
