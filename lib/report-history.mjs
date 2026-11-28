import {check,dateValid,projectView,recordView,issueView,summary,relatedPartView} from './domain.mjs';
import {bangkokDate,weightedProgress} from './work-domain.mjs';

const raw=s=>{const row=typeof s==='string'?JSON.parse(s):{...s};if(row.data&&typeof row.data!=='string')row.data=JSON.stringify(row.data);return row;};
const scope=s=>({sql:`UPPER(TRIM(machine))<>'DL' AND machine NOT IN (SELECT value FROM json_each(?))`+(s.role==='engineer'&&!s.all_machines?' AND machine IN (SELECT value FROM json_each(?))':''),args:[JSON.stringify(s.current_removed||[]),...(s.role==='engineer'&&!s.all_machines?[JSON.stringify(s.machines)]:[])]});
export async function reportDataset({db,p,s,url,current,all,one,machineAllowed}){
 const coverage=await one(db,'SELECT started_at FROM history_coverage WHERE id=1'),mode=url.searchParams.get('mode')||'latest';
 if(url.searchParams.get('info')==='1')return {history_start:coverage.started_at,today:bangkokDate(),project_start:p.start_date,project_end:p.end_date};
 check(['latest','day','range'].includes(mode),'Choose a valid report period.');
 const start=mode==='latest'?p.start_date:url.searchParams.get('start'),end=mode==='latest'?bangkokDate():url.searchParams.get('end')||start;
 check(dateValid(start)&&dateValid(end)&&start<=end&&end<=bangkokDate(),'Choose valid report dates no later than today.');
 const endExclusive=new Date(Date.parse(end+'T00:00:00+07:00')+86400000).toISOString(),cutoff=mode==='latest'?new Date().toISOString():new Date(Math.min(Date.parse(endExclusive),Date.now()+1)).toISOString();
 check(mode==='latest'||cutoff>coverage.started_at,'Verified history is unavailable for that date. History started at '+coverage.started_at+'. Earlier states cannot be reconstructed.',409);
 const startAt=new Date(start+'T00:00:00+07:00').toISOString(),sc=scope(s),kinds=['projects','parts','issues','notes','work_tasks','task_progress','work_score_history','work_entries','work_photos','part_recommendations','project_timeline_notes','project_machine_types'];
 const live={};
 for(const kind of kinds.filter(k=>!['projects','parts','issues','notes'].includes(k)))live[kind]=await all(db,`SELECT * FROM ${kind} WHERE project_id=?`,p.id);
 live.projects=[p];live.parts=current.parts;live.issues=current.issues;live.notes=current.notes||[];
 let state=live;
 if(mode!=='latest'){
  const records=await all(db,`SELECT e.kind,(SELECT h.snapshot FROM record_history h WHERE h.project_id=e.project_id AND h.kind=e.kind AND h.entity_id=e.entity_id AND h.recorded_at<? ORDER BY h.recorded_at DESC,h.seq DESC LIMIT 1) snapshot FROM history_entities e WHERE e.project_id=? AND (${sc.sql} OR machine='')`,cutoff,p.id,...sc.args);
  state=Object.fromEntries(kinds.map(k=>[k,records.filter(r=>r.kind===k&&r.snapshot).map(r=>raw(r.snapshot))]));
 }
 const allowed=r=>machineAllowed(s,r.machine||JSON.parse(r.data||'{}').machine||'');
 check(mode==='latest'||state.projects[0]&&!state.projects[0].deleted_at,'This project did not exist or was deleted at the selected time.',409);
 const project=mode==='latest'?current.project:projectView(state.projects[0],s.role);
 if(p.simulated)project.simulated=true;
 const parts=mode==='latest'?current.parts:state.parts.filter(allowed).map(r=>recordView(r,s.role));
 const latestParts=new Map(current.parts.map(r=>[r.id,r]));
 if(s.role==='customer')for(const part of parts)if(!latestParts.get(part.id)?.note_customer_visible){delete part.note;part.note_customer_visible=false;}
 if(mode!=='latest')for(const part of parts){part.has_image=false;part.image_count=0;delete part.photo_sharing;}
 const sourceIds=[...new Set(state.issues.map(r=>r.part_id).filter(Boolean))],sources=new Map(parts.map(r=>[r.id,r]));
 if(mode!=='latest')for(const r of state.issues)if(r.source_part&&!sources.has(r.part_id)){const d=typeof r.source_part==='string'?JSON.parse(r.source_part):r.source_part;if(machineAllowed(s,d.machine))sources.set(r.part_id,relatedPartView({id:r.part_id,...d}));}
 const missing=sourceIds.filter(id=>!sources.has(id));
 if(mode==='latest'&&missing.length)for(const r of await all(db,'SELECT id,machine,material,designation,category,data FROM parts_catalog INDEXED BY sqlite_autoindex_parts_catalog_1 WHERE project_id=? AND id IN (SELECT value FROM json_each(?))',p.id,JSON.stringify(missing)))if(machineAllowed(s,r.machine))sources.set(r.id,relatedPartView({id:r.id,...JSON.parse(r.data),source_kind:'catalogue'}));
 const latestIssues=new Map(current.issues.map(r=>[r.id,r]));
 const issues=mode==='latest'?current.issues:state.issues.filter(r=>!r.deleted_at&&sources.has(r.part_id)).map(r=>({...issueView(r,s.role),part:sources.get(r.part_id)})).filter(r=>s.role!=='customer'||latestIssues.has(r.id));
 if(s.role==='customer')for(const i of issues){
  const published=latestIssues.get(i.id);
  if(!published?.customer_comment_shared||published.part_id!==i.part_id||published.customer_summary!==i.customer_summary||
     JSON.stringify(published.follow_up)!==JSON.stringify(i.follow_up)){
   i.customer_comment_shared=false;i.customer_summary='';i.follow_up=null;
  }
 }
 if(mode!=='latest')for(const i of issues){i.has_image=false;i.image_count=0;delete i.photo_sharing;}
 const taskRows=state.work_tasks.filter(r=>!r.deleted_at&&allowed(r)),tasks=taskRows.map(({owner_key,...r})=>{r.comment_side=owner_key?.startsWith('customer:')?'Customer':'Krones';if(s.role==='customer')delete r.owner;return r;});
 const taskIds=new Set(tasks.map(t=>t.id));
 const progressHistory=state.task_progress.filter(r=>taskIds.has(r.task_id)&&r.report_date<=end).map(r=>{const v={...r};if(s.role==='customer'){delete v.actor;delete v.recorded_by;delete v.owner_key;}v.machine=tasks.find(t=>t.id===r.task_id)?.machine;return v;});
 for(const t of tasks){const history=progressHistory.filter(r=>r.task_id===t.id);t.progress=Math.max(0,...history.map(r=>Number(r.progress)));t.completed_date=t.progress===100?history.filter(r=>Number(r.progress)===100).map(r=>r.report_date).sort()[0]:null;}
 const latestEntries=new Map(live.work_entries.map(r=>[r.id,r])),latestPhotos=new Map(live.work_photos.map(r=>[r.id,r]));
 const entries=state.work_entries.filter(r=>allowed(r)&&r.report_date>=start&&r.report_date<=end).map(({owner_key,...r})=>{if(s.role==='customer'){delete r.internal_comment;delete r.owner;if(!latestEntries.get(r.id)?.external_comment)r.external_comment='';}return r;});
 const entryIds=new Set(entries.map(r=>r.id));
 const photos=state.work_photos.filter(r=>entryIds.has(r.entry_id)&&!r.deleted_at&&(s.role!=='customer'||r.customer_visible&&latestPhotos.get(r.id)?.customer_visible&&!latestPhotos.get(r.id)?.deleted_at)).map(({object_key,...r})=>r);
 const recommendations=state.part_recommendations.filter(allowed).map(({owner_key,...r})=>{if(s.role==='customer')delete r.created_by;return r;});
 const recSources=new Map((await all(db,'SELECT id,machine FROM parts_catalog WHERE project_id=? AND id IN (SELECT value FROM json_each(?))',p.id,JSON.stringify([...new Set(recommendations.map(r=>r.catalog_id))]))).map(r=>[r.id,r.machine]));for(const r of recommendations)r.source_machine=recSources.get(r.catalog_id)||r.machine;
 const latestNotes=new Set((current.notes||[]).map(r=>r.id)),notes=(mode==='latest'?current.notes||[]:state.notes.map(r=>({id:r.id,owner:r.owner,modified_at:r.modified_at,...JSON.parse(r.data)}))).filter(r=>(s.role!=='engineer'||s.all_machines)&&r.date>=start&&r.date<=end&&(s.role!=='customer'||r.customer_visible&&latestNotes.has(r.id)));
 if(s.role==='customer')for(const r of notes){delete r.owner;delete r.version;}
 const latestTimeline=new Map(live.project_timeline_notes.map(r=>[r.id,r]));
 const timeline=state.project_timeline_notes.filter(r=>r.at_time.slice(0,10)>=start&&r.at_time.slice(0,10)<=end&&(s.role!=='customer'||r.customer_visible&&latestTimeline.get(r.id)?.customer_visible));
 if(s.role==='customer')for(const r of timeline){delete r.created_by;delete r.updated_by;}
 const types=mode==='latest'?current.machineTypes||[]:state.project_machine_types.filter(allowed).map(r=>({machine:r.machine,type_id:r.type_id,type_name:r.type_name||'',model:r.model||''}));
 const typeNames=new Map(types.map(r=>[r.machine,r.type_name]));for(const r of parts)r.machine_type=typeNames.get(r.machine)||'';
 const site=mode==='latest'?current.site:await one(db,'SELECT site_id AS id,name FROM site_name_history WHERE site_id=? AND recorded_at<? ORDER BY recorded_at DESC,seq DESC LIMIT 1',project.site_id,cutoff)||{id:project.site_id,name:'Not recorded'};
 const floors=state.work_score_history.filter(r=>(!r.machine||machineAllowed(s,r.machine))&&r.report_date<=end),weighted=weightedProgress(tasks);
 const machines=[...new Set([...tasks.map(t=>t.machine),...floors.filter(f=>f.machine).map(f=>f.machine)])];
 const machineScores=machines.map(machine=>{const rows=tasks.filter(t=>t.machine===machine),raw=weightedProgress(rows);return {machine,...raw,tasks:rows.length,calculatedPercentage:raw.percentage,percentage:Math.max(raw.percentage,...floors.filter(f=>f.machine===machine).map(f=>f.percentage),0)};});
 const projectFloor=(s.role!=='engineer'||s.all_machines)&&!(s.current_removed||[]).length?Math.max(0,...floors.filter(f=>!f.machine).map(f=>f.percentage)):0;
 const score={...weighted,calculatedPercentage:weighted.percentage,percentage:Math.max(projectFloor,weighted.totalPoints?machineScores.reduce((n,m)=>n+m.percentage*m.totalPoints,0)/weighted.totalPoints:machineScores.length?machineScores.reduce((n,m)=>n+m.percentage,0)/machineScores.length:0)};
 return {...current,audit:[],activity:[],project,site,parts,issues,notes,tasks,progressHistory:progressHistory.filter(r=>r.report_date>=start),entries,photos,recommendations,timeline,machineTypes:types,taskScores:{score,byMachine:machineScores},dashboard:{summary:summary(parts,issues)},reportMeta:{mode,start,end,asOf:cutoff,historyStarted:coverage.started_at,historical:mode!=='latest',activityPartial:mode!=='latest'&&startAt<coverage.started_at,photoScope:mode==='latest'?'Current authorized evidence':'Historical part and issue photo galleries are not embedded; current galleries may have changed. Daily photos retain their captured publication permissions.',scope:'Currently accessible machines and currently published customer information'}};
}

