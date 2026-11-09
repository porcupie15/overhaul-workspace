import {check,str,recordView} from './domain.mjs';
import {cached,scopeKey,machineScope} from './dashboard.mjs';

export function servicePeriod(year,month){
 check(!year||/^\d{4}$/.test(year)&&Number(year)>=1900&&Number(year)<=9999,'Choose a valid year.');
 check(!month||/^(0?[1-9]|1[0-2])$/.test(month),'Choose a valid month.');
 check(!month||year,'Choose a year before choosing a month.');
 if(!year)return null;
 const y=Number(year),m=month?Number(month):null;
 return {start:`${year}-${m?String(m).padStart(2,'0'):'01'}-01`,end:m?`${year}-${String(m).padStart(2,'0')}-${new Date(Date.UTC(y,m,0)).getUTCDate()}`:`${year}-12-31`};
}

export async function siteApi({request,segments,s,db,all,one,run,json,body,role,projectAllowed}){
 const method=request.method,id=segments[1],resource=segments[2],url=new URL(request.url);
 if(id&&!resource&&method==='DELETE'){
  role(s,'team_lead');check(id!=='legacy','The Unassigned projects site cannot be deleted.');const site=await one(db,'SELECT * FROM sites WHERE id=? AND deleted_at IS NULL',id);check(site,'Site not found.',404);const b=await body(request);check(b.confirm===site.name,'Type the site name to confirm deletion.');check((await one(db,"SELECT COUNT(*) AS n FROM projects WHERE COALESCE(site_id,'legacy')=?",id)).n===0,'Only empty sites can be deleted. Move all projects, including deleted projects, first.',409);
  const result=await run(db,"UPDATE sites SET deleted_at=?,version=version+1 WHERE id=? AND version=? AND NOT EXISTS(SELECT 1 FROM projects WHERE COALESCE(site_id,'legacy')=sites.id)",new Date().toISOString(),id,b.version);check(result.meta.changes===1,'Site changed. Refresh first.',409);return json({ok:true});
 }
 if(id&&resource==='restore'&&method==='PUT'){role(s,'team_lead');const r=await run(db,'UPDATE sites SET deleted_at=NULL,version=version+1 WHERE id=? AND deleted_at IS NOT NULL',id);check(r.meta.changes===1,'Deleted site not found.',404);return json({ok:true});}
 if(!id&&url.searchParams.get('deleted')==='1'){role(s,'team_lead');check(method==='GET','Method not allowed.',405);return json({sites:await all(db,'SELECT * FROM sites WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')});}
 if((!id&&method==='POST')||(id&&!resource&&method==='PUT')){
  role(s,'team_lead');const b=await body(request),name=str(b.name,180),key=name.normalize('NFKC').toLowerCase();check(name,'Enter a site name.');
  const existing=await one(db,'SELECT id FROM sites WHERE name_key=?',key);check(!existing||existing.id===id,'A site with this name already exists, including deleted sites. Restore it instead.',409);
  const time=new Date().toISOString();
  if(id){check(Number.isInteger(b.version),'Refresh the site before editing.',409);const r=await run(db,'UPDATE sites SET name=?,name_key=?,version=version+1,updated_at=? WHERE id=? AND version=?',name,key,time,id,b.version);check(r.meta.changes===1,'Site changed on another device. Refresh first.',409);return json({ok:true});}
  const siteId=crypto.randomUUID();await run(db,'INSERT INTO sites(id,name,name_key,created_at,updated_at) VALUES(?,?,?,?,?)',siteId,name,key,time,time);return json({id:siteId},201);
 }
 check(method==='GET','Method not allowed.',405);
 const period=servicePeriod(url.searchParams.get('year')||'',url.searchParams.get('month')||'');
 let projects=(await all(db,`SELECT * FROM projects WHERE deleted_at IS NULL ${id?"AND COALESCE(site_id,'legacy')=? ":''}${s.role==='customer'?'AND customer_visible=1 ':''}ORDER BY start_date DESC,id DESC`,...(id?[id]:[]))).filter(p=>projectAllowed(s,p.id)).map(p=>({...p,site_id:p.site_id||'legacy'}));
 if(s.role==='engineer'&&!s.all_machines){const visible=[];for(const p of projects){const scope=machineScope(s,p);if(await one(db,`SELECT 1 AS found FROM parts WHERE project_id=? AND ${scope.sql} LIMIT 1`,p.id,...scope.args))visible.push(p);}projects=visible;}
 if(!id){const sites=await all(db,'SELECT * FROM sites WHERE deleted_at IS NULL ORDER BY name');return json({sites:sites.filter(site=>s.role==='team_lead'||projects.some(p=>p.site_id===site.id)).map(site=>({...site,project_count:projects.filter(p=>p.site_id===site.id).length}))});}
 const site=await one(db,'SELECT * FROM sites WHERE id=?',id);check(site&&(s.role==='team_lead'||projects.length),'Site not found.',404);
 const filtered=projects.filter(p=>!period||p.start_date<=period.end&&p.end_date>=period.start);
 if(resource==='machines'){
  const machines=new Map();for(const p of filtered){const scope=machineScope(s,p);const rows=await cached(db,JSON.stringify(['machines',p.id,p.revision,scopeKey(s)]),()=>all(db,`SELECT DISTINCT json_extract(parts.data,'$.machine') AS machine FROM parts WHERE project_id=? AND ${scope.sql}`,p.id,...scope.args));for(const row of rows){const prior=machines.get(row.machine)||{machine:row.machine,visits:0,latest_start:p.start_date};prior.visits++;machines.set(row.machine,prior);}}
  return json({site,machines:[...machines.values()].sort((a,b)=>a.machine.localeCompare(b.machine))});
 }
 if(resource==='history'){
  const machine=str(url.searchParams.get('machine'),160),material=str(url.searchParams.get('material'),160),limit=Number(url.searchParams.get('limit')||30);check(machine,'Choose a machine.');check(Number.isInteger(limit)&&limit>=1&&limit<=100,'Choose a page size from 1 to 100.');
  if(s.role==='engineer'&&!s.all_machines)check(s.machines.includes(machine),'Machine not found.',404);
  let cursor=null;try{cursor=url.searchParams.get('cursor')?JSON.parse(url.searchParams.get('cursor')):null;}catch{check(false,'Invalid history cursor.');}
  check(!cursor||Array.isArray(cursor)&&cursor.length===3&&typeof cursor[0]==='string'&&cursor[0].length===10&&typeof cursor[1]==='string'&&cursor[1].length<=160&&Number.isSafeInteger(cursor[2]),'Invalid history cursor.');
  if(!filtered.length)return json({site,machine,records:[],nextCursor:null});
  const args=[JSON.stringify(filtered.map(p=>p.id)),machine];
  let where=`p.id IN (SELECT value FROM json_each(?)) AND json_extract(parts.data,'$.machine')=? AND json_extract(parts.data,'$.machine') NOT IN (SELECT value FROM json_each(p.removed_machines))`;
  if(material){where+=" AND json_extract(parts.data,'$.material')=?";args.push(material);}
  if(cursor){where+=' AND (p.start_date,p.id,parts.rowid)<(?,?,?)';args.push(...cursor);}
  const rows=await all(db,`SELECT parts.*,parts.rowid AS history_key,p.name AS visit_name,p.start_date AS visit_start,p.end_date AS visit_end,p.status AS visit_status FROM projects p JOIN parts ON parts.project_id=p.id WHERE ${where} ORDER BY p.start_date DESC,p.id DESC,parts.rowid DESC LIMIT ?`,...args,limit+1);
  const items=rows.slice(0,limit),last=items.at(-1);
  return json({site,machine,records:items.map(row=>({...recordView(row,s.role),visit:{id:row.project_id,name:row.visit_name,start_date:row.visit_start,end_date:row.visit_end,status:row.visit_status}})),nextCursor:rows.length>limit?JSON.stringify([last.visit_start,last.project_id,last.history_key]):null});
 }
 check(false,'Endpoint not found.',404);
}
