import {checklistMachineSql} from './dashboard.mjs';
import {operationalMachineSql} from './operational-machines.mjs';
import {check,dateValid} from './domain.mjs';
import {addDays,bangkokDate} from './work-domain.mjs';

function monthIndex(value){
 const [year,month]=value.split('-').map(Number);
 return year*12+month;
}

export async function portfolioDashboard({request,db,all,json}){
 check(request.method==='GET','Method not allowed.',405);
 const params=new URL(request.url).searchParams;
 const today=bangkokDate(),from=params.get('from')||today.slice(0,4)+'-01';
 const to=params.get('to')||today.slice(0,4)+'-12',site=params.get('site')||'';
 check([from,to].every(month=>/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&dateValid(month+'-01')&&month>='1900-01'&&month<='9998-12')
  &&from<=to&&monthIndex(to)-monthIndex(from)<36,'Choose an inclusive month range of up to 36 months.');
 const [lastYear,lastMonth]=to.split('-').map(Number);
 const start=from+'-01',end=new Date(Date.UTC(lastYear,lastMonth,0)).toISOString().slice(0,10);
 const [sites,years,rows]=await Promise.all([
  all(db,'SELECT id,name FROM sites WHERE deleted_at IS NULL ORDER BY name'),
  all(db,`SELECT MIN(substr(start_date,1,4)) AS first,MAX(substr(end_date,1,4)) AS last
   FROM projects WHERE deleted_at IS NULL`),
  all(db,`WITH visits AS MATERIALIZED (
   SELECT p.id,p.name,p.status,p.start_date,p.end_date,p.removed_machines,s.id AS site_id,s.name AS site_name
   FROM projects p JOIN sites s ON s.id=COALESCE(p.site_id,'legacy') AND s.deleted_at IS NULL
   WHERE p.deleted_at IS NULL AND p.start_date<=? AND p.end_date>=?
   ${site?"AND COALESCE(p.site_id,'legacy')=?":''}
  ), tasks AS (
   SELECT p.id,COUNT(*) AS task_total,SUM(t.progress>=100) AS task_done,
    SUM(t.progress<100 AND date(t.start_date,(t.planned_days-1)||' days')<?) AS overdue_tasks,
    SUM(t.progress>=100 AND t.completed_date>date(t.start_date,(t.planned_days-1)||' days')) AS late_tasks
   FROM visits p CROSS JOIN work_tasks t ON t.project_id=p.id
   WHERE t.deleted_at IS NULL AND ${operationalMachineSql('t.machine')} AND t.machine NOT IN (SELECT value FROM json_each(p.removed_machines))
   GROUP BY p.id
  ), parts AS (
   SELECT p.id,SUM(t.n) AS part_total,SUM(CASE WHEN t.status='Done' THEN t.n ELSE 0 END) AS part_done,
    SUM(CASE WHEN t.status='Blocked' THEN t.n ELSE 0 END) AS blocked_parts
   FROM visits p CROSS JOIN part_totals t ON t.project_id=p.id
   WHERE ${checklistMachineSql('t.machine')} AND t.machine NOT IN (SELECT value FROM json_each(p.removed_machines))
   GROUP BY p.id
  ), issues AS (
   SELECT p.id,SUM(t.n) AS open_issues,SUM(CASE WHEN t.severity IN ('High','Critical') THEN t.n ELSE 0 END) AS serious_issues
   FROM visits p CROSS JOIN issue_totals t ON t.project_id=p.id
   WHERE t.status<>'Resolved' AND ${operationalMachineSql('t.machine')} AND t.machine NOT IN (SELECT value FROM json_each(p.removed_machines))
   GROUP BY p.id
  )
  SELECT p.id,p.name,p.status,p.start_date,p.end_date,p.site_id,p.site_name,
   CASE WHEN p.status='Finished' THEN NULLIF(MAX(
    COALESCE((SELECT date(a.created_at,'+7 hours') FROM audit a WHERE a.project_id=p.id
     AND a.action='Project Finished' ORDER BY a.created_at DESC LIMIT 1),''),
    COALESCE((SELECT date(h.recorded_at,'+7 hours') FROM (
     SELECT recorded_at,origin,json_extract(snapshot,'$.status') AS status,
      LAG(json_extract(snapshot,'$.status')) OVER (ORDER BY recorded_at,seq) AS previous_status
     FROM record_history WHERE project_id=p.id AND kind='projects' AND entity_id=p.id
    ) h WHERE h.origin='change' AND h.status='Finished' AND h.previous_status='Active'
    ORDER BY h.recorded_at DESC LIMIT 1),'')
   ),'') END AS recorded_finish,
   EXISTS(SELECT 1 FROM audit a WHERE a.project_id=p.id AND a.action='Simulated service records') AS simulated,
   COALESCE(t.task_total,0) AS task_total,COALESCE(t.task_done,0) AS task_done,
   COALESCE(t.overdue_tasks,0) AS overdue_tasks,COALESCE(t.late_tasks,0) AS late_tasks,
   COALESCE(c.part_total,0) AS part_total,COALESCE(c.part_done,0) AS part_done,
   COALESCE(c.blocked_parts,0) AS blocked_parts,COALESCE(i.open_issues,0) AS open_issues,
   COALESCE(i.serious_issues,0) AS serious_issues
  FROM visits p LEFT JOIN tasks t ON t.id=p.id LEFT JOIN parts c ON c.id=p.id LEFT JOIN issues i ON i.id=p.id
  ORDER BY p.end_date,p.name,p.id`,end,start,...site?[site]:[],today)
 ]);
 const dueSoon=addDays(today,14);
 const projects=rows.map(row=>{
  const delivery=row.status==='Finished'?
   (!row.recorded_finish?'finish_unknown':row.recorded_finish<=row.end_date?'on_time':'late'):
   row.end_date<today?'overdue':row.end_date<=dueSoon?'due_soon':row.start_date>today?'upcoming':'active';
  return {...row,delivery,task_state:row.task_total===0?'no_plan':row.task_total===row.task_done?'complete':'incomplete'};
 });
 check(!site||sites.some(option=>option.id===site),'Site not found.',404);
 return json({sites,yearBounds:years[0],projects,start,end,today});
}
