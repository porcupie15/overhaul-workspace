import {check,dateValid,str} from './domain.mjs';

const day=date=>Date.parse(date)/86_400_000;
const key=value=>str(value,120).normalize('NFKC').toLowerCase();
const intersects=(a,b)=>a.start<=b.end&&b.start<=a.end;
const machinePrefix=(machine,type='')=>({
  filler:'FU',labeller:'ET',labeler:'ET',conveyor:'CV',packer:'PK'
}[key(type)] || str(type,40).toUpperCase().replace(/[^A-Z]/g,'').slice(0,4) || machine.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4) || 'POS');

function nextPosition(plan,machine,prefix){
  let ordinal=1;
  while(plan.positions.some(row=>row.machine===machine&&row.code===prefix+ordinal))ordinal++;
  const position={machine,code:prefix+ordinal};
  plan.positions.push(position);
  return position;
}

function normalizePlan(previous,types){
  if(previous.unit==='day')return previous;
  const fullDays=period=>({start:Math.floor(period.start/2),end:Math.floor(period.end/2)});
  const plan={unit:'day',positions:[],assignments:[],requirements:previous.requirements.map(row=>({...row,...fullDays(row)}))};
  for(const row of previous.assignments.slice().sort((a,b)=>a.start-b.start)){
    const period=fullDays(row);
    const position=plan.positions.find(entry=>entry.machine===row.machine&&!plan.assignments.some(
      other=>other.machine===row.machine&&other.position===entry.code&&intersects(other,period)
    ))||nextPosition(plan,row.machine,machinePrefix(row.machine,types.get(row.machine)||row.specialty));
    const actual=row.actual?fullDays(row.actual):null;
    const legacyPeriod={startHalfDay:row.start,endHalfDay:row.end,actual:row.actual??null};
    plan.assignments.push({...row,...period,actual,position:position.code,legacyPeriod});
  }
  return plan;
}

export async function manpowerApi({request,db,p,s,all,one,run,statement,body,json,role,event,projectAllowed,withSiteScope,machineAllowed}){
  role(s,'team_lead','engineer');
  const lead=s.role==='team_lead';
  const [stored,machineRows,typeRows]=await Promise.all([
    one(db,'SELECT revision,data FROM manpower_plans WHERE project_id=?',p.id),
    all(db,'SELECT DISTINCT machine FROM part_totals WHERE project_id=? AND n>0 ORDER BY machine',p.id),
    all(db,'SELECT a.machine,t.name FROM project_machine_types a JOIN machine_types t ON t.id=a.type_id WHERE a.project_id=?',p.id)
  ]);
  const machines=machineRows.map(row=>row.machine).filter(machine=>machineAllowed(s,machine));
  const types=new Map(typeRows.map(row=>[row.machine,row.name]));
  const plan=stored?normalizePlan(JSON.parse(stored.data),types):{unit:'day',positions:[],assignments:[],requirements:[]};
  const revision=stored?.revision??0;
  const visible=row=>machines.includes(row.machine);
  if(request.method==='GET'){
    const roster=[];
    if(lead){
      const users=await all(db,'SELECT username,name,all_machines,machines,all_projects,projects,all_sites,sites FROM engineer_users WHERE active=1 ORDER BY name');
      for(const user of users){
        const scope={role:'engineer',all_machines:!!user.all_machines,machines:JSON.parse(user.machines),all_projects:!!user.all_projects,projects:JSON.parse(user.projects)};
        // Only this project's site is relevant; avoid one database round trip per engineer.
        if(!user.all_sites)scope.site_projects=JSON.parse(user.sites||'[]').includes(p.site_id||'legacy')?[p.id]:[];
        if(!projectAllowed(scope,p.id))continue;
        const eligible=machines.filter(machine=>machineAllowed(scope,machine));
        if(eligible.length)roster.push({id:user.username,name:user.name,machines:eligible});
      }
    }
    const assignments=plan.assignments.filter(row=>visible(row)&&(lead||row.account===key(s.name)));
    const positions=plan.positions.filter(row=>visible(row)&&(lead||assignments.some(a=>a.machine===row.machine&&a.position===row.code)));
    return json({revision,machines,types:Object.fromEntries(machines.map(machine=>[machine,types.get(machine)||''])),
      prefixes:Object.fromEntries(machines.map(machine=>[machine,machinePrefix(machine,types.get(machine))])),
      positions,roster,assignments,requirements:lead?plan.requirements.filter(visible):[],start:p.start_date,end:p.end_date});
  }
  check(request.method==='POST','Method not allowed.',405);
  check(p.status==='Active','Reopen this project before editing its staffing plan.',409);
  const b=await body(request);
  check(b&&Number.isInteger(b.revision)&&b.revision===revision,'The manpower plan changed in another session. Refresh before saving.',409);
  const min=day(p.start_date),max=day(p.end_date);
  function range(value){
    check(value&&dateValid(value.startDate)&&dateValid(value.endDate),'Choose a start date and an end date.');
    const start=day(value.startDate),end=day(value.endDate);
    check(start>=min&&end<=max&&start<=end,'Keep the interval within the project dates and end after the start.');
    return {start,end};
  }
  const type=b.action==='require'||b.action==='removeRequirement'?'requirements':'assignments';
  const list=plan[type];
  const index=list.findIndex(row=>row.id===b.id);
  const previous=list[index];
  const id=previous?.id||crypto.randomUUID();
  const modified=new Date().toISOString();
  let machineForAudit='';
  let positionCode='';
  let row;
  if(b.action==='position'||b.action==='removePosition'){
    role(s,'team_lead');
    const machine=str(b.machine,160);
    check(visible({machine}),'Choose a machine from this project.');
    machineForAudit=machine;
    if(b.action==='position'){
      const prefix=str(b.prefix,10).toUpperCase();
      check(/^[A-Z]{1,4}$/.test(prefix),'Use a position prefix of 1–4 letters, such as FU.');
      check(plan.positions.filter(entry=>entry.machine===machine).length<50,'This machine already has 50 positions.');
      positionCode=nextPosition(plan,machine,prefix).code;
    } else {
      const code=str(b.position,12);
      const at=plan.positions.findIndex(entry=>entry.machine===machine&&entry.code===code);
      check(at>=0,'Position not found.',404);
      check(!plan.assignments.some(entry=>entry.machine===machine&&entry.position===code),'Move the assignments before removing this position.');
      positionCode=code;
      plan.positions.splice(at,1);
    }
  }else if(b.action==='actual'){
    check(previous&&visible(previous)&&(lead||previous.account===key(s.name)),'This assignment is outside your scope.',404);
    const actual=b.actual?range(b.actual):null;
    if(actual){
      const conflict=plan.assignments.find(entry=>entry.id!==id&&entry.person===previous.person&&entry.actual&&intersects(actual,entry.actual));
      check(!conflict,'Actual time overlaps another machine assignment for this technician.',409);
    }
    row={...previous, actual, actualNote:str(b.note,1000),actualBy:s.name,actualAt:modified};
  }else{
    role(s,'team_lead');
    if(b.id)check(previous,'Staffing record not found.',404);
    if(b.action==='remove'||b.action==='removeRequirement'){
      check(previous,'Staffing record not found.',404);
      check(!previous.actual,'Clear or correct the actual entry before removing the assignment.');
      list.splice(index,1);
    }else{
      const machine=str(b.machine,160);
      check(visible({machine}),'Choose a machine that belongs to this project.');
      const interval=range(b.plan);
      if(b.action==='require'){
        const required=b.required;
        check(Number.isInteger(required)&&required>0&&required<=50,'Set the staffing target to a whole number from 1 to 50.');
        check(!list.some(entry=>entry.id!==id&&entry.machine===machine&&intersects(interval,entry)),'A staffing target already covers part of that interval.');
        row={id,machine,...interval,required};
      }else{
        check(b.action==='assign','Choose a staffing action.');
        const position=str(b.position,12),account=key(b.account);
        check(plan.positions.some(entry=>entry.machine===machine&&entry.code===position),'Add and select a position for this machine first.');
        check(account,'Select an engineer username from Settings.');
        const user=await one(db,'SELECT * FROM engineer_users WHERE username=? AND active=1',account);
        check(user,'Select an active engineer.');
        const scope={role:'engineer',all_machines:!!user.all_machines,machines:JSON.parse(user.machines),all_projects:!!user.all_projects,projects:JSON.parse(user.projects)};
        // Only this project's site is relevant; avoid one database round trip per engineer.
        if(!user.all_sites)scope.site_projects=JSON.parse(user.sites||'[]').includes(p.site_id||'legacy')?[p.id]:[];
        check(projectAllowed(scope,p.id)&&machineAllowed(scope,machine),'The engineer needs access to this project and machine.');
        const name=user.name,person=account;
        const overlap=list.find(entry=>entry.id!==id&&(entry.person===person||key(entry.name)===key(name))&&intersects(interval,entry));
        check(!overlap,`This engineer is already planned on ${overlap?.machine||'another assignment'} that day.`,409);
        check(!list.some(entry=>entry.id!==id&&entry.machine===machine&&entry.position===position&&intersects(interval,entry)),
          'This position is already assigned for part of that date range.',409);
        if(previous?.actual)check((previous.person===person||(!previous.account&&key(previous.name)===key(name)))&&previous.machine===machine,
          'Clear the recorded actual period before changing the person or machine.');
        row={...previous,id,machine,position,account,person,name,specialty:types.get(machine)||previous?.specialty||'',
          ...interval,note:str(b.note,1000),plannedBy:s.name,plannedAt:modified};
      }
    }
  }
  if(row){
    if(previous)list[index]=row;
    else {check(list.length<1000,'This project has reached 1,000 staffing records for this category.');list.push(row);}
  }
  const mutation=crypto.randomUUID();
  const [writeResult]=await db.batch([
    statement(db,`INSERT INTO manpower_plans(project_id,revision,data,mutation)
      SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND revision=? AND status='Active' AND deleted_at IS NULL)
      ON CONFLICT(project_id) DO UPDATE SET revision=excluded.revision,data=excluded.data,mutation=excluded.mutation WHERE manpower_plans.revision=?`,
    p.id,revision+1,JSON.stringify(plan),mutation,p.id,p.revision,revision),
    statement(db,`INSERT INTO audit(id,project_id,entity_id,action,name,role,detail,created_at)
      SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM manpower_plans WHERE project_id=? AND mutation=?)`,
    crypto.randomUUID(),p.id,id,'Manpower '+b.action,s.name,s.role,JSON.stringify({machine:machineForAudit||(row||previous).machine,recordId:id,position:positionCode||row?.position}),modified,p.id,mutation)
  ]);
  check(writeResult.meta.changes===1,'The project or manpower plan changed. Refresh before saving.',409);
  return json({ok:true,id,position:positionCode,revision:revision+1});
}
