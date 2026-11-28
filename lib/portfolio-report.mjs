const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const dateLabel=value=>new Date(value+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

// Quote every cell and neutralize spreadsheet formulas, including whitespace-prefixed ones.
const csvCell=value=>{
 let text=String(value??'');
 if(/^[\s\uFEFF]*[=+@-]/u.test(text))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
};

export function buildPortfolioCsv(snapshot,site=''){
 const projects=snapshot.projects;
 const dated=projects.filter(p=>p.delivery==='on_time'||p.delivery==='late').length;
 const onTime=projects.filter(p=>p.delivery==='on_time').length;
 const tasks=projects.reduce((sum,p)=>sum+p.task_total,0);
 const done=projects.reduce((sum,p)=>sum+p.task_done,0);
 const headers=['Scope start','Scope end','Status as of (Bangkok)','Snapshot meaning','Selected site ID','Project ID','Project','Site ID','Site','Project status','Delivery status','Planned start','Planned end','Recorded finish','Task plan state','Tasks finished','Tasks recorded','Overdue tasks','Tasks finished late','Parts marked done','Part records','Blocked part records','Open issues','Open high or critical issues','On-time numerator (scope)','On-time denominator (finished with date, scope)','Task completion numerator (scope)','Task completion denominator (recorded tasks, scope)','Record origin'];
 const rows=projects.map(p=>[snapshot.start,snapshot.end,snapshot.today,'Current saved state; planned dates overlap scope',site,p.id,p.name,p.site_id,p.site_name,p.status,p.delivery,p.start_date,p.end_date,p.recorded_finish,p.task_state,p.task_done,p.task_total,p.overdue_tasks,p.late_tasks,p.part_done,p.part_total,p.blocked_parts,p.open_issues,p.serious_issues,onTime,dated,done,tasks,p.simulated?'Simulated service record':'']);
 return '\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}

export function closureMonthRows(projects,start,end){
 const months=new Map();
 for(const project of projects){
  const month=project.end_date.slice(0,7);
  if(month<start.slice(0,7)||month>end.slice(0,7))continue;
  const row=months.get(month)||{month,closed:0,open:0,overdue:0};
  if(project.status==='Finished')row.closed++;
  else if(project.delivery==='overdue')row.overdue++;
  else row.open++;
  months.set(month,row);
 }
 return [...months.values()].sort((a,b)=>a.month.localeCompare(b.month));
}

export const portfolioStatusSeries=[
 {key:'closed',label:'Closed',color:'#268675'},
 {key:'open',label:'Open',color:'#557ed2'},
 {key:'overdue',label:'Overdue',color:'#bf5636'}
];
export const portfolioTaskColor='#3159aa';

export function portfolioSiteRows(projects){
 const sites=new Map();
 for(const project of projects){
  const row=sites.get(project.site_id)||{id:project.site_id,name:project.site_name,projects:0,closed:0,overdue:0,done:0,tasks:0,serious:0};
  row.projects++;
  if(project.status==='Finished')row.closed++;
  if(project.delivery==='overdue')row.overdue++;
  row.done+=project.task_done;
  row.tasks+=project.task_total;
  row.serious+=project.serious_issues;
  sites.set(row.id,row);
 }
 return [...sites.values()].sort((a,b)=>b.overdue-a.overdue||b.serious-a.serious||a.name.localeCompare(b.name));
}

const reportTrack=(segments,max)=>'<div class="chart-track" aria-hidden="true">'+segments.filter(series=>series.value>0).map(series=>'<span style="width:'+series.value/max*100+'%;background-color:'+series.color+'"></span>').join('')+'</div>';
const deliveryTrack=(row,max)=>reportTrack(portfolioStatusSeries.map(series=>({...series,value:row[series.key]})),max);
const monthName=month=>new Date(month+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'});

export function buildPortfolioReport(snapshot,site=''){
 const {projects,start,end,today,sites}=snapshot;
 const siteName=sites.find(option=>option.id===site)?.name||'All sites';
 const closed=projects.filter(project=>project.status==='Finished');
 const overdue=projects.filter(project=>project.delivery==='overdue').length;
 const unknown=closed.filter(project=>!project.recorded_finish).length;
 const dated=closed.length-unknown;
 const onTime=closed.filter(project=>project.delivery==='on_time').length;
 const count=(done,total)=>total?done+' / '+total:'—';
 const status={on_time:'Closed on time',late:'Closed late',finish_unknown:'Closed · date unavailable',overdue:'Overdue',due_soon:'Due within 14 days',active:'Open',upcoming:'Upcoming'};
 const monthly=closureMonthRows(projects,start,end);
 const monthMax=Math.max(1,...monthly.map(row=>row.closed+row.open+row.overdue));
 const siteRows=portfolioSiteRows(projects);
 const legend='<div class="chart-legend">'+portfolioStatusSeries.map(series=>'<span><i style="background-color:'+series.color+'"></i>'+series.label+'</span>').join('')+'</div>';
 const charts='<div class="report-charts"><section><h2>Delivery by planned due month</h2>'+legend
  +(monthly.length?monthly.map(row=>'<div class="report-month"><strong>'+esc(monthName(row.month))+'</strong>'+deliveryTrack(row,monthMax)
   +'<span>'+row.closed+' closed · '+row.open+' open · '+row.overdue+' overdue</span></div>').join(''):'<p>No planned due dates in this range.</p>')+'</section>'
  +'<section><h2>Work progress by site</h2>'+(siteRows.length?siteRows.map(row=>'<div class="report-site"><strong>'+esc(row.name)+'</strong>'
   +'<div>'+esc(row.tasks?row.done+' of '+row.tasks+' tasks complete ('+Math.round(row.done/row.tasks*100)+'%)':'No task plan')+'</div>'
   +(row.tasks?reportTrack([{value:row.done,color:portfolioTaskColor}],row.tasks):'')
   +'<div>'+row.serious+' high or critical issues · '+row.closed+' of '+row.projects+' projects closed</div></div>').join(''):'<p>No projects in this range.</p>')+'</section></div>';
 const headers=['Project','Site','Planned due','Delivery status','Closure date','Tasks complete','Checklist done','Open issues'];
 const rows=projects.map(project=>[
  project.name,project.site_name,dateLabel(project.end_date),status[project.delivery],project.recorded_finish?dateLabel(project.recorded_finish):'—',
  count(project.task_done,project.task_total),count(project.part_done,project.part_total),project.open_issues]);
 const content='<section><h2>Project details</h2>'+(rows.length?'<table><thead><tr>'+headers.map(header=>'<th scope="col">'+esc(header)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>No projects in the selected period.</p>')+'</section>';
 const kpis=[['Projects closed',closed.length+' of '+projects.length],['Open',projects.length-closed.length-overdue],['Overdue',overdue],['On-time closure',dated?Math.round(onTime/dated*100)+'%':'—']];
 const cards=kpis.map(([label,value])=>'<div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('');
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Executive Portfolio Report</title><style>'
  +'@page{size:A4 landscape;margin:13mm}*{box-sizing:border-box}body{margin:0;color:#18334f;font:14px/1.45 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:28px}header{display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:3px solid #244b94;padding-bottom:12px}header img{width:118px}h1{margin:18px 0 4px;font-size:30px}h2{color:#254785;font-size:18px}p{margin:6px 0 12px}.scope{color:#466180}.toolbar{padding:12px 25px;background:#edf2fa}button{background:#234984;color:#fff;border:0;border-radius:6px;padding:10px 14px;font-weight:bold;cursor:pointer}.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:16px 0}.kpis div{padding:10px;background:#eff4fa;border-radius:6px}.kpis strong{display:block;font-size:23px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:8px;text-align:left;vertical-align:top;border-bottom:1px solid #dbe4f0;overflow-wrap:anywhere}th{color:#18334f;background:#e5edf8}tbody tr:nth-child(even){background:#f6f9fc}h2{break-after:avoid}tr{break-inside:avoid}thead{display:table-header-group}.method{margin-top:18px;color:#466180;font-size:12px}@media(max-width:650px){main{padding:14px}.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}section{overflow-x:auto}table{min-width:480px}}@media print{.toolbar{display:none}main{padding:0}section{overflow:visible}table{min-width:0}}'
  +'.report-charts{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:14px 0 20px}.report-charts section{min-width:0;border:1px solid #dbe4f0;border-radius:9px;padding:12px}.report-charts h2{margin:0 0 8px}.chart-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:11px;color:#466180;margin-bottom:8px}.chart-legend span{display:inline-flex;align-items:center;gap:5px}.chart-legend i{display:inline-block;width:8px;height:8px;border-radius:2px}.chart-track{display:flex;overflow:hidden;height:10px;border-radius:6px;background:#e5ecf6}.chart-track span{height:100%}.report-month{display:grid;grid-template-columns:62px minmax(0,1fr);align-items:center;column-gap:9px;row-gap:2px;padding:6px 0;border-top:1px solid #e5ecf6}.report-month>span{grid-column:2;font-size:10px;color:#466180}.report-site{padding:6px 0;border-top:1px solid #e5ecf6;font-size:11px;color:#466180}.report-site strong{font-size:13px;color:#18334f}.report-site .chart-track{margin:4px 0}.report-month,.report-site{break-inside:avoid}@media(max-width:650px){.report-charts{grid-template-columns:1fr}}@media print{.report-charts{display:block}.report-charts section{margin-bottom:10px}.chart-track,.chart-legend i{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
  +'</style></head><body><div class="toolbar"><button type="button" id="print-report">Print / Save PDF</button></div><main><header><img src="/krones-logo.png" alt="Krones"><span>Overhaul Workspace</span></header><h1>Executive Portfolio Report</h1>'
  +'<p class="scope">'+esc(siteName)+' · '+esc(dateLabel(start))+' – '+esc(dateLabel(end))+'<br>Current status as of '+esc(dateLabel(today))+' (Bangkok)</p>'
  +(projects.some(project=>project.simulated)?'<p class="scope">Record origin · Includes simulated service records.</p>':'')
  +'<div class="kpis">'+cards+'</div>'+charts+content
  +'<p class="method">Open projects are within their deadline. Overdue projects remain open past their deadline. The report includes projects whose planned dates overlap the selected period. Monthly rows group projects by their planned due month. On-time closure uses projects with a recorded closure date.'+(unknown?' Closed projects without a recorded date: '+unknown+'.':'')+'</p></main></body></html>';
 return {html};
}

