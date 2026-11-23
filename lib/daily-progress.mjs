import {check,dateValid,issueView,relatedPartView} from './domain.mjs';
import {bangkokDate,taskMetrics} from './work-domain.mjs';

export async function dailyProgressDataset({db,p,s,date,all,one,machineAllowed}){
 check(dateValid(date)&&date>=p.start_date&&date<=bangkokDate(),'Choose a report date from the project start through today.');
 const customer=s.role==='customer';
 const tasks=(await all(db,`SELECT id,machine,title,start_date,planned_days FROM work_tasks
  WHERE project_id=? AND deleted_at IS NULL ORDER BY machine,start_date,created_at,id`,p.id)).filter(task=>machineAllowed(s,task.machine));
 const sourceMachines=(await all(db,"SELECT DISTINCT json_extract(data,'$.machine') AS machine FROM parts WHERE project_id=?",p.id)).map(row=>row.machine).filter(machine=>machine&&machineAllowed(s,machine));
 const machineScope=[...new Set([...sourceMachines,...tasks.map(task=>task.machine)])].sort();
 const updates=tasks.length?await all(db,`SELECT task_id,MAX(progress) AS progress,
   MAX(CASE WHEN report_date<? THEN progress END) AS previous,
   MAX(CASE WHEN report_date=? THEN progress END) AS recorded,
   MIN(CASE WHEN progress=100 THEN report_date END) AS completed_date,MAX(report_date) AS last_update
  FROM task_progress WHERE project_id=? AND report_date<=? AND task_id IN (SELECT value FROM json_each(?))
  GROUP BY task_id`,date,date,p.id,date,JSON.stringify(tasks.map(task=>task.id))):[];
 const byTask=new Map(updates.map(update=>[update.task_id,update]));
 const dailyTasks=tasks.map(task=>{
  const update=byTask.get(task.id);
  const metrics=taskMetrics({...task,progress:update?.progress??0},date);
  return {...task,planned:metrics.plannedPercent,planned_end:metrics.plannedEnd,
   progress:update?.progress??null,previous:update?.previous??null,
   recorded:update?.recorded??null,completed_date:update?.completed_date??null,last_update:update?.last_update??null};
 });
 const titles=new Map(tasks.map(task=>[task.id,task.title]));
 const entries=(await all(db,`SELECT id,machine,task_id,report_date,external_comment${customer?'':',internal_comment'},
  CASE WHEN substr(owner_key,1,9)='customer:' THEN 'Customer' ELSE 'Krones' END AS comment_side
  FROM work_entries WHERE project_id=? AND report_date BETWEEN ? AND ?
  ORDER BY report_date,machine,created_at,id`,p.id,p.start_date,date)).filter(entry=>machineAllowed(s,entry.machine)&&(!entry.task_id||titles.has(entry.task_id)))
  .map(({task_id,...entry})=>({...entry,task:titles.get(task_id)||''}));
 const photos=entries.length?await all(db,`SELECT id,entry_id,customer_visible FROM work_photos
  WHERE project_id=? AND deleted_at IS NULL AND entry_id IN (SELECT value FROM json_each(?))
  ${customer?'AND customer_visible=1':''} ORDER BY created_at,id`,p.id,JSON.stringify(entries.map(entry=>entry.id))):[];
 const photoEntries=new Set(photos.map(photo=>photo.entry_id));
 const visibleEntries=entries.filter(entry=>entry.external_comment||entry.internal_comment||photoEntries.has(entry.id));
 const machineTypes=(await all(db,'SELECT a.*,t.name AS type_name FROM project_machine_types a LEFT JOIN machine_types t ON t.id=a.type_id WHERE a.project_id=?',p.id)).filter(row=>machineAllowed(s,row.machine));
 const site=await one(db,'SELECT name FROM sites WHERE id=?',p.site_id||'legacy');
 const end=new Date(Date.parse(date+'T00:00:00+07:00')+86400000).toISOString();
 const cutoff=new Date(Math.min(Date.parse(end),Date.now()+1)).toISOString();
 const coverage=await one(db,'SELECT started_at FROM history_coverage WHERE id=1');
 const issueHistoryAvailable=!!coverage?.started_at&&cutoff>coverage.started_at;
 const issueRows=issueHistoryAvailable?await all(db,`
  SELECT (SELECT h.snapshot FROM record_history h
    WHERE h.project_id=e.project_id AND h.kind=e.kind AND h.entity_id=e.entity_id AND h.recorded_at<?
    ORDER BY h.recorded_at DESC,h.seq DESC LIMIT 1) AS snapshot,
    i.data AS current_data,i.part_id AS current_part_id,i.deleted_at AS current_deleted
  FROM history_entities e LEFT JOIN issues i ON i.project_id=e.project_id AND i.id=e.entity_id
  WHERE e.project_id=? AND e.kind='issues'`,cutoff,p.id):[];
 const issues=issueRows.flatMap(row=>{
  if(!row.snapshot)return [];
  const record=JSON.parse(row.snapshot);
  if(record.deleted_at||!record.source_part)return [];
  const source=typeof record.source_part==='string'?JSON.parse(record.source_part):record.source_part;
  if(!machineAllowed(s,source.machine))return [];
  record.data=typeof record.data==='string'?record.data:JSON.stringify(record.data);
  const visible=issueView(record,s.role);
  if(customer){
   if(!row.current_data||row.current_deleted||!visible.customer_comment_shared)return [];
   const published=issueView({id:record.id,part_id:row.current_part_id,data:row.current_data},'customer');
   if(!published.customer_comment_shared||published.part_id!==record.part_id||
      published.customer_summary!==visible.customer_summary||
      JSON.stringify(published.follow_up)!==JSON.stringify(visible.follow_up))return [];
  }
  return [{id:record.id,machine:source.machine,part:relatedPartView({id:record.part_id,...source}),type:visible.type,
    severity:visible.severity,status:visible.status,summary:customer?visible.customer_summary:visible.details,
    follow_up:visible.follow_up??null}];
 });
 return {reportMeta:{mode:'daily',date,issueHistoryAvailable,machineScopeBasis:'Current authorized project scope; progress cut off at the selected report date'},project:{id:p.id,name:p.name,start_date:p.start_date,end_date:p.end_date,simulated:p.simulated},site,machineTypes,machineScope,tasks:dailyTasks,entries:visibleEntries,photos,issues};
}

