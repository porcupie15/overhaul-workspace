'use client';

import {useEffect,useRef,useState} from 'react';
import {Download,Mail,Share2} from 'lucide-react';
import CalendarRangeSelect from '@/components/ui/calendar-range-select';

export default function ReportOptions({project,api,busy,submit,canShareCustomer,initialMode='latest'}:any){
 const [mode,setMode]=useState(initialMode),[start,setStart]=useState(''),[end,setEnd]=useState(''),[info,setInfo]=useState<any>(null),[error,setError]=useState(''),[attempt,retry]=useState(0);
 const [pdf,setPdf]=useState<File|null>(null),[preparing,setPreparing]=useState(false),[sharing,setSharing]=useState(false),[shareError,setShareError]=useState('');
 const pending=useRef<AbortController|null>(null);
 const shareButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>()=>pending.current?.abort(),[]);
 useEffect(()=>{if(pdf)shareButton.current?.focus({preventScroll:true});},[pdf]);
 useEffect(()=>{let live=true;setError('');api('projects/'+project.id+'/report?info=1').then((r:any)=>{if(live){setInfo(r);setStart(r.today);setEnd(r.today);}}).catch((e:any)=>{if(live)setError(e.message);});return()=>{live=false;};},[project.id,attempt]);
 const first=info?.history_start?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(info.history_start)):'';
 const daily=mode==='daily';
 const dailyMax=info?.today;
 const invalidDaily=daily&&(!start||start<project.start_date||start>dailyMax);
 const historicalMin=first>project.start_date?first:project.start_date;
 const invalidDate=invalidDaily||mode==='day'&&dailyMax<historicalMin||mode==='range'&&dailyMax<historicalMin;

 function changeScope(next:string){
  if(next==='daily'&&dailyMax&&(start<project.start_date||start>dailyMax))setStart(dailyMax);
  if(next==='day'&&start<historicalMin)setStart(historicalMin);
  if(next==='range'){
   const from=start<historicalMin?historicalMin:start;
   setStart(from);
   if(end<from)setEnd(from);
  }
  setMode(next);
 }

 const title='Overhaul report — '+project.name;
 const message='Please find the customer overhaul report attached.';
 const fileShare=!!pdf&&typeof navigator.share==='function'&&navigator.canShare?.({files:[pdf]})===true;
 async function prepareCustomerReport(options:Record<string,string>){
  const controller=new AbortController();
  pending.current?.abort();pending.current=controller;
  setPdf(null);setPreparing(true);setShareError('');
  try{
   const [report,{renderCustomerPdf}]=await Promise.all([
    api('projects/'+project.id+'/customer-report?'+new URLSearchParams(options),{signal:controller.signal}),
    import('../lib/customer-pdf.mjs')
   ]);
   const file=await renderCustomerPdf(report.html,options.mode,project.name,controller.signal);
   if(!controller.signal.aborted)setPdf(file);
  }catch(error){if(!controller.signal.aborted)setShareError(error instanceof Error?error.message:'Could not prepare the PDF. Try again.');}
  finally{if(!controller.signal.aborted)setPreparing(false);}
 }
 async function chooseEmailApp(){
  if(!pdf)return;
  setSharing(true);setShareError('');
  try{await navigator.share({title,text:message,files:[pdf]});}
  catch(error){if(!(error instanceof DOMException&&error.name==='AbortError'))setShareError('The share menu could not open. Use one of the email options below.');}
  finally{setSharing(false);}
 }
 async function saveDraft(){
  if(!pdf)return;
  try{const {downloadCustomerDraft}=await import('../lib/customer-pdf.mjs');await downloadCustomerDraft(pdf,title);}
  catch{setShareError('Could not save the email draft. Download the PDF and attach it in your email app.');}
 }
 const gmail='https://mail.google.com/mail/?'+new URLSearchParams({view:'cm',fs:'1',su:title,body:message});
 const outlook='https://outlook.office.com/mail/deeplink/compose?'+new URLSearchParams({subject:title,body:message});

 return <form className="report-options" onSubmit={e=>{
  e.preventDefault();
  const dates=new FormData(e.currentTarget);
  const selected=String(dates.get('start')||start);
  const options={mode,start:selected,end:mode==='range'?String(dates.get('end')||end):selected};
  const action=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('data-report-action');
  if(action==='customer'){void prepareCustomerReport(options);return;}
  submit(options);
 }}>
 <fieldset disabled={busy||preparing} className="report-scope-fields" onChange={()=>{setPdf(null);setShareError('');}}>

 <label className="field"><span>Report scope</span><select disabled={!info} value={mode} onChange={e=>changeScope(e.target.value)}>
  <option value="latest">Whole project — latest saved state</option>
  <option value="daily">Daily progress report (Cumulative from project start)</option>
  <option value="day">Historical day</option>
  <option value="range">Historical date range</option>
 </select></label>
 {mode!=='latest'&&<div className="form-two">
  <label className="field"><span>{mode==='range'?'From date':daily?'Through date':'Report date'}</span><input required type="date" name="start" min={daily?project.start_date:historicalMin} max={info?.today} value={start} onChange={e=>{setStart(e.target.value);if(e.target.value>end)setEnd(e.target.value);}}/></label>
  {mode==='range'&&<label className="field"><span>To date</span><input required type="date" name="end" min={start>first?start:first} max={info?.today} value={end} onChange={e=>setEnd(e.target.value)}/></label>}
 </div>}
 {mode==='range'&&info&&historicalMin<=info.today&&<CalendarRangeSelect start={start} end={end} min={historicalMin} max={info.today}
  onApply={(from,to)=>{setStart(from);setEnd(to);setPdf(null);setShareError('');}}/>}
 {daily?<p className="subtle">Includes every task and all recorded conversation and photos from project start through the selected date. Each task shows its latest progress through that date.</p>:<>
  {(mode==='day'||mode==='range')&&<div className="alert warning"><strong>Verified historical state</strong><p>Historical reports use the saved state at the end of the selected day in Bangkok time. Conversation and daily photos are limited to the selected day or date range.</p>{first&&<p>Verified history starts: <b>{first}</b>. Earlier states cannot be reconstructed. A range starting earlier has only partial activity history.</p>}</div>}
  <p className="subtle">Customer reports include only information currently shared with that customer. The Excel archive includes service dates, machines, parts and issues for future investigation.</p>
 </>}
 {daily&&dailyMax<project.start_date&&<p role="status">Daily reports are available from the project start date.</p>}
 {error&&<div className="alert error" role="alert">{error} <button type="button" className="text-button" onClick={()=>retry(n=>n+1)}>Try again</button></div>}
 </fieldset>
 <div className="form-footer">
  {canShareCustomer&&<button type="submit" data-report-action="customer" className="button secondary" disabled={busy||preparing||!info||invalidDate}><Mail size={16}/>{preparing?'Preparing customer PDF…':'Send report to customer'}</button>}
  <button className="button primary" disabled={busy||preparing||!info||invalidDate}>Create report</button>
 </div>
 {shareError&&<p className="alert error" role="alert">{shareError}</p>}
 {pdf&&<section className="customer-report-options">
  <strong role="status">Customer PDF is ready</strong>
  {fileShare?<><p className="subtle">Choose Outlook, Gmail, or another email app. Add the recipient there and review before sending.</p>
   <button ref={shareButton} type="button" className="button primary" disabled={sharing} onClick={()=>void chooseEmailApp()}><Share2 size={16}/>Choose email app</button></>:<p className="subtle">Open an email draft with the PDF attached, or download the PDF to attach in webmail.</p>}
  <div className="customer-email-actions">
   <button ref={!fileShare?shareButton:undefined} type="button" className="button secondary" onClick={()=>void saveDraft()}><Mail size={16}/>Download email draft</button>
   <button type="button" className="button secondary" onClick={()=>void import('../lib/customer-pdf.mjs').then(({downloadFile})=>downloadFile(pdf))}><Download size={16}/>Download PDF</button>
  </div>
  <div className="customer-email-actions">
   <a href={gmail} target="_blank" rel="noopener noreferrer">Open Gmail</a>
   <a href={outlook} target="_blank" rel="noopener noreferrer">Open Outlook on the web</a>
  </div>
 </section>}
 </form>;
}
