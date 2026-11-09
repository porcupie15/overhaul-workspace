import {check,str} from './domain.mjs';
const MAX=10*1024*1024;
const publicRow=({object_key,...r},role)=>{if(role==='customer')delete r.uploaded_by;return {...r,customer_visible:!!r.customer_visible};};
export function fileType(b) {
  if(b.length>=8 && [137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
  if(b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
  const ascii=(a,z)=>String.fromCharCode(...b.slice(a,z));
  if(b.length>=12&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'image/webp';
  if(ascii(0,5)==='%PDF-')return 'application/pdf';
  return null;
}
export async function bounded(request) {
  check(Number(request.headers.get('content-length')||0)<=MAX+65536,'File must be 10 MB or smaller.',413);
  check(request.body,'Select a file.');
  const reader=request.body.getReader(),chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX+65536){await reader.cancel();check(false,'File must be 10 MB or smaller.',413);}chunks.push(value);}
  return new Response(new Blob(chunks),{headers:{'Content-Type':request.headers.get('content-type')||''}}).formData();
}
export async function attachmentApi({request,env,p,s,entityId,download,partAccess,json,body,role,statement,event,all,one,run}) {
  const db=env.DB,id=p.id,method=request.method;
  async function accessible(row) {
    check(row && row.project_id===id && (s.role!=='customer'||row.customer_visible),'Attachment not found.',404);
    if(row.checklist_item_id)await partAccess(db,s,id,row.checklist_item_id);
    else check(s.role!=='engineer'||s.all_machines,'Project files require All machines access.',403);
    return row;
  }
  if(method==='GET'&&!entityId){
    const url=new URL(request.url),limit=Number(url.searchParams.get('limit')||30);
    check(Number.isInteger(limit)&&limit>=1&&limit<=100,'Choose a page size from 1 to 100.');
    let cursor;try{cursor=url.searchParams.has('cursor')?JSON.parse(url.searchParams.get('cursor')):null;}catch{check(false,'Invalid page cursor.');}
    check(!cursor||(Array.isArray(cursor)&&cursor.length===2&&cursor.every(v=>typeof v==='string'&&v.length<200)),'Invalid page cursor.');
    const args=[id];let where='a.project_id=?';
    if(s.role==='customer')where+=' AND a.customer_visible=1';
    // Enforce the part's current machine assignment before pagination.
    where+=` AND (a.checklist_item_id IS NULL ${s.role==='engineer'&&!s.all_machines?'AND 0':''} OR EXISTS(SELECT 1 FROM parts WHERE parts.id=a.checklist_item_id AND parts.project_id=a.project_id AND json_extract(parts.data,'$.machine') NOT IN (SELECT value FROM json_each(?))${s.role==='engineer'&&!s.all_machines?" AND json_extract(parts.data,'$.machine') IN (SELECT value FROM json_each(?))":''}))`;
    args.push(p.removed_machines||'[]');if(s.role==='engineer'&&!s.all_machines)args.push(JSON.stringify(s.machines));
    if(cursor){where+=' AND (a.created_at,a.id)<(?,?)';args.push(...cursor);}
    const rows=await all(db,`SELECT a.* FROM attachments a WHERE ${where} ORDER BY a.created_at DESC,a.id DESC LIMIT ?`,...args,limit+1);
    const more=rows.length>limit,items=rows.slice(0,limit),last=items.at(-1);
    return json({attachments:items.map(r=>publicRow(r,s.role)),nextCursor:more?JSON.stringify([last.created_at,last.id]):null});
  }
  if(method==='POST'&&!entityId){
    role(s,'team_lead','engineer');check(env.BUCKET,'File storage is not connected.',503);
    const form=await bounded(request),file=form.get('file'),part=str(form.get('checklist_item_id'),160)||null;
    check(file&&typeof file.arrayBuffer==='function'&&file.size>0,'Select a non-empty file.');check(file.size<=MAX,'File must be 10 MB or smaller.',413);
    if(part)await partAccess(db,s,id,part);else check(s.role!=='engineer'||s.all_machines,'Choose a checklist part for this file.',403);
    const bytes=new Uint8Array(await file.arrayBuffer()),type=fileType(bytes);check(type,'Use a JPEG, PNG, WebP or PDF file.');
    check(!file.type||file.type===type,'File contents do not match its type.');
    const aid=crypto.randomUUID(),key='attachments/'+id+'/'+aid,time=new Date().toISOString();
    const filename=str(file.name,260).replace(/[\x00-\x1f\x7f/\\]/g,'_')||'attachment';
    await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:type}});
    try {
      const result=await db.batch([
        statement(db,`INSERT INTO attachments(id,project_id,checklist_item_id,uploaded_by,object_key,filename,content_type,size_bytes,created_at)
          SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND status='Active' AND deleted_at IS NULL
            AND (? IS NULL OR EXISTS(SELECT 1 FROM parts WHERE parts.id=? AND parts.project_id=projects.id
              AND json_extract(parts.data,'$.machine') NOT IN (SELECT value FROM json_each(projects.removed_machines)))))`,aid,id,part,s.name,key,filename,type,file.size,time,id,part,part),
        statement(db,'UPDATE projects SET revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND changes()=1',time,s.name,id)]);
      check(result[0].meta.changes===1,'Project changed. Refresh before uploading again.',409);
    }catch(e){try{await env.BUCKET.delete(key);}catch{await run(db,'INSERT OR IGNORE INTO file_cleanup(key,created_at) VALUES(?,?)',key,time);}throw e;}
    return json({ok:true,id:aid},201);
  }
  const row=await accessible(await one(db,'SELECT * FROM attachments WHERE id=? AND project_id=?',entityId,id));
  if(method==='GET'&&download){
    check(env.BUCKET,'File storage is not connected.',503);const object=await env.BUCKET.get(row.object_key);check(object,'Attachment not found.',404);
    return new Response(object.body,{headers:{'Content-Type':row.content_type,'Content-Length':String(row.size_bytes),
      'Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(row.filename).replace(/'/g,'%27')}`,
      'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
  }
  if(method==='PUT'){
    role(s,'team_lead');const b=await body(request);check(typeof b.customer_visible==='boolean','Choose file visibility.');
    await db.batch([statement(db,'UPDATE attachments SET customer_visible=? WHERE id=?',b.customer_visible?1:0,row.id),
      statement(db,'UPDATE projects SET revision=revision+1,updated_at=?,updated_by=? WHERE id=?',new Date().toISOString(),s.name,id),
      event(db,s,id,row.id,'Attachment visibility updated',{shared:b.customer_visible})]);return json({ok:true});
  }
  if(method==='DELETE'){
    role(s,'team_lead','engineer');check(s.role==='team_lead'||row.uploaded_by===s.name,'Only the uploader or Team Lead can delete this file.',403);
    // Durable outbox makes R2 deletion retryable without exposing orphan objects.
    await db.batch([statement(db,'INSERT OR IGNORE INTO file_cleanup(key,created_at) VALUES(?,?)',row.object_key,new Date().toISOString()),
      statement(db,'DELETE FROM attachments WHERE id=?',row.id),statement(db,'UPDATE projects SET revision=revision+1,updated_at=?,updated_by=? WHERE id=?',new Date().toISOString(),s.name,id),event(db,s,id,row.id,'Attachment deleted')]);
    if(env.BUCKET)try{await env.BUCKET.delete(row.object_key);await run(db,'DELETE FROM file_cleanup WHERE key=?',row.object_key);}catch{}
    return json({ok:true});
  }
  check(false,'Method not allowed.',405);
}
