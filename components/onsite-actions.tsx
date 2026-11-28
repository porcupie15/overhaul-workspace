'use client';

import {useEffect,useRef,useState,type ReactNode} from 'react';
import {thaiText} from '../lib/thai.mjs';
import SearchField from './ui/search-field';

type Row = {
  id:string; machine:string; material:string; designation:string; orderPos:string;
  status:string; state:string; next:string; planned:number|null; installed:number|null; outstanding:number;
  note:string; due:string; delivered:number; critical:boolean; issueId:string; verified:boolean; canAccept:boolean; canHandoff:boolean; assignedToMe:boolean;
  request:{quantity:number;message:string;due:string}|null; carryover:{reason:string;owner:string;due:string}|null;
};
type Result = {enabled:boolean; rows:Row[]; machines:string[]; total:number; pageSize:number; page:number; revision:number;
  numbers:{total:number;completed:number;pending:number;carryover:number;externalIssues:number}};
const labels:Record<string,string> = {
  record:'Record work',triage:'Review blocker',assigned:'Resolve assigned work','issue-review':'Review issue',
  'issue-revise':'Revise issue',verify:'Review replacement entry',delivery:'Await delivery',resume:'Confirm delivered parts',
  handoff:'Accept shift handover',complete:'Work recorded',carryover:'Approved carryover',shared:'Shared update'
};
const actionLabels:Record<string,string>={handoff:'Send shift handover',assign:'Assign internal follow-up',request:'Share delivery request',carryover:'Approve carryover'};

export default function OnsiteActions({project,role,account,api,write,openPart,openIssue,openIssues,openApprovals,openChecklist,openProgress,finish,report,queued,renderEdit,savePart,getDraft,onDraftChange,initialMachine=''}:{
  project:{id:string;revision:number;status:string}; role:string; account:string; api:(path:string)=>Promise<any>;
  write:(path:string,method:string,value:any)=>Promise<any>; openPart:(row:Row)=>void; openIssue:(id:string)=>void;
  openIssues:()=>void; openApprovals:()=>void; openChecklist:()=>void; openProgress:()=>void; onDraftChange:(dirty:boolean)=>void; finish:(revision:number,override?:{password:string;reason:string})=>Promise<void>; report:()=>void; queued:number;
  renderEdit:(part:any,busy:boolean,next:boolean,submit:(value:any,advance:boolean)=>void,dirty:()=>void,leave:(action:()=>void)=>void)=>ReactNode;
  savePart:(part:any,value:any)=>Promise<void>; getDraft:(part:string)=>any; initialMachine?:string
}) {
  const lead=role==='team_lead', customer=role==='customer';
  const [filter,setFilter]=useState(initialMachine?'open':'mine'),[machine,setMachine]=useState(initialMachine),[query,setQuery]=useState(''),[page,setPage]=useState(0);
  const [data,setData]=useState<Result|null>(null),[selected,setSelected]=useState(''),[refresh,setRefresh]=useState(0);
  const [action,setAction]=useState(''),[owner,setOwner]=useState(''),[note,setNote]=useState(''),[quantity,setQuantity]=useState('1'),[permitted,setPermitted]=useState(false);
  const [dueDate,setDueDate]=useState('');
  const [assignees,setAssignees]=useState<{id:string;name:string}[]>([]),[assigneePart,setAssigneePart]=useState('');
  const [assigneeLoading,setAssigneeLoading]=useState(false),[assigneeError,setAssigneeError]=useState(''),[assigneeRetry,setAssigneeRetry]=useState(0);
  const [overrideReason,setOverrideReason]=useState(''),[overridePassword,setOverridePassword]=useState('');
  useEffect(()=>{setOverrideReason('');setOverridePassword('');},[project.id]);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [editing,setEditing]=useState(false),[editor,setEditor]=useState<{id:string;part:any}|null>(null);
  const [editorError,setEditorError]=useState(''),[mobileDetail,setMobileDetail]=useState(false);
  const [locate,setLocate]=useState('');
  const queueBody=useRef<HTMLDivElement>(null),detailPanel=useRef<HTMLDivElement>(null),editorPanel=useRef<HTMLDivElement>(null);
  const deliveryInput=useRef<HTMLInputElement>(null),routeSelect=useRef<HTMLSelectElement>(null);
  const dirty=useRef(false),snapshots=useRef(new Map<string,any>());
  const pageSelection=useRef<'first'|'last'|null>(null);
  const [navigating,setNavigating]=useState(false);
  const scopeParams=(index:number,part='')=>new URLSearchParams({filter,machine,search:query,page:String(index),locate:part});
  const path=`projects/${project.id}/onsite`;
  const row=data?.rows.find(part=>part.id===selected) || data?.rows[0];
  const rowIndex=data?.rows.findIndex(part=>part.id===row?.id)??-1;
  const activePage=data?.page??page;
  const position=data&&row ? activePage*data.pageSize+rowIndex+1 : 0;
  const canMoveNext=!!data&&position<data.total;
  useEffect(()=>{
    if(!action||!row||customer)return;
    let live=true;
    const id=row.id;
    setAssignees([]);setAssigneePart('');setAssigneeError('');setAssigneeLoading(true);
    api(path+'?'+new URLSearchParams({assigneesFor:id})).then(result=>{
      if(!live)return;
      setAssignees(result.assignees);setAssigneePart(id);
    }).catch(()=>{if(live)setAssigneeError('Could not load engineers. Try again.');})
      .finally(()=>{if(live)setAssigneeLoading(false);});
    return()=>{live=false;};
  },[path,row?.id,!!action,customer,assigneeRetry,project.revision]);
  useEffect(()=>{
    let live=true;
    const timer=setTimeout(()=>{
      api(path+'?'+scopeParams(page,locate)).then(result=>{
        if(!live)return;
        setData(result);
        if(pageSelection.current){
          setSelected((pageSelection.current==='last'?result.rows.at(-1):result.rows[0])?.id||'');
          pageSelection.current=null;
        }
      }).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setNavigating(false);});
    },query?180:0);
    return()=>{live=false;clearTimeout(timer);};
  },[path,filter,machine,query,page,locate,project.revision,refresh]);
  useEffect(()=>{
    if(!editing||!row)return;
    let live=true;
    const id=row.id;
    if(dirty.current&&editor?.id===id)return;
    setEditorError('');
    const draft=getDraft(id);
    if(draft){setEditor({id,part:draft});return;}
    api(`projects/${project.id}/parts/${id}`).then(result=>{
      snapshots.current.set(id,result.part);
      if(live&&(!dirty.current||editor?.id!==id))setEditor({id,part:result.part});
    }).catch(e=>{
      if(!live)return;
      const cached=snapshots.current.get(id);
      if(!navigator.onLine&&cached)setEditor({id,part:cached});
      else setEditorError(e.message);
    });
    return()=>{live=false;};
  },[editing,row?.id,project.id,project.revision]);
  useEffect(()=>{
    if(editing&&editor?.id===row?.id&&editorPanel.current){
      const panel=editorPanel.current;
      const bounds=panel.getBoundingClientRect();
      if(bounds.top<55||bounds.top>innerHeight-220)panel.scrollIntoView({block:'start'});
    }
  },[editing,editor?.id,row?.id]);
  useEffect(()=>{
    const list=queueBody.current;
    const current=list?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if(!list||!current)return;
    const outer=list.getBoundingClientRect(),inner=current.getBoundingClientRect();
    if(inner.top<outer.top)list.scrollTop-=outer.top-inner.top;
    else if(inner.bottom>outer.bottom)list.scrollTop+=inner.bottom-outer.bottom;
  },[row?.id,activePage]);
  function clearForm(){setAction('');setOwner('');setNote('');setQuantity('1');setPermitted(false);setDueDate('');}
  function markDraft(value:boolean){
    dirty.current=value;
    onDraftChange(value);
  }
  function canNavigate(){
    if(busy||navigating)return false;
    const prompt='Discard unsaved changes in this form?';
    if(dirty.current&&!window.confirm(document.documentElement.lang==='th'?thaiText(prompt):prompt))return false;
    markDraft(false);
    return true;
  }
  function leave(action:()=>void){
    if(!canNavigate())return;
    clearForm();setEditing(false);setEditor(null);
    action();
  }
  function changeScope(update:()=>void){
    if(busy||(dirty.current&&!canNavigate()))return;
    setEditing(false);setEditor(null);
    pageSelection.current='first';setNavigating(true);update();setPage(0);setLocate('');
    setMobileDetail(false);clearForm();setError('');setRefresh(v=>v+1);
  }
  function selectPart(id:string){setSelected(id);clearForm();setEditorError('');}
  function openDetail(id:string){
    if(id!==row?.id&&!canNavigate())return;
    if(id===row?.id){showSelected();return;}
    selectPart(id);showSelected();
  }
  function goPage(index:number,last=false){
    if(index<0||index===activePage)return;
    pageSelection.current=last?'last':'first';setNavigating(true);setLocate('');clearForm();setPage(index);
    if(index===page)setRefresh(v=>v+1);
  }
  function walk(direction:number){
    if(!canNavigate())return;
    const neighbour=data?.rows[rowIndex+direction];
    if(neighbour)selectPart(neighbour.id);
    else goPage(activePage+direction,direction<0);
  }
  async function submitReplacement(value:any,advance:boolean){
    if(!row||editor?.id!==row.id||!data)return;
    setBusy(true);setEditorError('');setNotice('');
    try{
      let next:Row|undefined=data.rows[rowIndex+1];
      let nextPage:Result|undefined;
      if(advance&&!next&&canMoveNext){
        try{
          nextPage=await api(path+'?'+scopeParams(activePage+1));
          next=nextPage?.rows[0];
        }catch{/* The current replacement can still be saved locally. */}
      }
      await savePart(editor.part,value);
      markDraft(false);
      setEditor({id:row.id,part:{...editor.part,...value}});
      if(advance&&next){if(nextPage)setData(nextPage);selectPart(next.id);setLocate(next.id);}
      setNotice(advance&&!next?'Replacement saved on this device. The next page is unavailable.':'Replacement saved on this device. Shared totals update after sync.');
    }catch(e:any){setEditorError(e.message);}
    finally{setBusy(false);}
  }
  async function runTask(job:()=>Promise<void>){
    setBusy(true);setError('');setNotice('');
    try{await job();markDraft(false);clearForm();setRefresh(v=>v+1);setNotice('Saved to the shared workspace.');}
    catch(e:any){setError(e.message);setRefresh(v=>v+1);}
    finally{setBusy(false);}
  }
  function save(command:string){
    if(!row||!data)return;
    void runTask(()=>write(path,'POST',{revision:data.revision,partId:row.id,action:command,owner,note,due_date:dueDate,quantity:Number(quantity),permitted}));
  }
  const available = data?.enabled && row && project.status==='Active';
  const handover=project.status==='Finished';
  const canRoute=!!available&&!customer&&(!row.verified||row.critical)&&(lead||row.canHandoff);
  const assigneeReady=!!row&&assigneePart===row.id&&!assigneeLoading&&!assigneeError;
  const today=new Date(Date.now()+7*60*60*1000).toISOString().slice(0,10);
  const assignedToEngineer = !!row && row.assignedToMe;
  function showSelected(){
    setMobileDetail(true);
    requestAnimationFrame(()=>detailPanel.current?.focus({preventScroll:false}));
  }
  function showEditor(){
    if(action&&!canNavigate())return;
    if(action)clearForm();
    showSelected();
    setEditing(true);
  }

  let nextAction:{label:string; open:()=>void}|undefined;
  let nextInstruction='';
  let recipient='';
  if(available&&!navigating){
    if(customer&&row.state==='delivery'){
      recipient='Engineer';
      nextInstruction='Record how many parts arrived. The engineer will confirm how many were installed.';
      nextAction={label:'Open delivery entry',open:()=>{showSelected();requestAnimationFrame(()=>deliveryInput.current?.focus());}};
    }else if(lead&&row.state==='issue-review'&&row.issueId){
      nextInstruction='Review the issue and decide whether to approve it or request more information.';
      nextAction={label:'Review linked issue',open:()=>leave(()=>openIssue(row.issueId))};
    }else if(lead&&canRoute&&['triage','assigned'].includes(row.state)){
      nextInstruction='Review the blocker and choose who should take the next action.';
      nextAction={label:'Open work routing',open:()=>{showSelected();requestAnimationFrame(()=>routeSelect.current?.focus());}};
    }else if(!customer&&row.state==='handoff'&&row.canAccept){
      nextInstruction='Review the current result before accepting the shift handover.';
      nextAction={label:'Open shift handover',open:showSelected};
    }else if(!lead&&!customer&&row.state==='issue-revise'&&assignedToEngineer&&row.issueId){
      recipient='Team Lead';
      nextInstruction='Read the feedback and update the issue for the team lead.';
      nextAction={label:'Open issue feedback',open:()=>leave(()=>openIssue(row.issueId))};
    }else if((!lead&&!customer&&assignedToEngineer&&['record','assigned','resume'].includes(row.state))||(lead&&row.state==='verify')){
      nextInstruction=row.state==='resume'?'Check the delivered parts and record how many were installed.':lead?'Check the recorded installation quantity and any difference from the plan.':'Record the number installed and the current work status.';
      nextAction={label:'Open replacement entry',open:showEditor};
    }
  }
  return <section className="onsite-workspace">
    <header className="onsite-heading"><div><h1>{customer?'Project updates':'My Actions'}</h1>
      <p>{customer?'Shared delivery requests and handover':'Review open work, handoffs and replacement records across the project.'}</p></div>
      <div className="onsite-buttons">{customer&&<button className="button primary small" onClick={()=>leave(report)}>{handover?'View handover report':'Open daily progress report'}</button>}
      <button className="button secondary small" onClick={()=>setRefresh(v=>v+1)}>Refresh actions</button></div></header>
    {data&&!data.enabled&&<div className="panel onsite-guide"><h2>Guided workflow is not enabled</h2><p>Once enabled, the workflow cannot be disabled. Resolve open work or approve permitted carryover before finishing the project.</p>{lead?<button className="button primary" disabled={busy||project.status!=='Active'} onClick={()=>void runTask(()=>write(path,'POST',{action:'enable',revision:data.revision}))}>Enable guided workflow</button>:<p>Ask the team lead to enable guided workflow for this project.</p>}</div>}



    {error&&<div className="alert error" role="alert">{error}</div>}
    {notice&&<div className="alert" role="status">{notice}</div>}
    {!!queued&&<p className="alert warning">{queued} checklist save(s) pending on this account. Sync before closeout.</p>}
    {data?.enabled&&!customer&&<div className="onsite-metrics">
      <div><strong>{data.numbers.total.toLocaleString()}</strong><span>Checklist records</span></div>
      <div><strong>{data.numbers.completed.toLocaleString()}</strong><span>Accounted for</span></div>
      <div><strong>{data.numbers.pending.toLocaleString()}</strong><span>Open before closeout</span></div>
      <div><strong>{data.numbers.carryover.toLocaleString()}</strong><span>Approved carryover</span></div>
    </div>}
    <div className="onsite-tools">
      <label>Queue<select aria-label="Queue" value={filter} onChange={e=>changeScope(()=>setFilter(e.target.value))}>
        <option value="mine">{customer?'My requests':'My actions'}</option><option value="open">Open work</option>
        <option value="all">{customer?'All shared updates':'All checklist records'}</option><option value="carryover">Carryover</option>
        {!customer&&<option value="complete">Accounted for</option>}</select></label>
      <label>Machine<select aria-label="Machine" value={machine} onChange={e=>changeScope(()=>setMachine(e.target.value))}>
        <option value="">All machines</option>{data?.machines.map(machine=><option key={machine}>{machine}</option>)}</select></label>
      <SearchField className="action-search" label="Search parts" placeholder="Material, description, order no. or position…" visibleLabel value={query} onValueChange={value=>changeScope(()=>setQuery(value))}/>
    </div>
    {!data?<p>{error?'Refresh the action queue to try again.':'Loading the action queue…'}</p>:<div className="onsite-board" data-mobile-detail={mobileDetail&&!!row}>
      <div className="panel onsite-queue"><div className="onsite-queue-head"><strong>{data.total.toLocaleString()} matching records</strong></div>
        <div className="onsite-queue-body" ref={queueBody}>
        {data.rows.length?data.rows.map(item=><button type="button" key={item.id} disabled={busy||navigating} aria-pressed={row?.id===item.id} onClick={()=>openDetail(item.id)}>
          <span><strong>{item.designation}</strong><small>{item.machine} · {item.material} · Pos. {item.orderPos||'—'}</small></span>
          <span className="onsite-queue-state"><span className="onsite-pill">{labels[item.state]}</span>
            {item.critical&&<small className="onsite-urgency">Critical issue</small>}
            {item.due&&<small className={item.due<today&&!['complete','carryover'].includes(item.state)?'onsite-urgency':''}><span>{item.due<today&&!['complete','carryover'].includes(item.state)?'Overdue':'Due'}</span> <time dateTime={item.due}>{item.due}</time></small>}
          </span></button>):<p>{customer?'No customer actions in this view.':'No records match these filters.'}</p>}
        </div>
        {data.total>data.pageSize&&<div className="onsite-pager"><button className="button secondary small" disabled={busy||!activePage} onClick={()=>{if(canNavigate())goPage(activePage-1);}}>Previous page</button>
          <span>Page {activePage+1} of {Math.ceil(data.total/data.pageSize)}</span><button className="button secondary small" disabled={busy||(activePage+1)*data.pageSize>=data.total} onClick={()=>{if(canNavigate())goPage(activePage+1);}}>Next page</button></div>}
      </div>
      {row&&<div className="panel onsite-detail" ref={detailPanel} tabIndex={-1}>
        <nav className="onsite-part-nav" aria-label="Browse matching parts" aria-busy={navigating}>
          <button type="button" className="button secondary small onsite-back" onClick={()=>{
            if(!canNavigate())return;
            setEditing(false);setMobileDetail(false);
            requestAnimationFrame(()=>queueBody.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());
          }}>Back to queue</button>
          <span aria-live="polite">{position.toLocaleString()} of {data.total.toLocaleString()} parts</span>
          <button type="button" className="button secondary small" disabled={busy||navigating||position<=1} onClick={()=>walk(-1)}>Previous part</button>
          <button type="button" className="button secondary small" disabled={busy||navigating||!canMoveNext} onClick={()=>walk(1)}>Next part</button>
        </nav>
        <span>{row.machine} / {row.material}</span><h2>{row.designation}</h2>
        <p><span>{labels[row.state]}</span>{row.next&&<> · <strong>Responsible now</strong> <span data-no-translate={!['Engineer','Team Lead','Customer','Service team'].includes(row.next)||undefined}>{row.next}</span></>}{row.critical&&<> · <span>Critical issue open</span></>}</p>
        <div className="onsite-current-action" aria-live="polite">
          <div><strong>Next action</strong><p>{navigating?'Loading the action queue…':nextAction?nextInstruction:row.next?'The selected part is waiting for the person shown in its details.':'This part has no pending action.'}</p>
            {recipient&&<small><strong>Next recipient</strong> <span>{recipient}</span></small>}</div>
          {nextAction&&<button type="button" className="button secondary small" disabled={busy||navigating} onClick={nextAction.open}>{nextAction.label}</button>}
        </div>
        <div className="onsite-qty"><span>Planned <strong>{row.planned??'—'}</strong></span><span>Installed quantity <strong>{row.installed??'—'}</strong></span><span>Parts still to install <strong>{row.outstanding}</strong></span></div>
        {row.request&&<div className="onsite-note"><strong><span>Delivered quantity</span> {row.delivered} / {row.request.quantity}</strong><p>{row.request.message}</p></div>}
        {row.due&&<p><strong>Follow-up due date</strong> <time dateTime={row.due}>{row.due}</time></p>}
        {row.note&&!customer&&<div className="onsite-note"><strong>Internal next action</strong><p>{row.note}</p></div>}
        {row.carryover&&<div className="onsite-note"><strong>Carryover · {row.carryover.owner}</strong><p>{row.carryover.reason}</p></div>}
        <div className="onsite-buttons">
          {available&&!customer&&<button className="button primary small" disabled={busy} aria-expanded={editing} onClick={()=>{if(!editing)showEditor();else if(canNavigate()){setEditing(false);setEditor(null);}}}>{editing?'Hide quick edit':'Quick edit replacement'}</button>}
          <button className="button secondary small" onClick={()=>leave(()=>openPart(row))}>{customer?'View part':'Open full part record'}</button>
          {row.issueId&&<button className="button secondary small" onClick={()=>leave(()=>openIssue(row.issueId))}>Open linked issue</button>}
          {available&&row.state==='handoff'&&row.canAccept&&<button className="button secondary small" disabled={busy} onClick={()=>save('accept')}>Accept shift handover</button>}
        </div>
        {available&&!customer&&editing&&<div className="onsite-inline-editor" ref={editorPanel}>
          {editorError&&<div className="alert error" role="alert"><p>{editorError}</p>{editor?.id===row.id&&<p>Your entries are still in the form. Check the message and try again.</p>}</div>}
          {editor?.id===row.id?renderEdit(editor.part,busy||navigating,canMoveNext,submitReplacement,()=>markDraft(true),leave):!editorError&&<p>Loading replacement…</p>}
        </div>}
        {available&&customer&&row.state==='delivery'&&<div className="onsite-tools"><label>Quantity delivered now<input ref={deliveryInput} type="number" min="1" max={(row.request?.quantity||0)-row.delivered} value={quantity} onChange={e=>{markDraft(true);setQuantity(e.target.value);}}/></label><button className="button primary small" disabled={busy} onClick={()=>save('deliver')}>Save delivery</button></div>}
        {canRoute&&<div className="onsite-flow-form">
          <label>Route this work<select ref={routeSelect} aria-label="Route this work" value={action} onChange={e=>{if(editing&&!canNavigate())return;setEditing(false);markDraft(!!e.target.value);setAction(e.target.value);setDueDate(row.due||'');}}><option value="">Choose an action</option>
            {row.canHandoff&&<option value="handoff">Send shift handover</option>}
            {lead&&<><option value="assign">Assign internal follow-up</option>{!row.request&&<option value="request">Share delivery request</option>}
              {!row.carryover&&<option value="carryover">Approve carryover</option>}</>}</select></label>
          {action&&<form onSubmit={e=>{e.preventDefault();save(action);}}>
            <label>Engineer username<select aria-label="Engineer username" required value={owner} disabled={!assigneeReady||busy} onChange={e=>setOwner(e.target.value)}>
              <option value="">{assigneeLoading?'Loading eligible engineers…':'Choose an engineer'}</option>
              {owner&&!assignees.some(user=>user.id===owner)&&<option value={owner} disabled>{owner}</option>}
              {assigneeReady&&assignees.map(user=><option key={user.id} value={user.id} data-no-translate>{user.name} ({user.id})</option>)}
            </select></label>
            {assigneeError&&<div role="alert"><p>{assigneeError}</p><button type="button" className="text-button" onClick={()=>setAssigneeRetry(v=>v+1)}>Retry engineer list</button></div>}
            {assigneeReady&&!assignees.length&&<p role="status">No eligible engineers. Ask the team lead to update project and machine access.</p>}
            <label>Follow-up due date<input type="date" required value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>
            {action==='request'&&<label>Requested quantity<input type="number" min="1" max={row.outstanding} required value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>}
            <label>{['request','carryover'].includes(action)?'Customer-facing instruction':'Internal next action'}<textarea required maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label>
            {action==='carryover'&&<label className="onsite-check"><input type="checkbox" required checked={permitted} onChange={e=>setPermitted(e.target.checked)}/>Project rules permit carryover</label>}
            <button className="button primary small" disabled={busy||!assigneeReady||!assignees.some(user=>user.id===owner)}>{actionLabels[action]}</button>
          </form>}
        </div>}
      </div>}
    </div>}
    <details className="panel onsite-guide">
      <summary>{customer?'How to use project updates':lead?'Team lead work guide':'Engineer work guide'}</summary>
      <div className="onsite-guide-content">
        <ol>
          {customer?<><li>Open the report to see progress through its cutoff date.</li><li>Use My requests to find delivery requests that need a response.</li><li>Record deliveries when requested. The engineer records the installation result.</li></>:
          lead?<><li>Check My actions for blocked work or results that need verification.</li><li>Open Issue approvals to request more information or approve an issue. Publishing a customer summary is a separate choice.</li><li>Check the report before sharing it with the customer.</li></>:
          <><li>Choose My actions and open a part assigned to you or your engineering team.</li><li>Record the installation result. If work is blocked, report an issue for the team lead.</li><li>When you receive a shift handover, open the part and accept it.</li></>}
        </ol>
        <div className="onsite-buttons">
          {customer?<><button type="button" className="button secondary small" onClick={()=>leave(openProgress)}>Open customer overview</button><button type="button" className="button secondary small" onClick={()=>leave(report)}>{handover?'View handover report':'Open daily progress report'}</button></>:
          lead?<><button type="button" className="button secondary small" disabled={busy||navigating} onClick={()=>leave(openApprovals)}>Open issue approvals</button><button type="button" className="button secondary small" disabled={busy||navigating} onClick={()=>leave(report)}>Review project report</button></>:
          <><button type="button" className="button secondary small" disabled={busy||navigating} onClick={()=>leave(openChecklist)}>Open replacement checklist</button><button type="button" className="button secondary small" disabled={busy||navigating} onClick={()=>leave(openIssues)}>Open parts issues</button></>}
        </div>
      </div>
    </details>
    {lead&&data?.enabled&&<div className="panel onsite-closeout"><div><h2>Project closeout</h2><p>{data.numbers.pending} open part records · {data.numbers.externalIssues} open catalogue issues</p></div>
      <div className="onsite-buttons">{data.numbers.externalIssues>0&&<button className="button secondary small" onClick={()=>leave(openIssues)}>Browse open issues</button>}
        {project.status==='Active'&&<button className="button primary small" disabled={busy||queued>0||data.numbers.pending>0||data.numbers.externalIssues>0}
          onClick={()=>leave(()=>{const prompt='Finish this project and make the handover report available?';if(confirm(document.documentElement.lang==='th'?thaiText(prompt):prompt))void runTask(()=>finish(data.revision));})}>Finish project</button>}</div></div>}
    {lead&&data?.enabled&&project.status==='Active'&&<details className="panel closeout-override"><summary>Admin closeout exception</summary><p>Close with outstanding work only when authorized. This does not resolve parts or issues, approve carryover, or certify machine acceptance. The reason and a snapshot will be recorded.</p><form onSubmit={e=>{e.preventDefault();if(queued)return;leave(()=>void runTask(async()=>{try{await finish(data.revision,{password:overridePassword,reason:overrideReason});setOverrideReason('');}finally{setOverridePassword('');}}));}}><label>Reason for closeout exception<textarea required minLength={20} maxLength={2000} value={overrideReason} onChange={e=>setOverrideReason(e.target.value)} placeholder="Explain why the visit must close and how the outstanding work will be followed up."/></label><label>Current admin password<input required type="password" maxLength={128} autoComplete="current-password" value={overridePassword} onChange={e=>setOverridePassword(e.target.value)}/></label><p>{data.numbers.pending} open part records · {data.numbers.externalIssues} open catalogue issues</p><button className="button danger" disabled={busy||queued>0||overrideReason.trim().length<20||!overridePassword}>Confirm closeout exception</button>{queued>0&&<p>Sync or discard pending device saves before closing.</p>}</form></details>}
    {handover&&!customer&&<div className="onsite-buttons"><button className="button secondary small" onClick={()=>leave(report)}>View handover report</button></div>}
  </section>;
}

