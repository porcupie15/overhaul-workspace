import {workScores} from './work-scores.mjs';
// Authenticated callers supply the current project revision and permission scope.
// Cache values never contain cookies, CSRF tokens or authentication decisions.
const stores = new WeakMap();
export async function cached(db, key, load, time = Date.now()) {
  let store = stores.get(db);
  if (!store) stores.set(db, store = {entries:new Map(),bytes:0});
  const remove=k=>{store.bytes-=store.entries.get(k)?.size||0;store.entries.delete(k);};
  const hit = store.entries.get(key);
  if (hit && hit.expires > time) return structuredClone(await hit.value);
  if (hit) remove(key);
  const entry = {expires: time + 60000, value: Promise.resolve().then(load)};
  store.entries.set(key, entry);
  while(store.entries.size>64)remove(store.entries.keys().next().value);
  try {
    const value=await entry.value;
    if(store.entries.get(key)===entry){entry.size=JSON.stringify(value).length*2;store.bytes+=entry.size;
      while(store.bytes>8*1024*1024)remove(store.entries.keys().next().value);}
    return structuredClone(value);
  }
  catch (error) { if (store.entries.get(key) === entry) remove(key); throw error; }
}
export const scopeKey = s => JSON.stringify([s.role, s.role_version, s.company_id, s.company_version,
  s.all_projects, s.projects, s.all_machines, s.machines, s.all_sites, s.sites]);

export function machineScope(s, p, alias = 'parts') {
  return {sql: `json_extract(${alias}.data,'$.machine') NOT IN (SELECT value FROM json_each(?))` +
    (s.role === 'engineer' && !s.all_machines ? ` AND json_extract(${alias}.data,'$.machine') IN (SELECT value FROM json_each(?))` : ''),
    args: [p.removed_machines || '[]', ...(s.role === 'engineer' && !s.all_machines ? [JSON.stringify(s.machines)] : [])]};
}

export async function dashboardSummary(db, p, s) {
  const scope = machineScope(s, p);
  const taskProgress=await workScores(db,p,s);
  const groups = (await db.prepare(`SELECT json_extract(parts.data,'$.machine') AS machine,
    json_extract(parts.data,'$.status') AS status,
    CASE WHEN json_extract(parts.data,'$.ordered') IS NULL THEN 'Unknown expected'
      WHEN json_extract(parts.data,'$.replaced') IS NULL THEN 'Not recorded'
      WHEN json_extract(parts.data,'$.replaced') = json_extract(parts.data,'$.ordered') THEN 'Matched'
      WHEN json_extract(parts.data,'$.replaced') < json_extract(parts.data,'$.ordered') THEN 'Short' ELSE 'Over' END AS receipt,
    COUNT(*) AS n FROM parts WHERE project_id=? AND ${scope.sql} GROUP BY machine,status,receipt`)
    .bind(p.id,...scope.args).all()).results;
  const m = {total:0,done:0,progress:0,blocked:0,openIssues:0,criticalIssues:0,receiptCoverage:null,knownExpected:0,
    statuses:{'Not started':0,'In progress':0,Blocked:0,Done:0},
    receipts:{Matched:0,Short:0,Over:0,'Not recorded':0,'Unknown expected':0},byMachine:[]};
  const machines = new Map();
  for (const row of groups) {
    const n = Number(row.n); m.total += n; m.statuses[row.status] += n; m.receipts[row.receipt] += n;
    let b = machines.get(row.machine);
    if (!b) machines.set(row.machine,b = {machine:row.machine,total:0,done:0,blocked:0,expected:0,matched:0,statuses:{'Not started':0,'In progress':0,Blocked:0,Done:0}});
    b.total += n; b.statuses[row.status] += n;
    if (row.status === 'Done') b.done += n;
    if (row.status === 'Blocked') b.blocked += n;
    if (row.receipt !== 'Unknown expected') { b.expected += n; m.knownExpected += n; }
    if (row.receipt === 'Matched') b.matched += n;
  }
  const issues = await db.prepare(`SELECT COUNT(*) AS openIssues,
    COALESCE(SUM(json_extract(issues.data,'$.severity') IN ('High','Critical')),0) AS criticalIssues
    FROM issues JOIN issue_part_sources parts ON parts.id=issues.part_id AND parts.project_id=issues.project_id
    WHERE issues.project_id=? AND json_extract(issues.data,'$.status')!='Resolved' AND ${scope.sql}`)
    .bind(p.id,...scope.args).first();
  Object.assign(m,issues); m.done=m.statuses.Done; m.blocked=m.statuses.Blocked;
  m.progress=m.total?m.done/m.total:0; m.receiptCoverage=m.knownExpected?m.receipts.Matched/m.knownExpected:null;
  m.byMachine=[...machines.values()];
  return {projectId:p.id,revision:p.revision,lastUpdated:p.updated_at,summary:m,taskProgress,totalItems:m.total,
    completedItems:m.done,blockedItems:m.blocked,pendingItems:m.total-m.done,completionPercentage:m.progress*100};
}
