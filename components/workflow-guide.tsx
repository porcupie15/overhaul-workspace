'use client';
import {useEffect,useState} from 'react';
export const steps=[
 [1,'Engineer','Record actual work','Confirm machine and order position. Save quantity, status, explanation and evidence.','Next: 02'],
 [2,'Engineer','Work complete?','Decide whether the recorded work is complete.','Yes → 03 · No → 04'],
 [3,'Team Lead','Review saved result','Check the actual result and any variance with its source.','Correct or continue to CF-02 when ready'],
 [4,'Engineer','Can work continue?','Decide under the applicable service procedure.','Yes → work and record again · No → 05'],
 [5,'Engineer','Record blocker','Link the problem to the affected part and describe what prevents progress.','Next: 06'],
 [6,'Team Lead','Review blocker','Review impact, information and responsibility.','Next: 07'],
 [7,'Team Lead','Customer delivery needed?','Choose customer delivery or an internal follow-up route.','Yes → 08 · No → assigned action, then record result'],
 [8,'Team Lead','Share reviewed request','Choose customer-safe information; internal approval and publication are separate.','Next: 09'],
 [9,'Customer','Record delivery','Record the quantity actually sent, including partial delivery.','Delivery is not installation · Next: 10'],
 [10,'Engineer','Resume and record work','Check the delivered parts, continue work and record the installation result.','Review 02 or continue to CF-02 when applicable'],
 [11,'Engineer','Review unfinished work','Identify remaining work and the context needed by the next person.','Next: 12'],
 [12,'Team','Change shift or owner?','Check whether another engineer needs to take responsibility.','Yes → 13 · No → 14'],
 [13,'Engineer','Send and accept handover','Send instructions to the named account; the recipient reviews and accepts.','Next: 14 when ready'],
 [14,'Team Lead','Review closeout','Review parts, issues, pending device saves and handovers.','Next: 15'],
 [15,'Team Lead','Ready to close?','Apply the project closeout checks.','Yes → 17 · No → 16'],
 [16,'Responsible person','Resolve rejected item','Resolve the item or record permitted carryover under the service rules.','Return to 14'],
 [17,'Team Lead','Finish the visit','Close normally after checks pass. An admin exception requires reauthentication and a recorded reason.','Next: 18 · Actual work stays unchanged'],
 [18,'Team Lead','Check and share report','Review cutoff, text, photos, scope and any closeout exception notice.','Next: 19'],
 [19,'Customer','Review final report','Review the reported status, permitted carryover and remaining follow-up.','Report access is not formal machine acceptance'],
] as const;
export default function WorkflowGuide({role}:{role:string}){
 const own=role==='team_lead'?'Team Lead':role==='engineer'?'Engineer':'Customer';
 return <details className="panel full-workflow-guide"><summary>Full service flow (CF-01 / CF-02)<span>Show or hide all 19 steps</span></summary><div className="full-workflow-body"><button className="button primary" onClick={()=>window.dispatchEvent(new Event('overhaul-open-help'))}>Open interactive guide</button><p>Use the branches for your case. Not every part needs every step. The guide stays available on all project pages.</p>{[['CF-01 · Record work and resolve blockers',0,10],['CF-02 · Handover, closeout and reporting',10,19]].map(([title,start,end])=><section key={title}><h2>{title}</h2><ol start={Number(start)+1}>{steps.slice(Number(start),Number(end)).map(([n,actor,name,detail,next])=><li key={n} data-own-role={actor===own}><span className="flow-step-number" aria-hidden="true">{String(n).padStart(2,'0')}</span><div><small>{actor}</small><h3>{name}</h3><p>{detail}</p><p className="flow-next">{next}</p></div></li>)}</ol></section>)}<p className="flow-policy-note">Guided workflow is always on. A closeout exception does not disable checks, complete unfinished work, or certify machine acceptance.</p></div></details>;
}

export function CloseoutStatus({project,role,api}:{project:any;role:string;api:(path:string)=>Promise<any>}){
 const [entries,setEntries]=useState<any[]>([]),[error,setError]=useState('');
 useEffect(()=>{let live=true;setEntries([]);setError('');if(role==='team_lead')api('projects/'+project.id+'/closeout-overrides').then(r=>{if(live)setEntries(r.overrides);}).catch(()=>{if(live)setError('Closeout history could not load. Refresh to try again.');});return()=>{live=false;};},[project.id,project.revision,role]);
 return <>{project.closeout_override_id&&<div className="alert warning" role="status"><strong>Closed by admin exception.</strong><span> Outstanding work remains as recorded. This is not confirmation that all work is complete.</span></div>}{role==='team_lead'&&error&&<p role="alert">{error}</p>}{role==='team_lead'&&entries.length>0&&<details className="panel closeout-history"><summary>Closeout exception history ({entries.length})</summary><p>Internal admin record. Reopening keeps this history and clears the current exception marker.</p>{entries.map(entry=><article key={entry.id}><strong>{entry.actor} · {new Date(entry.created_at).toLocaleString()}</strong><p data-no-translate>{entry.reason}</p><details><summary>Outstanding work snapshot</summary><p>{entry.snapshot.pending.length} part records · {entry.snapshot.externalIssues.length} catalogue issues</p><ul>{entry.snapshot.pending.map((row:any)=><li key={row.id} data-no-translate>{row.machine} · {row.material} · {row.status} · {row.state}</li>)}</ul><ul>{entry.snapshot.externalIssues.map((row:any)=><li key={row.id} data-no-translate>{row.id} · {row.status} · {row.severity}</li>)}</ul></details></article>)}</details>}</>;
}
