import {check} from './domain.mjs';
import {addDays,bangkokDate} from './work-domain.mjs';
import {clearReadCache} from './dashboard.mjs';
import {isOperationalMachine} from './operational-machines.mjs';
const uid=()=>crypto.randomUUID();
const names=['Singha Banglen','Euro Asia','Thainamthip Prathumthani','Haddthip','TC Pharmaceutical'];
const fake={2:{'PET 6':['K61001','K61002','K61003'],'PET 9':['K91001','K91002','K91003']},3:{'PET 1':['K11001','K11002','K11003'],'PET 3':['K31001','K31002','K31003']},4:{ASEPTIC:['K81001','K81002','K81003','K81004']}};
export async function importPortfolio(ctx,b){
 const {db,env,s,all,one,json}=ctx;
 const seasonal=b.kind==='portfolio-seasonal-v1';
 check(b.confirm===(seasonal?'ADD SEASONAL SERVICE VISITS':'REBUILD FIVE-SITE PORTFOLIO')&&b.seed===20261125,'Invalid portfolio plan.');
 check(b.line2==='fictitious','Line 2 source assignment must be confirmed.');
 check(env.BUCKET,'Backup storage is required.',503);
 check(typeof b.run_id==='string'&&/^[a-f0-9-]{36}$/.test(b.run_id),'Invalid run reference.');
 const initial=await db.batch([db.prepare("SELECT id FROM audit WHERE action IN ('Portfolio rebuilt','Portfolio extended') AND entity_id=?").bind(b.run_id),db.prepare('SELECT * FROM projects WHERE deleted_at IS NULL ORDER BY id'),db.prepare('SELECT * FROM sites WHERE deleted_at IS NULL ORDER BY id')]);
 check(!initial[0].results.length,'This portfolio plan has already been applied.',409);
 const old=initial[1].results,sites=initial[2].results;
 const source=(site,line)=>old.filter(p=>sites.find(t=>t.id===(p.site_id||'legacy'))?.name===site&&(line==='ASEPTIC'||new RegExp('Line\\s*'+line+'\\b','i').test(p.name))).sort((a,b)=>b.start_date.localeCompare(a.start_date))[0];
 const src=seasonal?[]:[source(names[0],'6'),source(names[0],'3'),source(names[1],'ASEPTIC')];
 check(src.every(Boolean),'Imported Line 6, Line 3 and Euro Asia source visits are required.',409);
 const input=await db.batch(src.flatMap(p=>[db.prepare('SELECT data FROM parts WHERE project_id=? ORDER BY id').bind(p.id),db.prepare('SELECT * FROM project_machine_types WHERE project_id=?').bind(p.id)]));
 const templates=src.map((p,i)=>{const parts=input[i*2].results;check(parts.length>0&&parts.length<=4000,'Source checklist is empty or too large.');return parts.map(r=>JSON.parse(r.data)).filter(p=>isOperationalMachine(p.machine));});
 const sourceTypes=new Map(src.map((p,i)=>[p.id,input[i*2+1].results]));
 // Backup existing business rows and retain their file keys. No credentials are exported.
 const tables=seasonal?['projects','sites']:['projects','sites','parts','parts_catalog','issues','notes','work_tasks','task_progress','work_entries','work_score_history','part_recommendations','project_timeline_notes','project_machine_types','import_backups','attachments','work_photos','onsite_part_flow','manpower_plans','project_closeout_overrides','audit'];
 const backup={captured_at:new Date().toISOString(),run_id:b.run_id,provenance:'Synthetic portfolio dates and outcomes; source machine/part identifiers retained only for Singha Banglen and Euro Asia.',tables:{}};
 // Group database reads while keeping the two large checklist tables separate.
 const groups=[tables.slice(0,3),tables.slice(3,4),tables.slice(4,8),tables.slice(8,12),tables.slice(12,16),tables.slice(16)];
 for(const group of groups.filter(g=>g.length)){const rows=await db.batch(group.map(t=>db.prepare('SELECT * FROM '+t)));for(let i=0;i<group.length;i++){const t=group[i],chunkKey='safety-snapshots/portfolio/'+b.run_id+'/'+t+'/0.json';if(rows[i].results.length)await env.BUCKET.put(chunkKey,JSON.stringify(rows[i].results),{httpMetadata:{contentType:'application/json'}});backup.tables[t]={rows:rows[i].results.length,chunks:rows[i].results.length?[chunkKey]:[]};}}
 const key='safety-snapshots/portfolio/'+b.run_id+'.json';await env.BUCKET.put(key,JSON.stringify(backup),{httpMetadata:{contentType:'application/json'}});
 const time=new Date().toISOString(),today=bangkokDate(),statements=[],result=[];
 const add=(table,rows)=>{for(let at=0;at<rows.length;at+=40){const chunk=rows.slice(at,at+40),keys=Object.keys(chunk[0]);statements.push(db.prepare(`INSERT INTO ${table}(${keys}) SELECT ${keys.map(k=>`json_extract(value,'$.${k}')`)} FROM json_each(?)`).bind(JSON.stringify(chunk)));}};
 // Reject concurrent edits atomically rather than archiving a newer user save.
 await db.prepare("CREATE TABLE IF NOT EXISTS portfolio_import_guard(key TEXT PRIMARY KEY CHECK(key='ready'))").run();
 const signature=old.map(p=>p.id+':'+p.revision).join(',');
 statements.push(db.prepare("INSERT INTO portfolio_import_guard SELECT CASE WHEN COALESCE((SELECT group_concat(id||':'||revision,',') FROM (SELECT id,revision FROM projects WHERE deleted_at IS NULL ORDER BY id)),'')=? THEN 'ready' ELSE 'changed' END").bind(signature));
 if(!seasonal)statements.push(db.prepare('UPDATE projects SET deleted_at=?,revision=revision+1,updated_by=?,updated_at=? WHERE deleted_at IS NULL').bind(time,s.name,time));
 const ids=names.map(name=>sites.find(t=>t.name===name)?.id||uid());
 names.forEach((name,i)=>{if(!sites.some(t=>t.id===ids[i]))add('sites',[{id:ids[i],name,name_key:name.toLowerCase(),version:1,created_at:time,updated_at:time}]);});
 let state=b.seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 let plan=[[0,'Line 6',2023,5,'OVH'],[0,'Line 6',2024,8,'OVH'],[0,'Line 6',2025,3,'OVH'],[0,'Line 6',2026,9,'OVH'],[0,'Line 3',2026,2,'OVH'],[0,'Line 2',2026,7,'INS'],[1,'ASEPTIC',2026,3,'OVH'],[1,'ASEPTIC',2026,11,'INS'],[2,'PET 6',2026,1,'OVH'],[2,'PET 9',2026,5,'OVH'],[2,'PET 6',2026,10,'INS'],[3,'PET 1',2026,4,'OVH'],[3,'PET 3',2026,8,'OVH'],[3,'PET 1',2026,11,'INS'],[4,'ASEPTIC',2026,6,'OVH'],[4,'ASEPTIC',2026,9,'INS'],[4,'ASEPTIC',2026,12,'OVH']];
 if(seasonal){
  check(names.every(name=>sites.some(s=>s.name===name)),'Create the five-site portfolio first.',409);
  const targets=[1,3,2,4,2,1,5,3,2,4,3,2];plan=[];
  for(let month=1;month<=12;month++){
   const visits=old.filter(p=>p.end_date.startsWith('2026-'+String(month).padStart(2,'0'))),extra=targets[month-1]-visits.length;
   check(extra>=0,'Monthly records already exceed this plan; review the portfolio before importing.',409);
   const used=new Set(visits.map(p=>p.site_id+'/'+p.name.split(',')[0]));
   for(let j=0;j<extra;j++){let chosen=false;for(let k=0;k<15;k++){const site=2+(plan.length+k)%3,lines=Object.keys(fake[site]),line=lines[Math.floor((plan.length+k)/3)%lines.length],key=ids[site]+'/'+line;if(used.has(key))continue;used.add(key);plan.push([site,line,2026,month,(plan.length+j)%2?'INS':'OVH']);chosen=true;break;}check(chosen,'Not enough distinct production lines for the requested month.',409);}
  }check(plan.length>0&&plan.length<=30,'The seasonal portfolio is already complete or needs a different plan.',409);
 }
 const phases=['Preparation and isolation','Inspection and condition assessment','Replacement and adjustment','Functional checks and handover'];
 for(let n=0;n<plan.length;n++){
  const [site,line,year,month,service]=plan[n],day=4+Math.floor(random()*4),duration=service==='OVH'?12+Math.floor(random()*9):5+Math.floor(random()*5),end=`${year}-${String(month).padStart(2,'0')}-${String(day+duration).padStart(2,'0')}`,start=addDays(end,1-duration);
  const future=start>today,active=!future&&year===2026&&[3,7,13].includes(n),finished=!future&&!active,late=finished&&[2,9,12].includes(n),finish=addDays(end,late?2+Math.floor(random()*4):-Math.floor(random()*3));
  const id=uid(),name=`${line}, ${service}, ${new Date(end+'T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'})} ${year}`,actor='Service coordination';
  add('projects',[{id,name,start_date:start,end_date:end,status:finished?'Finished':'Active',customer_visible:0,revision:1,created_by:s.name,updated_by:s.name,updated_at:time,site_id:ids[site],removed_machines:'[]',workflow_enabled:1}]);
  let raw=site===0&&line!=='Line 2'?(line==='Line 6'?templates[0]:templates[1]):site===1?templates[2]:(line==='Line 2'?['K21001','K21002','K21003']:fake[site][line]).flatMap((machine,i)=>Array.from({length:12},(_,j)=>({machine,category:['Mechanical components','Pneumatic components','Electrical components'][j%3],material:'090'+String((site+1)*10000+i*100+j).padStart(7,'0'),designation:['Seal kit','Bearing','Guide roller','Pneumatic valve','Proximity sensor','Drive belt'][j%6],quantity:1+j%4,recommended:1+j%4,ordered:1+j%4,order_no:'78'+year+String(site*100+n),order_pos:String((j+1)*10).padStart(6,'0'),origin:'Service record'})));
  const machines=[...new Set(raw.map(r=>r.machine))],parts=raw.map((r,i)=>{const value=future?0:finished?1:random(),status=future?'Not started':finished||value<0.60?'Done':value<0.80?'In progress':value<0.91?'Blocked':'Not started',d={...r,status,replaced:status==='Done'?(r.ordered??r.quantity??0):null,note:'',replacement_reason:'',replacement_comment:'',image_keys:[],image_key:undefined,note_customer_visible:false};return {id:uid(),project_id:id,data:JSON.stringify(d),version:1,owner:future?'':actor,modified_at:future?'':end+'T05:00:00Z',mutation:uid()};});add('parts',parts);
  const templateId=site===0?(line==='Line 6'?src[0].id:line==='Line 3'?src[1].id:null):site===1?src[2].id:null;
  if(templateId)add('project_machine_types',sourceTypes.get(templateId).filter(t=>machines.includes(t.machine)).map(t=>({...t,project_id:id,version:1,updated_at:time})));
  const tasks=[],progress=[],entries=[],scores=[];
  for(const machine of machines){const stage=active?1+Math.floor(random()*3):0;for(let k=0;k<4;k++){const td=Math.max(1,Math.floor(duration/4)),ts=addDays(start,k*td),pct=finished?100:future?0:k<stage?100:k===stage?25+Math.floor(random()*5)*10:0,tid=uid(),done=pct===100?(finished&&k===3?finish:addDays(ts,td-1)):null;
   tasks.push({id:tid,project_id:id,machine,title:phases[k],owner_key:'service:coordination',owner:actor,start_date:ts,planned_days:k===3?duration-3*td:td,baseline_start:ts,baseline_days:k===3?duration-3*td:td,progress:pct,completed_date:done,plan_changes:0,late_plan:0,version:1,created_at:time,updated_at:time});
   if(!future){const date=finished?finish:end;progress.push({id:uid(),project_id:id,task_id:tid,report_date:date,progress:pct,recorded_by:actor,created_at:time});entries.push({id:uid(),project_id:id,machine,task_id:tid,owner_key:'service:coordination',owner:actor,report_date:date,internal_comment:pct===100?'Work completed and result recorded.':'Remaining work requires follow-up before closeout.',external_comment:'',version:1,created_at:time,updated_at:time});}
  }if(!future){const mine=tasks.filter(t=>t.machine===machine);scores.push({project_id:id,machine,report_date:finished?finish:end,percentage:mine.reduce((a,t)=>a+t.progress*t.planned_days,0)/duration});}}
  add('work_tasks',tasks);add('task_progress',progress);add('work_entries',entries);add('work_score_history',scores);
  if(active){const p=parts.find(p=>JSON.parse(p.data).status==='Blocked')||parts.find(p=>JSON.parse(p.data).status!=='Done');if(p)add('issues',[{id:uid(),project_id:id,part_id:p.id,checklist_part_id:p.id,data:JSON.stringify({type:'Quality / warranty',severity:n===3?'High':'Medium',severity_reason:'Component condition requires review before continuation',status:'Open',details:'Replacement item requires technical review and follow-up.',resolution:'',approval:'Approved',customer_visible:false,customer_summary:''}),version:1,owner:actor,modified_at:time,mutation:uid(),created_at:time}]);}
  add('audit',[{id:uid(),project_id:id,entity_id:id,action:'Simulated service records',name:s.name,role:s.role,detail:JSON.stringify({run_id:b.run_id,seed:b.seed,source_project:templateId,backup:key,machine_assignment:templateId?'Imported identifiers':'Fictitious identifiers'}),created_at:time}]);
  if(finished)add('audit',[{id:uid(),project_id:id,entity_id:id,action:'Project Finished',name:actor,role:'team_lead',detail:JSON.stringify({simulated:true,run_id:b.run_id}),created_at:finish+'T05:00:00Z'}]);
  result.push({id,site:names[site],name,start,end,status:finished?'Finished':'Active',machines:machines.length,parts:parts.length,tasks:tasks.length,finish:finished?finish:null});
 }
 add('audit',[{id:uid(),project_id:null,entity_id:b.run_id,action:seasonal?'Portfolio extended':'Portfolio rebuilt',name:s.name,role:s.role,detail:JSON.stringify({backup:key,seed:b.seed,projects:result}),created_at:time}]);
 statements.push(db.prepare("DELETE FROM portfolio_import_guard WHERE key='ready'"));await db.batch(statements);clearReadCache(db);
 return json({ok:true,id:result[0].id,backup:key,portfolio:result},201);
}
