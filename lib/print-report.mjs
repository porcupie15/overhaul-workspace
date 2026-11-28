import {machineLabel} from './machine-label.mjs';
import {replacementExplanation} from './replacement.mjs';
import {issueView} from './domain.mjs';
import {receipt,summary} from './domain.mjs';
import {bangkokDate,taskMetrics} from './work-domain.mjs';

const label=v=>({Matched:'Replaced as planned',Short:'Not fully replaced',Over:'Above planned quantity','Not recorded':'Replacement not recorded','Unknown expected':'Planned quantity unknown'}[v]||v);
const brief=(v,max=700)=>String(v||'Not recorded').length>max?String(v).slice(0,max)+'... [See full record in app / Excel]':String(v||'Not recorded');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Bangkok'}).format(new Date(v.length===10?v+'T00:00:00Z':v)):'Not recorded';
const quantity=v=>v==null?'Not recorded':esc(v);
const statusOrder=['Blocked','In progress','Not started','Done'];
const table=(heads,rows)=>`<table><thead><tr>${heads.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${heads.length}">None recorded</td></tr>`}</tbody></table>`;

// Input must be the latest authorized project response, never an unfiltered database dump.
export function buildPrintReport(data,{customer=false,origin='',generatedAt=new Date().toISOString()}={}){
 const p=data.project,parts=(data.reportMeta?.mode==='latest'?data.parts.filter(part=>/^K[A-Z0-9]{5,}$/i.test(part.machine)):data.parts.slice()).sort((a,b)=>[a.machine,a.category,a.material,a.order_no,a.order_pos,a.id].join('|').localeCompare([b.machine,b.category,b.material,b.order_no,b.order_pos,b.id].join('|')));
 const issues=visibleIssues(data,customer),openIssues=new Map();
 for(const issue of issues){
  if(issue.status==='Resolved')continue;
  if(!openIssues.has(issue.part_id))openIssues.set(issue.part_id,new Set());
  openIssues.get(issue.part_id).add(issue.type);
 }
 const relevant=parts.filter(part=>part.status!=='Done'||receipt(part)!=='Matched'||openIssues.has(part.id));
 const exceptions=selectAttentionParts(relevant,openIssues);
 const m=summary(parts,issues),partMap=new Map(data.parts.map(p=>[p.id,p]));
 for(const i of issues)if(i.part&&!partMap.has(i.part_id))partMap.set(i.part_id,i.part);
 const sharedComments=parts.filter(p=>p.note_customer_visible&&p.note)
  .sort((a,b)=>a.material.localeCompare(b.material)||String(a.order_pos||'').localeCompare(String(b.order_pos||'')));
 const sharedWorkComments=sharedComments.length?groupedTables(sharedComments,data.machineTypes,
  ['Part no.','Description','Category','Order / position','Shared comment'],
  group=>group.map(part=>[esc(part.material),esc(part.designation),esc(part.category||'Not recorded'),
   orderPosition(part),esc(part.note)])):'';
 const audience=customer?'Customer shared report':data.restricted?'Engineering report - assigned machines only':'Internal team report';
 const stamp=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(generatedAt))+' ICT';
 const photos=(item,kind)=>item.has_image?`<a href="${esc(origin)}/api/projects/${encodeURIComponent(p.id)}/${kind}/${encodeURIComponent(item.id)}/image">${esc(item.image_count||1)} photo(s) in app</a>`:'No photos';
 const machineRows=m.byMachine.map(x=>[esc(machineLabel(x.machine,data.machineTypes)),x.total,x.done,Math.round(x.done/x.total*100)+'%',x.blocked,x.matched,parts.filter(p=>p.machine===x.machine&&p.replaced==null).length,issues.filter(i=>i.status!=='Resolved'&&partMap.get(i.part_id).machine===x.machine).length]);
 const priorityIssues=[...issues].sort((a,b)=>(a.status==='Resolved')-(b.status==='Resolved')||['Critical','High','Medium','Low'].indexOf(a.severity)-['Critical','High','Medium','Low'].indexOf(b.severity));
 const issuesByMachine=machineGroups(priorityIssues.slice(0,20).map(issue=>({...issue,machine:partMap.get(issue.part_id).machine})));
 const issueCards=issuesByMachine.map(([machine,group])=>machineHeading(machine,data.machineTypes)+group.map(i=>{const v=partMap.get(i.part_id);return `<article class="issue"><h3>${esc(i.type)} (${esc(i.severity)})</h3><p><strong>${esc(v.material)}</strong> · ${esc(v.designation)}<br>${esc(v.category||'Not recorded')} · Order ${orderPosition(v)}</p><p>Status: <strong>${esc(i.status)}</strong>${customer?'':` - Review: ${esc(i.approval||'Approved')}`}</p>${customer?`<p>${esc(brief(i.customer_summary||'No customer update published yet.'))}</p>`:`<dl><dt>Observed condition</dt><dd>${esc(brief(i.details))}</dd><dt>Severity reason</dt><dd>${esc(brief(i.severity_reason,300))}</dd><dt>Administration response</dt><dd>${esc(brief(i.review_note,300))}</dd><dt>Resolution / action</dt><dd>${esc(brief(i.resolution,400))}</dd><dt>Published summary</dt><dd>${esc(brief(i.customer_summary||'No customer update published yet.'))}</dd></dl>`}${i.follow_up&&(!customer||i.customer_comment_shared)?'<p><strong>Follow-up:</strong> '+esc(i.follow_up.owner)+' · '+esc(i.follow_up.action)+' · Due '+date(i.follow_up.due)+'</p>':''}<p>${photos(i,'issues')} - Modified ${date(i.modified_at)}${customer?'':' - '+esc(i.owner||'Not recorded')}</p></article>`;}).join('')).join('');
 const exceptionRows=group=>group.map(v=>[partDetails(v),orderPosition(v),quantity(v.replaced)+' / '+quantity(v.ordered),esc(label(receipt(v)))+(!customer&&replacementExplanation(v)?'<br>'+esc(replacementExplanation(v)):''),[...(openIssues.get(v.id)||[])].map(esc).join('<br>')||'—']);
 const attention=machineGroups(exceptions).map(([machine,group])=>machineHeading(machine,data.machineTypes)
  +statusOrder.map(status=>{
   const lines=group.filter(part=>part.status===status);
   return lines.length?'<h4 class="report-status">'+esc(status)+' <small>('+lines.length+')</small></h4>'
    +table(['Part no. / description','Order / position','Replaced / ordered','Replacement check','Open issues'],exceptionRows(lines)):'';
  }).join('')).join('')||'<p>No parts need attention.</p>';
 const filename=String(p.name).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,90)+'_Overhaul_'+(p.status==='Finished'?'Final':'Draft')+'_'+generatedAt.slice(0,10);
 const meta=data.reportMeta;
 const period=meta?(meta.mode==='latest'?'Whole project — latest saved state':date(meta.start)+' — '+date(meta.end)+' / historical state'):'Latest saved state';
 const asof=meta?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(meta.asOf))+' ICT':stamp;
 const taskDate=meta?.mode==='latest'?bangkokDate(Date.parse(generatedAt)):meta?.end;
 const reportTasks=(data.tasks||[]).map(task=>({...task,planned:taskMetrics(task,taskDate).plannedPercent}));
 const taskNames=new Map(reportTasks.map(task=>[task.id,task.title]));
 const dailySections=meta?'<section class="new-page"><h2>Task plans and actual progress</h2>'+table(['Machine','Planned progress','Actual progress','Tasks complete'],machineProgressRows(reportTasks,false,data.machineTypes))
 +groupedTables(reportTasks,data.machineTypes,['Task','Planned start / days','Plan and actual','Completed'],group=>group.slice().sort((a,b)=>a.start_date.localeCompare(b.start_date)).map(t=>[esc(t.title),date(t.start_date)+' / '+esc(t.planned_days),progressTrack(t.planned,t.progress),date(t.completed_date)]))+'<h2>Conversation in selected period</h2>'+commentsTable(data.entries||[],customer,taskNames,data.machineTypes)+'<h2>Meetings</h2>'+table(['Date','Summary','Decisions','Action'],(data.notes||[]).filter(n=>!customer||n.customer_visible).map(n=>[date(n.date),esc(n.summary),esc(n.decisions),esc(n.action)]))+'<section class="report-recommendations"><h2>Spare parts recommendations</h2>'+groupedTables(data.recommendations||[],data.machineTypes,['Part no. / description','Quantity','Reason','Customer status'],
 group=>group.map(r=>[partDetails(r),quantity(r.quantity),esc(r.reason),esc(r.status)]))+'</section><h2>Project timeline comments</h2>'+table(['Event time (Bangkok)','Comment'],(data.timeline||[]).filter(t=>!customer||t.customer_visible).map(t=>[esc(t.at_time),esc(t.text||t.comment||'')]))+'</section>':'';
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>${esc(filename)}</title><style>
 @page{size:A4 landscape;margin:14mm 12mm}*{box-sizing:border-box}body{margin:0;color:#18324e;font:10pt Arial,sans-serif;line-height:1.4}header{border-bottom:3px solid #2f51a3;padding-bottom:16px;display:flex;justify-content:space-between;align-items:center}header img{width:160px;height:auto}h1{font-size:25pt;line-height:1.2;margin:25px 0 8px}h2{font-size:16pt;color:#2f51a3;margin:18px 0 8px}h3{font-size:12pt;margin:10px 0}p{margin:8px 0;white-space:pre-wrap}.sheet{max-width:1320px;margin:auto;padding:24px}.report-machine{border-bottom:1px solid #d6dfeb;margin-top:20px;padding-bottom:5px}.report-status{margin:10px 0 0;color:#435a74;break-after:avoid}.report-status + table{margin-top:6px}.report-attention th:first-child{width:27%}.report-attention th:nth-child(3){width:14%}.report-shared-comments th:first-child{width:13%}.report-shared-comments th:last-child{width:36%}.report-recommendations th:first-child{width:29%}.report-recommendations th:nth-child(2){width:10%}.report-recommendations th:last-child{width:18%}small{font-size:8pt;color:#53667c}.meta{display:grid;grid-template-columns:1fr 1fr;gap:4px 25px;margin:15px 0}.stats{font-size:12pt;padding:12px 0;border-top:1px solid #ccd6e5;border-bottom:1px solid #ccd6e5}.notice{padding:10px;background:#eef3fa}.machine,.new-page{break-before:page}table{border-collapse:collapse;width:100%;margin:12px 0 20px;table-layout:fixed;font-size:8pt}thead{display:table-header-group}th{background:#2f51a3;color:white;text-align:left;padding:8px}td{border-bottom:1px solid #d6dfeb;padding:8px;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}tr:nth-child(even) td{background:#f3f6fb}tr{break-inside:avoid}.machine th:nth-child(1){width:8%}.machine th:nth-child(1){width:4%}.machine th:nth-child(2){width:25%}.machine th:nth-child(7){width:23%}a{color:#2f51a3;text-decoration:underline}.ok{color:#276246}.exception{font-weight:bold;color:#8a452a}.issue{border-bottom:1px solid #ccd6e5;padding:8px 0 18px}dl{margin:8px 0}dt{font-weight:bold;margin-top:8px}dd{margin-left:0;white-space:pre-wrap;overflow-wrap:anywhere}.evidence{display:flex;flex-wrap:wrap;gap:15px}.evidence figure{margin:8px 0;width:30%;break-inside:avoid}.evidence img{width:100%;height:140px;object-fit:contain;border:1px solid #ddd}.evidence figcaption{font-size:8pt;overflow-wrap:anywhere}.signatures{display:flex;gap:50px;margin-top:35px}.signatures p{flex:1;border-top:1px solid #53667c;padding-top:7px}.toolbar{position:sticky;top:0;background:white;padding:12px;border-bottom:1px solid #ccc;display:flex;align-items:center;gap:15px}.toolbar button{padding:10px 18px;background:#2f51a3;color:white;border:0;cursor:pointer;font-size:12pt}footer{font-size:8pt;margin-top:25px;border-top:1px solid #ccd6e5;padding-top:10px;overflow-wrap:anywhere}@media print{.toolbar{display:none}.sheet{padding:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2,h3{break-after:avoid}.issue{break-inside:auto}}
 </style></head><body><div class="toolbar"><button id="print-report">Print / Save PDF</button><span>Select <strong>Save as PDF</strong> or your printer. A4 landscape. Enable browser page numbers if required.</span></div><main class="sheet"><header><img src="${esc(origin)}/krones-logo.png" alt="Krones"><div>OVERHAUL WORKSPACE<br>${esc(audience)}</div></header><h1>Overhaul Progress and Exceptions Report</h1><h2>${esc(p.name)}</h2>${data.currentCloseoutException?'<p class="notice"><strong>Current project closed by admin exception.</strong> Outstanding work is not certified complete. This notice reflects current project state, not the historical report cutoff.</p>':''}${p.simulated?'<p class="notice"><strong>Simulated service records.</strong> Use for workflow demonstration and training.</p>':''}<div class="meta"><div>Site: ${esc(data.site?.name||'Not recorded')}</div><div>Report period: ${esc(period)}</div><div>Saved state as of: ${esc(asof)}</div><div>Project period: ${date(p.start_date)} - ${date(p.end_date)}</div><div>Report status: ${p.status==='Finished'?'Finished project snapshot':'DRAFT - active project snapshot'}</div><div>Generated: ${esc(stamp)}</div><div>Revision: ${esc(meta?.historical?'Historical snapshot':p.revision??'Not recorded')} - ${esc(audience)}</div></div>${meta?`<p class="notice">Verified state history began ${esc(new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(meta.historyStarted)))} ICT. ${meta.activityPartial?'Activity before that time is incomplete. ':''}Quantities, task plans and issue states reflect the snapshot cutoff. ${esc(meta.photoScope||'')} Customer content also requires current publication permission.</p>`:''}<p class="stats">${m.total} part lines / ${Math.round(m.progress*100)}% reported work complete / ${m.done} reported Done / ${m.blocked} blocked / ${m.openIssues} unresolved issue(s)</p><div style="height:12px;background:#e2e8f0;margin:12px 0"><div style="height:12px;background:#2f51a3;width:${Math.round(m.progress*100)}%"></div></div><p>Work status: ${Object.entries(m.statuses).map(([k,v])=>esc(k)+': '+v).join(' / ')}</p><p class="notice">Work sequence: confirm part identity and replacement scope, perform authorized overhaul work, record the result and exceptions, review issues, then prepare handover. Done is reported work completion. Replacement quantity matching and formal machine acceptance are separate checks.</p><h2>Machine summary</h2>${table(['Machine','Part lines','Reported Done','Work progress','Blocked','Replaced as planned','Not recorded','Open issues'],machineRows)}<h2>Replacement summary</h2><p>${Object.entries(m.receipts).map(([k,v])=>esc(label(k))+': '+v).join(' / ')}</p><p>Counts refer to individual part lines. Quantities for different materials are not added together.${data.restricted?' This report covers only the machines available to the exporting engineer.':''}</p>${data.onsiteCarryover?.length?'<section><h2>Agreed carryover</h2>'+table(['Machine','Material','Part','Follow-up owner','Agreed next action','Follow-up due date'],data.onsiteCarryover.map(r=>[r.machine,r.material,r.designation,r.owner,r.reason,r.due||'Not recorded'].map(esc)))+'</section>':''}<section class="new-page report-attention"><h2>Parts needing attention</h2><p>Showing ${exceptions.length} of ${relevant.length} part lines needing attention. Blocked work and open issues take priority. See the Excel report for the full checklist.</p>${attention}</section><section class="new-page"><h2>${customer?'Part issues and customer updates':'Part issues and review record'}</h2><p>Showing ${Math.min(20,issues.length)} of ${issues.length} issue(s), with unresolved and severe issues first.</p>${issueCards||'<p>No issues available to this report audience.</p>'}${sharedWorkComments?'<section class="report-shared-comments"><h2>Shared work comments</h2>'+sharedWorkComments+'</section>':''}${photoSection(data,{customer,origin})}</section>${dailySections}<section><h2>Review and archive</h2><p>This report preserves the saved project state at the stated snapshot cutoff. Finishing a project does not certify that every part was replaced, every issue was resolved, or the machine was formally accepted.</p><p>Photo links require app login and permission. This report omits the full replacement checklist. Use Excel for complete records. Embedded photo thumbnails in the evidence section remain accessible offline. Full resolution photos and original Excel files remain in the app. Links may stop working after permanent deletion.</p><p>Record any remaining actions and the applicable service / acceptance documents before handover.</p><div class="signatures"><p>Prepared / reviewed by:<br><br>Name: ____________________<br>Date: ____________________</p><p>Customer acknowledgement, if applicable:<br><br>Name: ____________________<br>Date: ____________________</p></div><footer>${esc(audience)} - Generated ${esc(stamp)}<br>Source: ${esc(origin)} - This exported snapshot does not update the shared app.</footer></section></main></body></html>`;
 return {html,filename};
}


function visibleIssues(data,customer){const ids=new Set((data.parts||[]).map(p=>p.id));return (data.issues||[]).map(i=>customer&&('details' in i)?({...issueView({id:i.id,part_id:i.part_id,modified_at:i.modified_at,data:JSON.stringify(i)},'customer'),part:i.part}):i).filter(i=>ids.has(i.part_id)||i.part?.id===i.part_id);}
export function evidenceCandidates(data,{customer=false}={}){
 const issues=visibleIssues(data,customer).filter(i=>i.status!=='Resolved').sort((a,b)=>['Critical','High','Medium','Low'].indexOf(a.severity)-['Critical','High','Medium','Low'].indexOf(b.severity));
 const parts=data.parts.filter(p=>p.status==='Blocked'||receipt(p)!=='Matched');
 return [...issues.map(i=>({kind:'issues',item:i,caption:i.type})),...parts.map(p=>({kind:'parts',item:p,caption:p.machine+' / '+p.material+' / position '+(p.order_pos||'not recorded')}))].filter(x=>x.item.has_image).slice(0,6);
}
function photoSection(data,{customer=false}={}){
 const images=(data.reportPhotos||[]).filter(image=>!customer||image.shared!==false);
 const groups=machineGroups(images).map(([machine,photos])=>`${machineHeading(machine,data.machineTypes,'Project evidence')}<div class="evidence">${photos.slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))).map(photo=>`<figure><img src="${photo.src}" alt="${esc(photo.caption)}"><figcaption>${esc(photo.date?String(photo.date).slice(0,10)+' · ':'')}${esc(photo.caption)}</figcaption></figure>`).join('')}</div>`).join('');
 return `<h2>Selected photo evidence</h2><p>Daily, issue and checklist photos: ${images.length} embedded for offline viewing; ${data.photoFailures||0} unavailable; ${data.photoOmitted||0} omitted by the report size limit. Full galleries remain in the app.</p>${groups||'<p>No photo thumbnails included.</p>'}`;
}
async function printThumbnail(blob){
 const image=await createImageBitmap(blob),scale=Math.min(1,700/image.width,500/image.height);
 const canvas=document.createElement('canvas');canvas.width=700;canvas.height=500;
 const ctx=canvas.getContext('2d');if(!ctx){image.close();throw Error('Photo preview unavailable');}ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);const w=Math.round(image.width*scale),h=Math.round(image.height*scale);ctx.drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h);image.close();return canvas.toDataURL('image/jpeg',0.75);
}
export function launchPrintReport(report,reportWindow){
 if(!reportWindow||reportWindow.closed)throw Error('Allow pop-ups for this site, then try Print / Save PDF again.');
 reportWindow.sessionStorage.setItem('overhaul-print-report',report.html);
 reportWindow.location.replace('/overhaul-report.html');
}
export function reportPhotoCandidates(data,{customer=false}={}){
 const entries=new Map((data.entries||[]).map(e=>[e.id,e])),pid=encodeURIComponent(data.project.id),items=[];
 for(const ph of data.photos||[]){const entry=entries.get(ph.entry_id);if(entry&&!ph.deleted_at&&(!customer||ph.customer_visible))items.push({id:ph.id,kind:'daily',machine:entry.machine,date:entry.report_date,shared:!!ph.customer_visible,caption:entry.task||'Daily photo',url:'/api/projects/'+pid+'/work/photos/'+encodeURIComponent(ph.id)});}
 for(const [kind,rows]of [['issues',visibleIssues(data,customer)],['parts',data.parts]])for(const item of rows||[])if(item.has_image){for(let index=0;index<Math.min(8,item.image_count||1);index++)items.push({id:item.id,kind,machine:item.machine||item.part?.machine||'',date:item.modified_at||'',caption:kind==='issues'?item.type:item.material+' / position '+(item.order_pos||'not recorded'),url:'/api/projects/'+pid+'/'+kind+'/'+encodeURIComponent(item.id)+'/image?index='+index});}
 return items;
}
export async function prepareReportPhotos(data,options={}){
 const candidates=reportPhotoCandidates(data,options),selected=candidates.slice(0,60),reportPhotos=[];let photoFailures=0,cursor=0;
 await Promise.all(Array.from({length:Math.min(3,selected.length)},async()=>{while(cursor<selected.length){const order=cursor++,x=selected[order];try{const response=await fetch(x.url,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Image unavailable');const blob=await response.blob();if(!['image/jpeg','image/png','image/webp'].includes(blob.type)||blob.size>2500000)throw Error('Unsupported image');const src=await printThumbnail(blob);reportPhotos.push({...x,src,order});}catch{photoFailures++;}}}));
 const embedded=[];
 let chars=0;
 for(const photo of reportPhotos.sort((a,b)=>a.order-b.order)){
  if(chars+photo.src.length>3_500_000)continue;
  chars+=photo.src.length;
  embedded.push(photo);
 }
 return {...data,reportPhotos:embedded,photoFailures,photoOmitted:candidates.length-embedded.length-photoFailures};
}
function dailyTotals(tasks){
 let weight=0,planned=0,actual=0,recorded=false,finished=0;
 for(const task of tasks){
  weight+=task.planned_days;
  planned+=task.planned_days*task.planned;
  actual+=task.planned_days*(task.progress??0);
  recorded ||= task.progress!=null;
  finished+=Number(task.progress===100);
 }
 return {planned:weight?planned/weight:null,actual:recorded?actual/weight:null,finished};
}

const percent=value=>value==null?'—':Number(value.toFixed(1))+'%';

function progressTrack(planned,actual){
 const width=value=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
 return `<div>Plan ${percent(planned)} · Actual ${percent(actual)}</div><div style="height:8px;background:#e6ecf6;border-radius:4px;position:relative;overflow:hidden;margin-top:4px">
 <div style="position:absolute;inset:0 auto 0 0;width:${width(planned)}%;background:#b6c7ea"></div>
 <div style="position:absolute;inset:0 auto 0 0;width:${width(actual)}%;background:${actual===100?'#22836d':'#3558a8'}"></div></div>`;
}

function machineProgressRows(tasks,withUpdates=false,types=[],showLastUpdate=false,scope=[]){
 const groups=new Map(machineGroups(tasks));for(const machine of scope)if(!groups.has(machine))groups.set(machine,[]);
 return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([machine,group])=>{
  const progress=dailyTotals(group);
  return [esc(machineLabel(machine,types)),group.length?percent(progress.planned):'No task plan',percent(progress.actual),progress.finished+' / '+group.length,
   ...withUpdates?[group.filter(task=>task.recorded!=null).length]:[],
   ...showLastUpdate?[group.some(task=>task.last_update)?date(group.map(task=>task.last_update).filter(Boolean).sort().at(-1)):'No progress update recorded']:[]];
 });
}

function machineGroups(rows){
 const groups=new Map();
 for(const row of rows){
  const key=row.machine||'';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
 }
 return [...groups].sort(([a],[b])=>a.localeCompare(b));
}

function machineHeading(machine,types,fallback='Project-wide'){
 return '<h3 class="report-machine">'+esc(machine?machineLabel(machine,types):fallback)+'</h3>';
}

const orderPosition=part=>esc(part.order_no||'—')+' / '+esc(part.order_pos||'—');
const partDetails=part=>'<strong>'+esc(part.material)+'</strong><br>'+esc(part.designation||'')+
 (part.category?'<br><small>'+esc(part.category)+'</small>':'');

function selectAttentionParts(parts,openIssues){
 const priority=part=>part.status==='Blocked'?0:openIssues.has(part.id)?1:part.replaced==null?2:3;
 const queues=machineGroups(parts);
 const candidates=queues.flatMap(([,group])=>{
  const positions=[0,0,0,0];
  return group.map(part=>{
   const rank=priority(part);
   return {part,rank,position:positions[rank]++};
  });
 });
 return candidates.sort((a,b)=>a.rank-b.rank||a.position-b.position).slice(0,60).map(row=>row.part);
}

function groupedTables(records,types,heads,rows){
 return machineGroups(records).map(([machine,group])=>{
  const values=rows(group);
  return values.length?machineHeading(machine,types)+table(heads,values):'';
 }).join('')||'<p>None recorded</p>';
}

function commentsTable(entries,customer,taskNames=new Map(),types=[]){
 return groupedTables(entries,types,['Date','Task','From','Comment'],group=>{
  const rows=[];
  for(const entry of group.slice().sort((a,b)=>a.report_date.localeCompare(b.report_date))){
   const prefix=[date(entry.report_date),esc(entry.task||taskNames.get(entry.task_id)||'Machine note')];
   if(entry.external_comment)rows.push([...prefix,entry.comment_side==='Customer'?'Customer':'Krones',esc(entry.external_comment)]);
   if(!customer&&entry.internal_comment)rows.push([...prefix,'Private Krones note',esc(entry.internal_comment)]);
  }
  return rows;
 });
}

export function buildDailyProgressReport(data,{customer=false,origin=''}={}){
 const {project,site,tasks,entries,reportMeta}=data;
 const reportDate=reportMeta.date;
 const totals=dailyTotals(tasks);
 const changed=tasks.filter(task=>task.recorded!=null);
 const machineRows=machineProgressRows(tasks,true,data.machineTypes,true,data.machineScope);
 const followUps=reportMeta.issueHistoryAvailable===false
  ? '<p>Issue history is unavailable for this cutoff.</p>'
  : groupedTables(data.issues||[],data.machineTypes,['Source part and order','Issue and status','Impact / summary','Follow-up owner','Next action and due'],group=>group.map(issue=>{
   const follow=issue.follow_up;
   const overdue=follow&&issue.status!=='Resolved'&&follow.due<reportDate;
   return [esc(issue.part.material)+' · '+esc(issue.part.designation)+'<br>Order '+orderPosition(issue.part),
    esc(issue.type)+' · '+esc(issue.severity)+'<br>'+esc(issue.status),esc(issue.summary||'—'),esc(follow?.owner||'—'),
    follow?esc(follow.action)+'<br>'+date(follow.due)+(overdue?' · Overdue':''):'—'];
  }));
 const updates=groupedTables(tasks,data.machineTypes,['Task','Plan and actual through date','Update on date','Completed'],group=>group.slice().sort((a,b)=>a.start_date.localeCompare(b.start_date)).map(task=>[
  esc(task.title),progressTrack(task.planned,task.progress),
  task.recorded==null?'No update on this date':percent(task.recorded),
  task.completed_date?date(task.completed_date):'—'
 ]));
 const title='Daily Progress Report — '+project.name+' — '+reportDate;
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>${esc(title)}</title><style>
 @page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{margin:0;color:#18324e;background:white;font:10pt/1.45 Arial,sans-serif}.sheet{max-width:960px;margin:auto;padding:24px}header{display:flex;justify-content:space-between;align-items:center;padding-bottom:14px;border-bottom:3px solid #2f51a3}header img{width:140px}header p{text-align:right;font-size:9pt;margin:0;color:#526981}h1{font-size:24pt;line-height:1.1;margin:22px 0 8px}h2{font-size:13pt;margin:20px 0 8px;color:#2f51a3}p{margin:5px 0}.evidence{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.evidence figure{margin:0;break-inside:avoid}.evidence img{width:100%;height:150px;object-fit:contain;border:1px solid #d6dfeb}.evidence figcaption{font-size:8pt;overflow-wrap:anywhere}.project{font-size:14pt;font-weight:bold}.meta,.report-method{color:#526981}.totals{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:18px 0 8px}.totals>div{padding:9px;background:#edf3fa;border:1px solid #d6dfeb;border-radius:6px}.totals dt{font-size:9pt}.totals dd{margin:3px 0 0;font-size:16pt;font-weight:bold}.totals>div:nth-child(2) dd{color:#176a58}table{border-collapse:collapse;width:100%;font-size:9pt}thead{display:table-header-group}th{background:#2f51a3;color:white;text-align:left}th,td{padding:7px;border-bottom:1px solid #d6dfeb;vertical-align:top}td{white-space:pre-wrap;overflow-wrap:anywhere}tr:nth-child(even) td{background:#f3f6fb}tr,.totals{break-inside:avoid}h2,.report-machine{break-after:avoid}.report-machine{font-size:11pt;margin:14px 0 4px;color:#18324e}.toolbar{padding:12px;border-bottom:1px solid #d6dfeb}.toolbar button{padding:8px 14px;background:#2f51a3;color:white;border:0;border-radius:5px;cursor:pointer;font:inherit}.report-method{font-size:8pt;margin:4px 0 8px}@media print{.toolbar{display:none}.sheet{padding:0}h1{margin-top:16px}h2{margin-top:14px}.report-machine{margin-top:9px}.totals{margin-top:12px}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
 </style></head><body>
 <div class="toolbar"><button id="print-report">Print / Save PDF</button></div>
 <main class="sheet"><header><img src="${esc(origin)}/krones-logo.png" alt="Krones"><p>OVERHAUL WORKSPACE<br>${customer?'Customer report':'Team report'}</p></header>
 <h1>Daily Progress Report</h1><p class="project">${esc(project.name)}</p>${data.currentCloseoutException?'<p class="notice"><strong>Current project closed by admin exception.</strong> Outstanding work is not certified complete. This notice reflects current project state, not the historical report cutoff.</p>':''}${project.simulated?'<p><strong>Simulated service records.</strong> Use for workflow demonstration and training.</p>':''}
 <p class="meta">${site?.name?esc(site.name)+' · ':''}${date(project.start_date)} – ${date(reportDate)} (Bangkok)</p>
 <dl class="totals"><div><dt>Planned progress</dt><dd>${percent(totals.planned)}</dd></div><div><dt>Actual progress</dt><dd>${percent(totals.actual)}</dd></div><div><dt>Tasks complete</dt><dd>${totals.finished} / ${tasks.length}</dd></div><div><dt>Tasks updated on date</dt><dd>${changed.length}</dd></div></dl>
 <p class="report-method">Planned progress uses the current plan through the report date. Actual progress uses saved updates through that date. Both are weighted by planned days. Tasks without a saved update contribute zero earned progress points. A dash means no value was recorded.</p>
 <h2>Progress by machine</h2>${data.reportMeta?.machineScopeBasis?`<p class="report-method">${esc(data.reportMeta.machineScopeBasis)}</p>`:""}${table(['Machine','Planned','Actual','Complete','Updated on date','Latest update by cutoff'],machineRows)}
 <h2>All task progress through ${date(reportDate)}</h2><p>Actual progress carries forward from earlier days. The update column shows entries saved for the selected report date.</p>${updates}
 <h2>Part issues and follow-up at cutoff</h2>${followUps}
 <h2>Conversation through the report date</h2>${commentsTable(entries,customer,undefined,data.machineTypes)}
 ${photoSection(data,{customer})}
 </main>
 </body></html>`;
 return {html};
}

export async function preparePrintReport(data,options={}){
 if(data.reportMeta?.mode==='daily')return buildDailyProgressReport(await prepareReportPhotos(data,options),options);
 return buildPrintReport(await prepareReportPhotos(data,options),options);
}

export async function waitForReportPage(reportWindow){
 if(!reportWindow||reportWindow.closed)throw Error('Allow pop-ups for this site, then try Print / Save PDF again.');
 await new Promise((resolve,reject)=>{
  let timer,timeout;
  const check=()=>{try{if(reportWindow.closed){clearInterval(timer);clearTimeout(timeout);reject(Error('The report window was closed.'));return;}if(reportWindow.location.pathname==='/overhaul-report.html'&&reportWindow.document.readyState==='complete'){clearInterval(timer);clearTimeout(timeout);resolve();}}catch{/* Wait for the same-origin report page to load. */}};
  timer=setInterval(check,100);
  timeout=setTimeout(()=>{clearInterval(timer);reject(Error('The report page could not load. Please try again.'));},15000);check();
 });
}
export function showPrintReport(report,reportWindow){
 if(!reportWindow||reportWindow.closed)throw Error('Allow pop-ups for this site, then try Print / Save PDF again.');
 // Replace content without document.open/write, preserving the meaningful report URL.
 reportWindow.document.documentElement.innerHTML=report.html;
 const button=reportWindow.document.getElementById('print-report');button.addEventListener('click',async()=>{button.disabled=true;try{await Promise.all(Array.from(reportWindow.document.images).map(img=>img.decode?.().catch(()=>{})));reportWindow.print();}finally{button.disabled=false;}});
}



