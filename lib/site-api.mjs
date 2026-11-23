import {productionLine} from './production-line.mjs';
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
  const result=await run(db,"UPDATE sites SET deleted_at=?,version=version+1 WHERE id=? AND version=? AND NOT EXISTS(SELECT 1 FROM projects WHERE COALESCE(site_id,'legacy')=sites.id)",new Date().toISOString(),id,b.version);check(result.meta.changes>0,'Site changed. Refresh first.',409);return json({ok:true});
 }
 if(id&&resource==='restore'&&method==='PUT'){role(s,'team_lead');const r=await run(db,'UPDATE sites SET deleted_at=NULL,version=version+1 WHERE id=? AND deleted_at IS NOT NULL',id);check(r.meta.changes>0,'Deleted site not found.',404);return json({ok:true});}
 if(!id&&url.searchParams.get('deleted')==='1'){role(s,'team_lead');check(method==='GET','Method not allowed.',405);return json({sites:await all(db,'SELECT * FROM sites WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')});}
 if((!id&&method==='POST')||(id&&!resource&&method==='PUT')){
  role(s,'team_lead');const b=await body(request),name=str(b.name,180),key=name.normalize('NFKC').toLowerCase();check(name,'Enter a site name.');
  const existing=await one(db,'SELECT id FROM sites WHERE name_key=?',key);check(!existing||existing.id===id,'A site with this name already exists, including deleted sites. Restore it instead.',409);
  const time=new Date().toISOString();
  if(id){check(Number.isInteger(b.version),'Refresh the site before editing.',409);const r=await run(db,'UPDATE sites SET name=?,name_key=?,version=version+1,updated_at=? WHERE id=? AND version=?',name,key,time,id,b.version);check(r.meta.changes>0,'Site changed on another device. Refresh first.',409);return json({ok:true});}
  const siteId=crypto.randomUUID();await run(db,'INSERT INTO sites(id,name,name_key,created_at,updated_at) VALUES(?,?,?,?,?)',siteId,name,key,time,time);return json({id:siteId},201);
 }
 check(method==='GET','Method not allowed.',405);
 const grouped=url.searchParams.get('grouped')==='1';
 const requestedYears=url.searchParams.getAll('years');
 check(requestedYears.length<=50,'Choose up to 50 service years.');
 const month=url.searchParams.get('month')||'';
 const periods=requestedYears.length
  ? requestedYears.map(year=>servicePeriod(year,month))
  : [servicePeriod(url.searchParams.get('year')||'',month)];
 check(!requestedYears.includes(''),'Choose a valid year.');
 let projects=(await all(db,`SELECT * FROM projects WHERE deleted_at IS NULL ${id?"AND COALESCE(site_id,'legacy')=? ":''}${s.role==='customer'?'AND customer_visible=1 ':''}ORDER BY start_date DESC,id DESC`,...(id?[id]:[]))).filter(p=>projectAllowed(s,p.id)).map(p=>({...p,site_id:p.site_id||'legacy'}));
 if(s.role==='engineer'&&!s.all_machines){const visible=[];for(const p of projects){const scope=machineScope(s,p);if(await one(db,`SELECT 1 AS found FROM parts WHERE project_id=? AND ${scope.sql} LIMIT 1`,p.id,...scope.args))visible.push(p);}projects=visible;}
 if(!id){const sites=await all(db,'SELECT * FROM sites WHERE deleted_at IS NULL ORDER BY name');return json({sites:sites.filter(site=>s.role==='team_lead'||projects.some(p=>p.site_id===site.id)).map(site=>({...site,project_count:projects.filter(p=>p.site_id===site.id).length}))});}
 const site=await one(db,'SELECT * FROM sites WHERE id=?',id);check(site&&(s.role==='team_lead'||projects.length),'Site not found.',404);
 const filtered=projects.filter(p=>periods.some(period=>{
  if(!period)return true;
  if(grouped)return p.start_date.startsWith(period.start.slice(0,4))&&p.start_date<=period.end&&p.end_date>=period.start;
  return p.start_date<=period.end&&p.end_date>=period.start;
 }));
 if(resource==='machines'){
  const machines=new Map();
  const includeCatalogue=grouped&&s.role!=='customer';
  for(const p of filtered){
   const scope=machineScope(s,p),scoped=scope.sql.replaceAll("json_extract(parts.data,'$.machine')",'machine');
   const catalogue=includeCatalogue?` UNION SELECT DISTINCT machine FROM parts_catalog WHERE project_id=? AND ${scoped}`:'';
   const rows=await cached(db,JSON.stringify(['site-machine-labels',p.id,p.revision,scopeKey(s),includeCatalogue]),()=>all(db,
    `SELECT a.*,scope.machine AS scoped_machine,t.name AS type_name FROM (SELECT DISTINCT machine FROM part_totals parts WHERE project_id=? AND n>0 AND ${scoped}${catalogue}) scope LEFT JOIN project_machine_types a ON a.project_id=? AND a.machine=scope.machine LEFT JOIN machine_types t ON t.id=a.type_id`,
    p.id,...scope.args,...(includeCatalogue?[p.id,...scope.args]:[]),p.id));
   const line=productionLine(p.name);
   for(const row of rows){
    const prior=machines.get(row.scoped_machine)||{machine:row.scoped_machine,visits:0,latest_start:p.start_date,type_name:row.type_name||'',model:row.model||'',years:[],lines:[]};
    prior.visits++;
    if(line&&!prior.lines.includes(line))prior.lines.push(line);
    const year=p.start_date.slice(0,4);
    if(!prior.years.includes(year))prior.years.push(year);
    machines.set(row.scoped_machine,prior);
   }
  }
  return json({site,machines:[...machines.values()].sort((a,b)=>a.machine.localeCompare(b.machine))});
 }
 if(resource==='history'){
  const machine=str(url.searchParams.get('machine'),160),material=str(url.searchParams.get('material'),160),limit=Number(url.searchParams.get('limit')||30);check(machine,'Choose a machine.');check(Number.isInteger(limit)&&limit>=1&&limit<=100,'Choose a page size from 1 to 100.');
  if(s.role==='engineer'&&!s.all_machines)check(s.machines.includes(machine),'Machine not found.',404);
  let cursor=null;try{cursor=url.searchParams.get('cursor')?JSON.parse(url.searchParams.get('cursor')):null;}catch{check(false,'Invalid history cursor.');}
  const record=(row)=>({...recordView(row,s.role),visit:{id:row.project_id,name:row.visit_name,start_date:row.visit_start,end_date:row.visit_end,status:row.visit_status}});
  check(!cursor||Array.isArray(cursor)&&(grouped
   ? cursor.length===2&&cursor.every(value=>typeof value==='string'&&value.length<=300)
   : cursor.length===3&&typeof cursor[0]==='string'&&cursor[0].length===10&&typeof cursor[1]==='string'&&cursor[1].length<=160&&Number.isSafeInteger(cursor[2])),'Invalid history cursor.');
  const withCategories=grouped&&!cursor&&url.searchParams.get('categories')==='1';
  if(!filtered.length)return json({site,machine,records:[],nextCursor:null,...withCategories?{categories:[]}: {}});
  const args=[JSON.stringify(filtered.map(p=>p.id)),machine];
  let where=`p.id IN (SELECT value FROM json_each(?)) AND json_extract(parts.data,'$.machine')=? AND json_extract(parts.data,'$.machine') NOT IN (SELECT value FROM json_each(p.removed_machines))`;
  if(grouped){
   const includeCatalogue=s.role!=='customer';
   const visitFields='p.name AS visit_name,p.start_date AS visit_start,p.end_date AS visit_end,p.status AS visit_status';
   const source=`WITH history AS (
    SELECT parts.id,parts.project_id,parts.data,parts.version,parts.modified_at,parts.owner,
     json_extract(parts.data,'$.material') AS material,COALESCE(json_extract(parts.data,'$.category'),'') AS category,
     json_extract(parts.data,'$.designation') AS designation,${visitFields},0 AS catalogue_only
    FROM projects p JOIN parts ON parts.project_id=p.id WHERE ${where}
    ${includeCatalogue?`UNION ALL
    SELECT c.id,c.project_id,c.data,NULL,NULL,NULL,c.material,c.category,c.designation,${visitFields},1
    FROM projects p JOIN parts_catalog c ON c.project_id=p.id
    WHERE p.id IN (SELECT value FROM json_each(?)) AND c.machine=?
     AND c.machine NOT IN (SELECT value FROM json_each(p.removed_machines))
     AND NOT EXISTS (
      SELECT 1 FROM parts current WHERE current.project_id=c.project_id
       AND json_extract(current.data,'$.machine')=c.machine AND json_extract(current.data,'$.material')=c.material
       AND (current.id=c.id OR (
        COALESCE(json_extract(c.data,'$.order_no'),'')<>''
        AND json_extract(current.data,'$.order_no')=json_extract(c.data,'$.order_no')
        AND COALESCE(json_extract(current.data,'$.order_pos'),'')=COALESCE(json_extract(c.data,'$.order_pos'),'')
        AND COALESCE(json_extract(current.data,'$.category'),'')=c.category
       ))
     )`:''}
   )`;
   const bindings=includeCatalogue?[...args,...args]:args;
   const search=material?' AND (instr(lower(material),lower(?))>0 OR instr(lower(designation),lower(?))>0 OR instr(lower(category),lower(?))>0)':'';
   const category=str(url.searchParams.get('category'),300);
   const groupsPromise=all(db,`${source} SELECT material,category FROM history WHERE 1=1${search}${category?' AND category=?':''}
    ${cursor?'AND (material,category)>(?,?)':''} GROUP BY 1,2 ORDER BY 1,2 LIMIT ?`,
    ...bindings,...(material?[material,material,material]:[]),...(category?[category]:[]),...(cursor||[]),limit+1);
   const categoriesPromise=withCategories?cached(db,JSON.stringify(['history-categories',scopeKey(s),machine,filtered.map(p=>[p.id,p.revision])]),async()=>{
    const rows=await all(db,source+" SELECT DISTINCT category FROM history WHERE category<>'' ORDER BY category COLLATE NOCASE,category",...bindings);
    return rows.map(row=>row.category);
   }):null;
   const [groups,categories]=await Promise.all([groupsPromise,categoriesPromise]);
   const page=groups.slice(0,limit),last=page.at(-1);
   const rows=page.length?await all(db,`${source} SELECT * FROM history WHERE (material,category) IN
     (SELECT json_extract(value,'$.material'),json_extract(value,'$.category') FROM json_each(?))
    ORDER BY material,category,visit_start DESC,project_id,catalogue_only,id`,...bindings,JSON.stringify(page)):[];
   const records=rows.map(row=>{
    const entry=record(row);
    if(!row.catalogue_only)return entry;
    const {material,designation,category,quantity,ordered,order_no,order_pos}=entry;
    return {id:'catalogue:'+row.id,material,designation,category,quantity,ordered:order_no?ordered:null,order_no,order_pos,visit:entry.visit,catalogue_only:true};
   });
   return json({site,machine,records,...withCategories?{categories}:{},nextCursor:groups.length>limit?JSON.stringify([last.material,last.category]):null});
  }
  if(material){where+=" AND json_extract(parts.data,'$.material')=?";args.push(material);}
  if(cursor){where+=' AND (p.start_date,p.id,parts.rowid)<(?,?,?)';args.push(...cursor);}
  const rows=await all(db,`SELECT parts.*,parts.rowid AS history_key,p.name AS visit_name,p.start_date AS visit_start,p.end_date AS visit_end,p.status AS visit_status FROM projects p JOIN parts ON parts.project_id=p.id WHERE ${where} ORDER BY p.start_date DESC,p.id DESC,parts.rowid DESC LIMIT ?`,...args,limit+1);
  const items=rows.slice(0,limit),last=items.at(-1);
  return json({site,machine,records:items.map(record),nextCursor:rows.length>limit?JSON.stringify([last.visit_start,last.project_id,last.history_key]):null});
 }
 check(false,'Endpoint not found.',404);
}
