import {bangkokDate,taskMetrics} from '../lib/work-domain.mjs';

type Task = {
 id:string; machine:string; title:string; start_date:string; end_date:string;
 planned_days:number; progress:number; completed_date?:string|null;
};

const percent=(value:number)=>Number(value.toFixed(1))+'%';

type Comparison = {planned:number;actual:number};

export function ProgressBar({planned,actual,complete=actual===100}:Comparison & {complete?:boolean}) {
 const label=`Plan ${percent(planned)}, actual ${percent(actual)}`;
 return <span className="machine-chart-plot" role="img" aria-label={label} title={label}>
  <i className="machine-chart-plan" style={{width:planned+'%'}}/>
  <i className={complete?'machine-chart-actual complete':'machine-chart-actual'} style={{width:actual+'%'}}/>
  {planned>0&&actual>planned&&<i className="machine-chart-plan-marker" style={{left:planned+'%'}}/>}
 </span>;
}

export function TaskComparison({planned,actual}:Comparison) {
 return <div className="task-comparison">
  <div className="task-comparison-label"><span>Plan <strong>{percent(planned)}</strong></span><span>Actual <strong>{percent(actual)}</strong></span></div>
  <ProgressBar planned={planned} actual={actual}/>
 </div>;
}

export function TaskSchedule({task}:{task:Task}) {
 return <div className="task-schedule">
  <span>Plan {task.start_date} — {task.end_date} · {task.planned_days} day(s)</span>
  {task.progress===100&&task.completed_date&&<span>Finished {task.completed_date}</span>}
 </div>;
}

export function TaskProgressChart({task}:{task:Task}) {
 const metrics=taskMetrics(task,bangkokDate());
 return <TaskComparison planned={metrics.plannedPercent} actual={metrics.actualPercent}/>;
}
