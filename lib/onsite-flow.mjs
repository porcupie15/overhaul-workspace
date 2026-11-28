import {check} from './domain.mjs';
import {hasReplacementExplanation, replacementVariance} from './replacement.mjs';


const decode = row => ({ ...JSON.parse(row.data), id:row.id, owner:row.owner, version:row.version });
const planned = p => p.ordered ?? p.recommended ?? p.quantity;
const outstanding = p => Math.max(0, Number(planned(p) ?? 0) - Number(p.replaced ?? 0));
const validDue = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
function followupDue(value){check(validDue(value),'Enter a valid follow-up due date.');return value;}

function complete(p) {
  if (p.status !== 'Done' || p.replaced == null || planned(p) == null) return false;
  if (p.replaced !== planned(p) && (!replacementVariance(p) || !hasReplacementExplanation(p))) return false;
  return !outstanding(p) || ['Replacement not required', "Reused customer's existing part"].includes(p.replacement_reason);
}

export async function readOnsite({db, p, s, all, run, machineAllowed}) {
  const [parts, flows, issues, submissions] = await Promise.all([
    all(db,'SELECT id,data,owner,version FROM parts WHERE project_id=?',p.id),
    all(db,'SELECT part_id,data FROM onsite_part_flow WHERE project_id=?',p.id),
    all(db,'SELECT id,COALESCE(checklist_part_id,part_id) AS part_id,data,owner FROM issues WHERE project_id=? AND deleted_at IS NULL',p.id),
    all(db,"SELECT entity_id,name,detail FROM audit WHERE project_id=? AND role='engineer' AND action IN ('Issue created','Issue updated') ORDER BY created_at",p.id)
  ]);
  const byPart = new Map(flows.map(row => [row.part_id, JSON.parse(row.data)]));
  const byIssue = new Map(submissions.map(row=>[row.entity_id,{label:row.name,accountId:JSON.parse(row.detail||'{}').actorAccountId}]));
  const issuesByPart = new Map();
  for (const issue of issues) {
    const block = issuesByPart.get(issue.part_id) || [];
    block.push(decode(issue)); issuesByPart.set(issue.part_id,block);
  }
  const rows = parts.map(decode).filter(part => machineAllowed(s, part.machine)).map(part => {
    const f = byPart.get(part.id) ?? {};
    const related = issuesByPart.get(part.id) || [];
    const open = related.filter(issue => issue.status !== 'Resolved' || ['Pending','Changes requested'].includes(issue.approval));
    const critical = open.some(issue => issue.severity === 'Critical');
    const issueDue = open.find(issue => ['Pending','Changes requested'].includes(issue.approval));
    let state = 'record', next = 'Engineer';
    const verified = complete(part);
    const keep = !!f.carryover && f.carryover.partVersion === part.version && !open.length
      && !!f.ownerAccountId && validDue(f.carryover.due);
    if (f.handoff) { state = 'handoff'; next = f.handoff; }
    else if (issueDue?.approval === 'Pending') { state = 'issue-review'; next = 'Team Lead'; }
    else if (issueDue?.approval === 'Changes requested') { state = 'issue-revise'; next = byIssue.get(issueDue.id)?.label || f.owner || 'Engineer'; }
    else if (keep) { state = 'carryover'; next = f.owner; }
    else if (f.request && f.lastDelivery > (f.deliveryAtSave ?? 0) && !verified && f.seenVersion === part.version) { state = 'resume'; next = f.owner || 'Engineer'; }
    else if (f.request && f.delivered < f.request.quantity && !verified) { state = 'delivery'; next = 'Customer'; }
    else if (critical || open.length || part.status === 'Blocked') { state = f.owner ? 'assigned' : 'triage'; next = f.owner || 'Team Lead'; }
    else if (verified) { state = 'complete'; next = ''; }
    else if (part.status === 'Done') { state = 'verify'; next = 'Team Lead'; }
    else { next = f.owner || 'Engineer'; }
    return {part, f, related, open, issueDue, verified, keep, state, next, critical, submitterAccountId:issueDue?byIssue.get(issueDue.id)?.accountId:null};
  });
  const partIds = new Set(parts.map(part=>part.id));
  const externalIssues = issues.map(row=>({...decode(row),partId:row.part_id})).filter(i=>!partIds.has(i.partId) && (i.status!=='Resolved'||['Pending','Changes requested'].includes(i.approval)));
  return {rows, externalIssues, pending: rows.filter(r => (!r.verified || r.open.length || r.f.handoff) && !r.keep)};
}

const deliveryPending = row => !!row.f.request && !row.verified && !row.keep && (row.f.delivered || 0) < row.f.request.quantity;
const engineerAccount = user => 'engineer:'+user.username+':'+user.created_at;
const bangkokDay = () => new Date(Date.now()+7*60*60*1000).toISOString().slice(0,10);
const rowDue = row => row.f.due_date || '';
function urgency(row,today) {
  if(row.critical)return 0;
  if(validDue(rowDue(row))&&rowDue(row)<today&&!['complete','carryover'].includes(row.state))return 1;
  if(['issue-review','issue-revise','verify'].includes(row.state))return 2;
  if(['triage','assigned'].includes(row.state)||row.part.status==='Blocked')return 3;
  return 4;
}
export function compareOnsiteRows(a,b,today=bangkokDay()) {
  const priority=urgency(a,today)-urgency(b,today);
  if(priority)return priority;
  for(const key of ['machine','material','order_pos','id']) {
    const left=String(a.part[key]??''),right=String(b.part[key]??'');
    if(left!==right)return left<right?-1:1;
  }
  return 0;
}
function assignedToMe(row,s) {
  if(s.role!=='engineer')return false;
  const recipient=row.f.handoff ? row.f.handoffAccountId : row.state==='issue-revise' ? row.submitterAccountId || row.f.ownerAccountId : row.f.ownerAccountId;
  return recipient ? recipient===s.account_id : !row.f.handoff && !row.f.owner && row.next==='Engineer';
}
function rowView(row, s) {
  const {part, f, issueDue, verified, keep, state, next, critical} = row;
  const customer = s.role === 'customer';
  return {
    id:part.id, machine:part.machine, material:part.material, designation:part.designation,
    orderPos:part.order_pos, status:part.status, planned:planned(part), installed:part.replaced,
    outstanding:outstanding(part), state:customer ? (deliveryPending(row) ? 'delivery' : keep ? 'carryover' : 'shared') : state,
    next:customer ? (deliveryPending(row) ? 'Customer' : 'Service team') : next, critical:!customer && critical,
    issueId:customer ? '' : issueDue?.id || row.open[0]?.id || '',
    request:f.request || null, delivered:f.delivered || 0,
    note:customer ? '' : f.note || '', due:customer?(f.request?.due || (keep?f.carryover.due:'')):f.due_date || '',
    carryover: keep ? {reason:f.carryover.reason, due:f.carryover.due, owner:customer ? 'Service team' : f.owner} : null,
    verified,
    assignedToMe: assignedToMe(row,s),
    canAccept: !!f.handoff && !customer && (s.role === 'team_lead' || f.handoffAccountId === s.account_id),
    canHandoff: !customer && !verified && (s.role==='team_lead'||(!f.handoff&&(f.ownerAccountId?f.ownerAccountId===s.account_id:!f.owner)))
  };
}

export async function onsiteApi(ctx) {
  const {request, db, p, s, all, one, statement, body, json, role, event, projectAllowed, withSiteScope, machineAllowed} = ctx;
  const assigneesFor=request.method==='GET'?new URL(request.url).searchParams.get('assigneesFor'):null;
  if(assigneesFor)role(s,'team_lead','engineer');
  if(request.method==='POST') {
    const b=await body(request);
    // Parse only once; actions below use the already validated request payload.
    ctx.input=b;
    if(b.action==='enable') {
      role(s,'team_lead');
      check(p.status==='Active','Reopen the project before enabling guided workflow.',409);
      check(b.revision===p.revision,'Project changed. Refresh My Actions before saving.',409);
      if(p.workflow_enabled)return json({ok:true,enabled:true});
      const changed=await ctx.run(db,'UPDATE projects SET workflow_enabled=1,revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND revision=? AND status=\'Active\'',new Date().toISOString(),s.name,p.id,p.revision);
      check(changed.meta.changes===1,'Project changed. Refresh My Actions before saving.',409);
      await event(db,s,p.id,p.id,'Guided workflow enabled').run();
      return json({ok:true,enabled:true});
    }
  }
  if(!p.workflow_enabled) {
    check(request.method==='GET','Ask the team lead to enable guided workflow first.',409);
    return json({enabled:false,rows:[],numbers:{total:0,completed:0,pending:0,carryover:0,externalIssues:0},machines:[],total:0,pageSize:30,page:0,revision:p.revision});
  }
  const result = await readOnsite(ctx);
  if (request.method === 'GET') {
    const params = new URL(request.url).searchParams;
    const customer = s.role === 'customer';
    if(assigneesFor) {
      const row=result.rows.find(row=>row.part.id===assigneesFor);
      check(row,'Part not found or machine access is not allowed.',404);
      check(p.status==='Active'&&(!row.verified||row.critical)&&(s.role==='team_lead'||(!row.verified&&!row.f.handoff&&(row.f.ownerAccountId?row.f.ownerAccountId===s.account_id:!row.f.owner))),
        'Only the current owner or team lead can route this work.',403);
      const users=await all(db,'SELECT username,name,created_at,all_machines,machines,all_projects,projects,all_sites,sites FROM engineer_users WHERE active=1 ORDER BY name,username');
      const assignees=[];
      for(const user of users) {
        // An engineer hands work to another account, never back to themselves.
        // Use the immutable account generation, not a display name or client input.
        if(s.role==='engineer'&&engineerAccount(user)===s.account_id)continue;
        const scope={role:'engineer',all_machines:!!user.all_machines,machines:JSON.parse(user.machines),all_projects:!!user.all_projects,projects:JSON.parse(user.projects)};
        // Match manpower eligibility without one database query per engineer.
        if(!user.all_sites)scope.site_projects=JSON.parse(user.sites||'[]').includes(p.site_id||'legacy')?[p.id]:[];
        if(projectAllowed(scope,p.id)&&machineAllowed(scope,row.part.machine))assignees.push({id:user.username,name:user.name||user.username});
      }
      return json({assignees});
    }
    const visible = result.rows.filter(row => !customer || row.f.request || row.keep);
    const numbers = {total:result.rows.length, completed:result.rows.filter(row=>row.verified && !row.open.length && !row.f.handoff).length, pending:result.pending.length, carryover:result.rows.filter(row=>row.keep).length, externalIssues:s.role==='team_lead'?result.externalIssues.length:0};
    const machines = [...new Set(visible.map(row=>row.part.machine))].sort();
    const query = (params.get('search') || '').trim().toLowerCase();
    const mode = params.get('filter') || 'open', machine = params.get('machine');
    const scope = visible.filter(r => (!machine || r.part.machine === machine) && (!query || [r.part.material,r.part.designation,r.part.order_no,r.part.order_pos].some(value=>String(value).toLowerCase().includes(query))));
    const matches = scope.filter(r => mode === 'all' || (mode === 'carryover' ? r.keep : mode === 'complete' ? r.verified && !r.open.length :
      mode === 'mine' ? (s.role === 'team_lead' ? ['triage','issue-review','verify'].includes(r.state) :
        s.role === 'customer' ? deliveryPending(r) :
          !['delivery','triage','issue-review','verify','complete','carryover'].includes(r.state) && assignedToMe(r,s)) :
      !r.verified || r.open.length || r.f.handoff));
    const today=bangkokDay();
    // Customer sorting uses only shared state and dates, never internal severity or deadlines.
    matches.sort(customer ? (a,b)=>compareOnsiteRows({...a,part:{...a.part,status:''},critical:false,state:deliveryPending(a)?'delivery':a.keep?'carryover':'shared',f:{due_date:a.f.request?.due||(a.keep?a.f.carryover.due:'')}},
      {...b,part:{...b.part,status:''},critical:false,state:deliveryPending(b)?'delivery':b.keep?'carryover':'shared',f:{due_date:b.f.request?.due||(b.keep?b.f.carryover.due:'')}},today) : (a,b)=>compareOnsiteRows(a,b,today));
    const pageSize = 30;
    const requestedPage = Math.max(0, Number.parseInt(params.get('page') || '0',10) || 0);
    const position = matches.findIndex(row=>row.part.id===params.get('locate'));
    const page = position >= 0 ? Math.floor(position/pageSize) : Math.min(requestedPage,Math.max(0,Math.ceil(matches.length/pageSize)-1));
    return json({enabled:true,rows:matches.slice(page*pageSize,(page+1)*pageSize).map(row=>rowView(row,s)),numbers,machines,total:matches.length,pageSize,page,revision:p.revision});
  }

  check(request.method === 'POST','Method not allowed.',405);
  check(p.status === 'Active','Reopen the project before changing the handoff.',409);
  const b = ctx.input;
  check(b.revision === p.revision,'Project changed. Refresh My Actions before saving.',409);
  const row = result.rows.find(r => r.part.id === b.partId);
  check(row,'Part not found or machine access is not allowed.',404);
  const f = {...row.f}, note = String(b.note ?? '').trim().slice(0,1000);
  async function assignee() {
    const table = await one(db,'SELECT * FROM engineer_users WHERE username=? AND active=1',String(b.owner ?? '').trim().normalize('NFKC').toLowerCase());
    check(table,'Enter an active engineer username.');
    const scope = {role:'engineer', all_machines:!!table.all_machines, machines:JSON.parse(table.machines),all_projects:!!table.all_projects,projects:JSON.parse(table.projects)};
    await withSiteScope(db,scope,table);
    check(projectAllowed(scope,p.id) && machineAllowed(scope,row.part.machine),'Engineer needs access to this project and machine.');
    return {label:table.display_name || table.name || table.username, accountId:engineerAccount(table)};
  }
  if (b.action === 'deliver') {
    role(s,'customer','team_lead');
    check(deliveryPending(row),'There is no open shared delivery request.');
    check(Number.isInteger(b.quantity) && b.quantity>0 && f.delivered+b.quantity<=f.request.quantity,'Enter a whole quantity within the request.');
    f.delivered += b.quantity;
    f.lastDelivery = p.revision + 1;
    f.seenVersion = row.part.version;
  } else if (b.action === 'accept') {
    role(s,'engineer','team_lead');
    check(f.handoff && (s.role==='team_lead'||f.handoffAccountId===s.account_id),'This handover is assigned to another engineer.',403);
    f.owner = f.handoff; f.ownerAccountId = f.handoffAccountId;
    f.handoff = ''; f.handoffAccountId = '';
  } else {
    role(s,'team_lead','engineer');
    if (b.action === 'handoff') {
      check(s.role==='team_lead'||(!f.handoff&&(f.ownerAccountId?f.ownerAccountId===s.account_id:!f.owner)),
        'Only the current owner or team lead can send this handover.',403);
      check(!row.verified && note,'Enter a handover instruction for an open part.');
      f.due_date=followupDue(b.due_date??f.due_date);
      const target=await assignee();
      check(s.role!=='engineer'||target.accountId!==s.account_id,'Choose another engineer for shift handover.');
      f.handoff = target.label; f.handoffAccountId = target.accountId; f.note = note;
    } else {
      role(s,'team_lead');
      check(note,'Enter the reason and next action.');
      check(['assign','request','carryover'].includes(b.action),'Choose a valid action.');
      f.due_date=followupDue(b.action==='carryover'?b.due_date:(b.due_date??f.due_date));
      if (b.action === 'assign') {
        const target=await assignee(); f.owner = target.label; f.ownerAccountId = target.accountId; f.note = note; f.handoff = ''; f.handoffAccountId = ''; f.carryover = null;
      } else if (b.action === 'request') {
        check(p.customer_visible,'Share the project with its customer before publishing a request.');
        check(!f.request,'This part already has a published delivery request.');
        check(!row.open.some(issue=>['Pending','Changes requested'].includes(issue.approval)),'Complete the issue approval before publishing a request.');
        check(Number.isInteger(b.quantity)&&b.quantity>0&&b.quantity<=outstanding(row.part),'Enter a quantity within the outstanding replacement scope.');
        const target=await assignee(); f.owner = target.label; f.ownerAccountId = target.accountId; f.request = {quantity:b.quantity, message:note,due:f.due_date}; f.delivered = 0; f.seenVersion = row.part.version;
      } else if (b.action === 'carryover') {
        check(!row.verified && !row.open.length && !f.handoff && b.permitted === true,'Resolve linked issues and handoffs and confirm carryover is permitted.');
        const target=await assignee(); f.owner = target.label; f.ownerAccountId = target.accountId; f.carryover = {reason:note,due:f.due_date,partVersion:row.part.version}; f.note = note;
      } else check(false,'Choose a valid action.');
    }
  }
  if (b.action === 'assign' && f.request) f.deliveryAtSave = f.lastDelivery;
  const mutation = crypto.randomUUID(), time = new Date().toISOString();
  const changes = await db.batch([
    statement(db,`INSERT INTO onsite_part_flow(project_id,part_id,data,mutation)
      SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND revision=? AND status='Active')
      ON CONFLICT(project_id,part_id) DO UPDATE SET data=excluded.data,mutation=excluded.mutation`,p.id,row.part.id,JSON.stringify(f),mutation,p.id,p.revision),
    statement(db,`UPDATE projects SET revision=revision+1,updated_at=?,updated_by=?
      WHERE id=? AND EXISTS(SELECT 1 FROM onsite_part_flow WHERE project_id=? AND part_id=? AND mutation=?)`,time,s.name,p.id,p.id,row.part.id,mutation)
  ]);
  check(changes[1].meta.changes===1,'Project changed. Refresh My Actions before saving.',409);
  await event(db,s,p.id,row.part.id,'Onsite '+b.action,{machine:row.part.machine}).run();
  return json({ok:true});
}
