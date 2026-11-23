import {check} from './domain.mjs';
export async function machineFiles({request,s,db,all,json,role}){
 role(s,'team_lead');check(request.method==='GET','Method not allowed.',405);
 const q=new URL(request.url).searchParams,where=['p.deleted_at IS NULL'],args=[];
 for(const [key,column]of [['site','p.site_id'],['project','p.id'],['year',"substr(p.start_date,1,4)"]])if(q.get(key)){where.push(column+'=?');args.push(q.get(key));}
 const offset=Math.max(0,Math.min(100000,Number(q.get('offset'))||0));
 const rows=await all(db,`SELECT b.id,b.project_id,b.name,b.machine,b.digest,b.size,b.created_at,p.name project_name,p.site_id,COALESCE(s.name,'Unassigned projects') site_name,substr(p.start_date,1,4) year FROM import_backups b JOIN projects p ON p.id=b.project_id LEFT JOIN sites s ON s.id=p.site_id WHERE ${where.join(' AND ')} ORDER BY site_name,year DESC,project_name,b.name,b.id LIMIT 101 OFFSET ?`,...args,offset);
 const projects=await all(db,"SELECT p.id,p.name,p.site_id,substr(p.start_date,1,4) year,COALESCE(s.name,'Unassigned projects') site_name FROM projects p LEFT JOIN sites s ON s.id=p.site_id WHERE p.deleted_at IS NULL ORDER BY site_name,p.start_date DESC,p.name");
 return json({files:rows.slice(0,100),nextOffset:rows.length>100?offset+100:null,projects});
}
