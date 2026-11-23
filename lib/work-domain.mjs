export const PROCUREMENT_STATUSES=['Requested','Ordered','Delivered'];
export const bangkokDate=(time=Date.now())=>new Date(time+7*3600000).toISOString().slice(0,10);
export const addDays=(date,days)=>new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
export function taskMetrics(task,asOf=bangkokDate()){
 const elapsed=Math.max(0,Math.floor((Date.parse((task.completed_date||asOf)+'T00:00:00Z')-Date.parse(task.start_date+'T00:00:00Z'))/86400000)+1);
 const planElapsed=Math.max(0,Math.floor((Date.parse(asOf+'T00:00:00Z')-Date.parse(task.start_date+'T00:00:00Z'))/86400000)+1);
 const planned=Number(task.planned_days),progress=Number(task.progress),late=elapsed>planned;
 return {plannedPercent:Math.min(100,planElapsed/planned*100),actualPercent:progress,earnedPoints:planned*progress/100,totalPoints:planned,plannedEnd:addDays(task.start_date,planned-1),actualDays:elapsed,lateDays:Math.max(0,elapsed-planned),late,planWidth:planned/Math.max(planned,elapsed,1)*100,actualWidth:elapsed/Math.max(planned,elapsed,1)*100};
}
export function weightedProgress(tasks){const total=tasks.reduce((n,t)=>n+Number(t.planned_days),0),earned=tasks.reduce((n,t)=>n+Number(t.planned_days)*Number(t.progress)/100,0);return {totalPoints:total,earnedPoints:earned,percentage:total?earned/total*100:0};}
