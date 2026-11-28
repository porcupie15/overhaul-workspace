import {bangkokDate,weightedProgress} from './work-domain.mjs';
import {isOperationalMachine} from './operational-machines.mjs';

// Run inside the task mutation batch, before and after changes. An achieved score
// survives changes to the plan and soft deletion, without changing task weights.
export function scoreStatements(db,projectId,machine,date){
 return [machine,''].map(m=>db.prepare(`INSERT INTO work_score_history(project_id,machine,report_date,percentage)
 SELECT ?,?,?,MAX(COALESCE(SUM(t.planned_days*COALESCE((SELECT MAX(pr.progress) FROM task_progress pr WHERE pr.task_id=t.id AND pr.report_date<=?),0))/SUM(t.planned_days),0),COALESCE((SELECT MAX(percentage) FROM work_score_history WHERE project_id=? AND machine=? AND report_date<=?),0))
 FROM work_tasks t WHERE t.project_id=? AND t.deleted_at IS NULL AND UPPER(TRIM(t.machine))<>'DL'${m?' AND t.machine=?':''}
 ON CONFLICT(project_id,machine,report_date) DO UPDATE SET percentage=MAX(work_score_history.percentage,excluded.percentage)`)
 .bind(projectId,m,date,date,projectId,m,date,projectId,...m?[m]:[]));
}

export async function workScores(db,p,s,date=bangkokDate(),visibleTasks,selectedMachine){
 const allowed=m=>isOperationalMachine(m)&&(!selectedMachine||selectedMachine===m)&&!JSON.parse(p.removed_machines||'[]').includes(m)&&(s.role!=='engineer'||s.all_machines||s.machines.includes(m));
 const tasks=visibleTasks||(await db.prepare(`SELECT t.machine,t.planned_days,COALESCE((SELECT MAX(pr.progress) FROM task_progress pr WHERE pr.task_id=t.id AND pr.report_date<=?),0) AS progress FROM work_tasks t WHERE t.project_id=? AND (t.deleted_at IS NULL OR substr(t.deleted_at,1,10)>?)`).bind(date,p.id,date).all()).results.filter(t=>allowed(t.machine));
 const floors=(await db.prepare('SELECT machine,MAX(percentage) AS percentage FROM work_score_history WHERE project_id=? AND report_date<=? GROUP BY machine').bind(p.id,date).all()).results;
 const machines=[...new Set([...tasks.map(t=>t.machine),...floors.filter(f=>f.machine&&allowed(f.machine)).map(f=>f.machine)])];
 const byMachine=machines.map(machine=>{const rows=tasks.filter(t=>t.machine===machine),raw=weightedProgress(rows);return {machine,...raw,calculatedPercentage:raw.percentage,percentage:Math.max(raw.percentage,floors.find(f=>f.machine===machine)?.percentage||0),tasks:rows.length};});
 const raw=weightedProgress(tasks),weighted=byMachine.reduce((n,m)=>n+m.percentage*m.totalPoints,0),total=raw.totalPoints;
 const projectFloor=!selectedMachine&&(s.role!=='engineer'||s.all_machines)&&JSON.parse(p.removed_machines||'[]').length===0?floors.find(f=>f.machine==='')?.percentage||0:0;
 return {score:{...raw,calculatedPercentage:raw.percentage,percentage:Math.max(total?weighted/total:byMachine.length?byMachine.reduce((n,m)=>n+m.percentage,0)/byMachine.length:0,projectFloor)},byMachine};
}
