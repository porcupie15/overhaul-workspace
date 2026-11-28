'use client';

import {useEffect,useState} from 'react';
import {ResponsiveContainer,ComposedChart,Bar,Line,XAxis,YAxis,Tooltip,Legend,CartesianGrid} from 'recharts';
import {ArrowDownRight,ArrowRight,CalendarDays,Download,Printer,RefreshCw} from 'lucide-react';
import {buildPortfolioCsv,buildPortfolioReport,portfolioSiteRows,portfolioTaskColor} from '../lib/portfolio-report.mjs';
import {launchPrintReport} from '../lib/print-report.mjs';
import {bangkokDate} from '../lib/work-domain.mjs';

const deliveryLabels={
 on_time:'Finished on time',late:'Finished late',finish_unknown:'Closed · date unavailable',
 overdue:'Overdue',due_soon:'Due within 14 days',active:'Active',upcoming:'Upcoming'
};
type Delivery=keyof typeof deliveryLabels;
type Project={
 id:string;name:string;status:'Active'|'Finished';site_id:string;site_name:string;start_date:string;end_date:string;
 recorded_finish:string|null;delivery:Delivery;task_state:'complete'|'incomplete'|'no_plan';
 task_total:number;task_done:number;overdue_tasks:number;late_tasks:number;
 part_total:number;part_done:number;blocked_parts:number;open_issues:number;serious_issues:number;
};
type Snapshot={today:string;start:string;end:string;sites:{id:string;name:string}[];
 yearBounds:{first:string|null;last:string|null};projects:Project[]};
type Scope={mode:'year'|'months';year:string;from:string;to:string;site:string};
const priorities:Delivery[]=['overdue','due_soon','late','finish_unknown','active','upcoming','on_time'];
const count=(projects:Project[],delivery:Delivery)=>projects.filter(project=>project.delivery===delivery).length;
const total=(projects:Project[],field:'task_done'|'task_total'|'overdue_tasks'|'serious_issues')=>projects.reduce((sum,project)=>sum+project[field],0);
const ratio=(done:number,all:number)=>all?Math.round(done/all*100)+'%':'—';
const displayDate=(day:string)=>new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const monthLabel=(month:string)=>new Date(month+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'});

function monthsForChart(projects:Project[],from:string,to:string){
 const rows=[];
 for(let date=from;date<=to;){
  const due=projects.filter(p=>p.end_date.startsWith(date));
  const onTime=count(due,'on_time'),late=count(due,'late');
  rows.push({month:date,label:monthLabel(date)+(from.slice(0,4)!==to.slice(0,4)?' '+date.slice(2,4):''),due:due.length,onTime,late,unknown:count(due,'finish_unknown'),rate:onTime+late?Math.round(onTime/(onTime+late)*100):null});
  const next=new Date(date+'-01T00:00:00Z');next.setUTCMonth(next.getUTCMonth()+1);date=next.toISOString().slice(0,7);
 }
 return rows;
}

function Status({value}:{value:Delivery}){
 return <span className={'portfolio-status '+value}>{deliveryLabels[value]}</span>;
}

export default function ExecutiveDashboard({api,onProject}:{api:(path:string)=>Promise<Snapshot>;onProject:(id:string)=>void}){
 const currentYear=bangkokDate().slice(0,4);
 const [scope,setScope]=useState<Scope>({mode:'year',year:currentYear,from:currentYear+'-01',to:currentYear+'-12',site:''});
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const [revision,refresh]=useState(0),[filter,setFilter]=useState(''),[page,setPage]=useState(0);
 const [activeKpi,setActiveKpi]=useState<number|null>(null);
 const [dueMonth,setDueMonth]=useState(''),[reporting,setReporting]=useState(false),[reportError,setReportError]=useState('');
 const from=scope.mode==='year'?scope.year+'-01':scope.from;
 const to=scope.mode==='year'?scope.year+'-12':scope.to;
 const query=new URLSearchParams({from,to,site:scope.site}).toString();
 const yearBounds=snapshot?.yearBounds;
 const yearOptions=new Set([currentYear,scope.year]);
 const first=Number(yearBounds?.first||currentYear),last=Number(yearBounds?.last||currentYear);
 for(let year=first;year<=last;year++)yearOptions.add(String(year));

 useEffect(()=>{
  let live=true;
  setError('');
  setLoading(true);
  api('portfolio-dashboard?'+query).then(result=>{
   if(live)setSnapshot(result);
  }).catch((reason:Error)=>{if(live)setError(reason.message);}).finally(()=>{if(live)setLoading(false);});
  return ()=>{live=false;};
 },[query,revision]);

 const projects=snapshot?.projects||[];
 const onTime=count(projects,'on_time'),late=count(projects,'late'),unknown=count(projects,'finish_unknown');
 const overdue=count(projects,'overdue'),dueSoon=count(projects,'due_soon');
 const allTasks=total(projects,'task_total'),done=total(projects,'task_done');
 const noPlan=projects.filter(p=>p.task_state==='no_plan').length;
 const allComplete=projects.filter(p=>p.task_state==='complete').length;
 const overdueTasks=total(projects,'overdue_tasks'),seriousIssues=total(projects,'serious_issues');
 const cards=[
  {label:'Projects in selected period',value:projects.length,detail:(onTime+late+unknown)+' finished · '+(projects.length-onTime-late-unknown)+' open'},
  {label:'On-time finish rate',value:ratio(onTime,onTime+late),detail:onTime+' / '+(onTime+late)+' dated finishes on time · '+unknown+' missing finish date'},
  {label:'Projects past their end date',value:overdue,detail:dueSoon+' more due within 14 days'},
  {label:'Tasks finished',value:ratio(done,allTasks),detail:done+' of '+allTasks+' tasks · '+overdueTasks+' overdue'},
  {label:'Projects with every task finished',value:allComplete,detail:noPlan+' projects without a task plan'},
  {label:'Urgent issues still open',value:seriousIssues,detail:projects.filter(p=>p.serious_issues>0).length+' affected projects'}
 ];
 cards.push(
  {label:'Parts waiting for work to continue',value:projects.reduce((n,p)=>n+p.blocked_parts,0),detail:'Part records marked Blocked'},
  {label:'Tasks past their planned end date',value:overdueTasks,detail:'Unfinished tasks that need follow-up'}
 );
 const monthlyFinish=monthsForChart(projects,from,to);
 const siteRows=portfolioSiteRows(projects);
 const kpiProjects=[
  projects,projects.filter(p=>p.delivery==='on_time'||p.delivery==='late'),
  projects.filter(p=>p.delivery==='overdue'),projects.filter(p=>p.task_total>0),
  projects.filter(p=>p.task_state==='complete'),projects.filter(p=>p.serious_issues>0),
  projects.filter(p=>p.blocked_parts>0),projects.filter(p=>p.overdue_tasks>0)
 ];
 function kpiSites(index:number){
  const groups=new Map<string,{id:string;name:string;projects:number;value:number;total:number}>();
  for(const project of kpiProjects[index]){
   const site=groups.get(project.site_id)||{id:project.site_id,name:project.site_name,projects:0,value:0,total:0};
   site.projects++;
   if(index===1){site.value+=Number(project.delivery==='on_time');site.total++;}
   else if(index===3){site.value+=project.task_done;site.total+=project.task_total;}
   else site.value+=index===5?project.serious_issues:index===6?project.blocked_parts:index===7?project.overdue_tasks:1;
   groups.set(site.id,site);
  }
  return [...groups.values()].sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name));
 }
 const chartPeriod=scope.mode==='year'?scope.year:new Date(from+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'})+' – '+new Date(to+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'});

 const selected=projects.filter(project=>(!dueMonth||project.end_date.startsWith(dueMonth))&&(!filter||(filter==='followup'
  ?project.delivery==='overdue'||project.delivery==='due_soon'||project.overdue_tasks>0||project.serious_issues>0||project.status==='Finished'&&project.task_state!=='complete'
  :filter==='closed'?project.status==='Finished':project.delivery===filter)));
 const ordered=[...selected].sort((a,b)=>priorities.indexOf(a.delivery)-priorities.indexOf(b.delivery)||b.serious_issues-a.serious_issues||a.end_date.localeCompare(b.end_date));
 const pages=Math.max(1,Math.ceil(ordered.length/25)),safePage=Math.min(page,pages-1);
 async function printReport(){
  const reportWindow=window.open('about:blank','_blank');
  if(!reportWindow){setReportError('Allow pop-ups for this site, then try Print / Save PDF again.');return;}
  setReporting(true);setReportError('');
  try{launchPrintReport(buildPortfolioReport(await api('portfolio-dashboard?'+query),scope.site),reportWindow);}
  catch(error){reportWindow.close();setReportError(error instanceof Error?error.message:'Could not create the report. Try again.');}
  finally{setReporting(false);}
 }
 function changeScope(next:Partial<Scope>){setActiveKpi(null);setPage(0);setDueMonth('');setReportError('');setScope(previous=>({...previous,...next}));}
 function downloadCsv(){
  if(!snapshot||loading||error)return;
  const url=URL.createObjectURL(new Blob([buildPortfolioCsv(snapshot,scope.site)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='overhaul-projects-'+snapshot.start+'-to-'+snapshot.end+'.csv';
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }

 return <section className="executive-dashboard">
  <div className="heading"><div><h1>Executive dashboard{scope.mode==='year'?' · '+scope.year:''}</h1><p>Project delivery, task completion and issues across your sites.</p></div>
   <div className="portfolio-dashboard-actions"><button type="button" className="button primary" disabled={!snapshot||loading||!!error||reporting} onClick={()=>void printReport()}><Printer size={16}/>{reporting?'Preparing report…':'Print / Save PDF'}</button>
   <button type="button" className="button secondary" disabled={!snapshot||loading||!!error} onClick={downloadCsv}><Download size={16}/>Download project CSV</button>
   <button type="button" className="button secondary" disabled={loading} onClick={()=>refresh(value=>value+1)}><RefreshCw size={16}/>Refresh dashboard</button></div>
  </div>
  <div className="panel executive-filters">
   <label className="field"><span>Period</span><select value={scope.mode} onChange={e=>changeScope({mode:e.target.value as Scope['mode']})}><option value="year">Whole year</option><option value="months">Month range</option></select></label>
   {scope.mode==='year'?<label className="field"><span>Year</span><select value={scope.year} onChange={e=>changeScope({year:e.target.value,from:e.target.value+'-01',to:e.target.value+'-12'})}>{[...yearOptions].sort().reverse().map(year=><option key={year}>{year}</option>)}</select></label>:<>
    <label className="field"><span>From month</span><input type="month" value={scope.from} onChange={e=>{if(e.target.value)changeScope({from:e.target.value,to:e.target.value>scope.to?e.target.value:scope.to});}}/></label>
    <label className="field"><span>Through month</span><input type="month" min={scope.from} value={scope.to} onChange={e=>{if(e.target.value)changeScope({to:e.target.value});}}/></label>
   </>}
   <label className="field"><span>Site</span><select value={scope.site} onChange={e=>changeScope({site:e.target.value})}><option value="">All sites</option>{snapshot?.sites.map(site=><option key={site.id} value={site.id}>{site.name}</option>)}</select></label>
  </div>
  {reportError&&<div className="alert error" role="alert">{reportError}</div>}
  {error&&<div className="alert error" role="alert">{error}</div>}
  {loading&&<p role="status">Loading portfolio…</p>}
  {!loading&&!error&&snapshot&&<>
   <p className="executive-period"><CalendarDays size={16}/>{displayDate(snapshot.start)} – {displayDate(snapshot.end)} · Current status as of {displayDate(snapshot.today)} (Bangkok)</p>
   <details className="analytics-definition"><summary>How figures and CSV are calculated</summary><p><span>On-time finish rate</span>: {onTime} / {onTime+late} <span>finished projects with a recorded finish date</span>.</p><p>Open projects and missing finish dates are excluded. Task completion counts recorded tasks; projects without a task plan are excluded.</p><p>CSV includes all projects in the selected period and site, before table filters, using this saved dashboard state.</p></details>
   {!projects.length?<div className="panel"><h2>No projects in this period</h2><p className="subtle">Choose a different site or expand the dates.</p></div>:<>
    <div className="executive-kpis">{cards.map((card,index)=><article className="kpi portfolio-kpi-card" key={card.label} onMouseEnter={()=>{if(window.matchMedia('(hover: hover)').matches)setActiveKpi(index);}} onMouseLeave={()=>{if(window.matchMedia('(hover: hover)').matches)setActiveKpi(current=>current===index?null:current);}} onKeyDown={e=>{if(e.key==='Escape')setActiveKpi(null);}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setActiveKpi(null);}}>
     <button type="button" className="portfolio-kpi-trigger" aria-expanded={activeKpi===index} aria-controls={'kpi-sites-'+index} onClick={()=>setActiveKpi(current=>current===index?null:index)}>
      <h2>{card.label}</h2><strong>{card.value}</strong><small>{card.detail}</small><span className="kpi-sites-hint">View sites</span>
     </button>
     {activeKpi===index&&<div className="portfolio-kpi-sites" id={'kpi-sites-'+index}>
      <strong>Sites for this figure</strong>
      {kpiSites(index).length?kpiSites(index).map(site=><button type="button" key={site.id} onClick={()=>changeScope({site:site.id})}><span data-no-translate>{site.name}</span><b>{index===1||index===3?site.value+' / '+site.total+' · '+ratio(site.value,site.total):site.value}</b></button>):<p>No sites match this figure.</p>}
     </div>}
    </article>)}</div>
    <article className="panel executive-finish-chart">
     <h2>Monthly project results <span className="chart-period" data-no-translate>{chartPeriod}</span></h2>
     <p>Grouped by planned end month. The line shows all projects due, including projects still open. Finish rate uses finished projects with a recorded finish date.</p>
     <div className="portfolio-analytics-chart" role="img" aria-label="Monthly project results chart">
      <ResponsiveContainer width="100%" height={250}>
       <ComposedChart data={monthlyFinish} margin={{top:12,right:8,left:0,bottom:0}}>
        <CartesianGrid strokeDasharray="3 3" vertical={false}/>
        <XAxis dataKey="label"/><YAxis allowDecimals={false} width={35}/><Tooltip/><Legend/>
        <Bar dataKey="onTime" name="Finished on time" stackId="finish" fill="#3159aa"/>
        <Bar dataKey="late" name="Finished late" stackId="finish" fill="#bf5636"/>
        <Line dataKey="due" name="Projects due" stroke="#526781" strokeDasharray="4 4" strokeWidth={2}/>
       </ComposedChart>
      </ResponsiveContainer>
     </div>
     <details><summary>View monthly numbers</summary><div className="portfolio-month-values">
      {monthlyFinish.map(m=><div key={m.month}><strong>{m.month}</strong><span>{m.due} due</span><span>{m.onTime} on time</span><span>{m.late} late</span><span>{m.unknown} finish date missing</span><span>{m.rate==null?'—':m.rate+'%'} on-time finish rate</span></div>)}
     </div></details>
    </article>
    <div className="executive-summary">
     <article className="panel"><div className="panel-title"><div><h2>Work progress by site</h2><p>Compare task completion and open high or critical issues. Select a site to review it.</p></div></div>
      <div className="executive-sites">{siteRows.map(row=><button type="button" key={row.id} className="executive-site" aria-pressed={scope.site===row.id} onClick={()=>changeScope({site:scope.site===row.id?'':row.id})}>
       <span className="portfolio-site-title"><strong>{row.name}</strong><small>{row.closed} of {row.projects} projects closed</small></span>
       <span className="portfolio-site-metric"><span className="portfolio-site-completion">{row.tasks>0&&<strong>{ratio(row.done,row.tasks)}</strong>}<span>{row.tasks?row.done+' of '+row.tasks+' tasks complete':'No task plan'}</span></span>
        {row.tasks>0&&<span className="portfolio-chart-track" aria-hidden="true"><span style={{width:row.done/row.tasks*100+'%',backgroundColor:portfolioTaskColor}}/></span>}
       </span>
       <span className="portfolio-site-footer"><small className={row.serious?'portfolio-site-alert':''}>{row.serious} high or critical issues</small><ArrowRight size={16} aria-hidden="true"/></span>
      </button>)}</div>
     </article>
    </div>

    <article className="panel executive-projects" id="portfolio-delivery-review"><div className="panel-title"><div><h2>Projects that need a closer look</h2><p>Review deadlines, unfinished work and exceptions. Select a project to open its overview.</p></div>
     <label className="field"><span>Show projects</span><select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="">All in period</option><option value="followup">Needs follow-up</option><option value="closed">All closed projects</option>{priorities.map(status=><option value={status} key={status}>{deliveryLabels[status]}</option>)}</select></label>
    </div>
     {dueMonth&&<div className="portfolio-review-filter"><span>Due in {monthLabel(dueMonth)} {dueMonth.slice(0,4)}</span><button type="button" className="text-button" onClick={()=>{setDueMonth('');setPage(0);}}>Clear month</button></div>}
     {ordered.length?<div className="table-scroll"><table className="executive-table"><thead><tr>{['Project / site','Planned dates','Project status','Tasks finished','Parts marked Done','Issues still open'].map(head=><th scope="col" key={head}>{head}</th>)}</tr></thead>
      <tbody>{ordered.slice(safePage*25,(safePage+1)*25).map(project=><tr key={project.id}>
       <td><button type="button" className="text-button" onClick={()=>onProject(project.id)}>{project.name}<ArrowRight size={14}/></button><small>{project.site_name}</small></td>
       <td>{displayDate(project.start_date)}<small>Due {displayDate(project.end_date)}</small></td>
       <td><Status value={project.delivery}/>{project.recorded_finish&&<small>Closed {displayDate(project.recorded_finish)}</small>}</td>
       <td><strong>{project.task_total?project.task_done+' / '+project.task_total:'No task plan'}</strong>{project.task_state==='complete'&&<small>All tasks done</small>}{(project.overdue_tasks>0||project.late_tasks>0)&&<small>{[project.overdue_tasks?project.overdue_tasks+' overdue':'',project.late_tasks?project.late_tasks+' finished late':''].filter(Boolean).join(' · ')}</small>}</td>
       <td>{project.part_total?project.part_done+' / '+project.part_total:'—'}{project.blocked_parts>0&&<small>{project.blocked_parts} blocked</small>}</td>
       <td>{project.open_issues}{project.serious_issues>0&&<small>{project.serious_issues} high / critical</small>}</td>
      </tr>)}</tbody></table></div>:<p className="subtle">No projects match this filter.</p>}
     {pages>1&&<div className="executive-pages"><button type="button" className="button secondary small" disabled={!safePage} onClick={()=>setPage(safePage-1)}>Previous</button><span>Page {safePage+1} of {pages}</span><button type="button" className="button secondary small" disabled={safePage+1===pages} onClick={()=>setPage(safePage+1)}>Next</button></div>}
    </article>
   </>}
   <details className="panel executive-method"><summary><ArrowDownRight size={15}/>How these figures are calculated</summary>
    <p>The period includes each project whose planned dates overlap it. The dashboard shows current saved progress, even when viewing a past period.</p>
    <p>On-time finish compares the recorded date a project was marked Finished with its planned end date. All closed projects count in Project closure. The on-time rate uses projects with a recorded closure date. Open projects become overdue after their planned end date.</p>
    <p>Task completion counts saved tasks at 100%. Projects without tasks are shown separately. Task deadlines use the current saved plan. Checklist completion counts ordered K-series lines marked Done.</p>
   </details>
  </>}
 </section>;
}
