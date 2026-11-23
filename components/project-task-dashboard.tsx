'use client';

import {useEffect,useState} from 'react';
import {ArrowUpRight,ChartNoAxesCombined} from 'lucide-react';
import {bangkokDate,taskMetrics} from '../lib/work-domain.mjs';
import {machineLabel} from '../lib/machine-label.mjs';
import {ProgressBar,TaskComparison,TaskSchedule} from './task-comparison';

type Task = Parameters<typeof TaskSchedule>[0]['task'];
type TaskFilter = 'all'|'open'|'done';
type TaskRow = {task:Task; metrics:ReturnType<typeof taskMetrics>};

const pct=(value:number)=>Number(value.toFixed(1));
const complete=({task}:TaskRow)=>task.progress>=100;

function progressTotals(rows:TaskRow[]) {
 let days=0,plan=0,actual=0;
 for(const {task,metrics} of rows){
  days+=task.planned_days;
  plan+=task.planned_days*metrics.plannedPercent;
  actual+=task.planned_days*metrics.actualPercent;
 }
 return {plan:days?plan/days:0,actual:days?actual/days:0};
}

export default function ProjectTaskDashboard({project,machineTypes,api,openMachine}:{
 project:{id:string;revision:number}; machineTypes:unknown[]; api:(path:string)=>Promise<{tasks:Task[]}>;
 openMachine:(machine:string)=>void;
}) {
 const [tasks,setTasks]=useState<Task[]|null>(null);
 const [machine,setMachine]=useState('');
 const [filter,setFilter]=useState<TaskFilter>('all');
 const [error,setError]=useState('');
 const asOf=bangkokDate();
 useEffect(()=>{
  let cancelled=false;
  setError('');
  api(`projects/${project.id}/timeline/tasks`).then(data=>{
   if(!cancelled)setTasks(data.tasks);
  }).catch((error:Error)=>{
   if(!cancelled)setError(error.message);
  });
  return ()=>{cancelled=true;};
 },[project.id,project.revision]);

 const machines=[...new Set(tasks?.map(task=>task.machine))].sort();
 const rows=(tasks||[]).map(task=>({task,metrics:taskMetrics(task,asOf)}));
 const machineRows=machines.map(name=>{
  const items=rows.filter(row=>row.task.machine===name);
  return {name,items,...progressTotals(items)};
 });
 const scope=machine?rows.filter(row=>row.task.machine===machine):rows;
 const totals=progressTotals(scope);
 const filters:{key:TaskFilter;label:string;count:number}[]=[
  {key:'all',label:'All tasks',count:scope.length},
  {key:'open',label:'Remaining',count:scope.filter(row=>!complete(row)).length},
  {key:'done',label:'Completed',count:scope.filter(complete).length}
 ];
 const visible=(row:TaskRow)=>filter==='all'||filter==='open'&&!complete(row)||filter==='done'&&complete(row);
 const groups=machineRows.filter(group=>!machine||machine===group.name)
  .map(group=>({...group,items:group.items.filter(visible)})).filter(group=>group.items.length>0);

 return <article className="panel master-tasks">
  <div className="panel-title"><div><h3><ChartNoAxesCombined size={18}/> Project task dashboard</h3><p>Plan as of {asOf} · Latest recorded progress · Weighted by planned days</p></div>
   {machines.length>1&&<label>Machine<select value={machine} onChange={e=>setMachine(e.target.value)}><option value="">All machines</option>{machines.map(value=><option value={value} key={value}>{machineLabel(value,machineTypes)}</option>)}</select></label>}
  </div>
  {error&&<p role="alert">{error}</p>}
  {!tasks&&!error&&<p role="status">Loading task progress…</p>}
  {tasks?.length===0&&<p>No task plans recorded.</p>}
  {rows.length>0&&<>
   <dl className="task-dashboard-kpis">
    <div><dt>Planned</dt><dd>{pct(totals.plan)}%</dd></div>
    <div><dt>Actual</dt><dd>{pct(totals.actual)}%</dd></div>
    <div><dt>Tasks complete</dt><dd>{scope.filter(complete).length}<small> / {scope.length}</small></dd></div>
   </dl>
   <section className="machine-chart" aria-label="Progress by machine">
    <div className="panel-title"><h4>Progress by machine</h4><div className="machine-chart-legend"><span>Plan</span><span>Actual</span><span>Completed</span></div></div>
    <div className="machine-chart-axis" aria-hidden="true"><span/><div>{[0,25,50,75,100].map(value=><span key={value}>{value}%</span>)}</div><span/></div>
    {machineRows.map(group=><button type="button" className="machine-chart-row" key={group.name} aria-pressed={machine===group.name} onClick={()=>setMachine(machine===group.name?'':group.name)}>
     <strong>{machineLabel(group.name,machineTypes)}</strong>
     <ProgressBar planned={group.plan} actual={group.actual} complete={group.items.every(complete)}/>
     <span className="machine-chart-values"><strong>{pct(group.actual)}%</strong></span>
    </button>)}
   </section>
   <div className="segment-control task-dashboard-filters" role="group" aria-label="Task status">
    {filters.map(item=><button type="button" key={item.key} aria-pressed={filter===item.key} onClick={()=>setFilter(item.key)}>{item.label} <span>{item.count}</span></button>)}
   </div>
   {!groups.length&&<p>No tasks match this filter.</p>}
  </>}
  <div className="master-tasks-list">{groups.map(group=><section key={group.name}>
   <div className="panel-title"><h4>{machineLabel(group.name,machineTypes)}</h4><button type="button" className="text-button" onClick={()=>openMachine(group.name)}>Open machine tasks <ArrowUpRight size={14}/></button></div>
   {group.items.map(({task,metrics})=><div className="master-task" key={task.id}>
    <div><strong data-no-translate>{task.title}</strong><TaskSchedule task={task}/></div>
    <TaskComparison planned={metrics.plannedPercent} actual={metrics.actualPercent}/>
   </div>)}
  </section>)}</div>
 </article>;
}
