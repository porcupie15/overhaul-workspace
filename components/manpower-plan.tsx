'use client';

import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import CalendarRangeSelect from '@/components/ui/calendar-range-select';

const day=(date:string)=>Date.parse(date)/86_400_000;
const date=(value:number)=>new Date(value*86_400_000).toISOString().slice(0,10);
const short=(value:number)=>new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',timeZone:'UTC'}).format(new Date(value*86_400_000));
const period=(start:number,end:number)=>start===end?short(start):short(start)+' – '+short(end);
const days=(start:number,end:number)=>end-start+1;
type Range={start:number;end:number};
type Entry=Range&{id:string;machine:string;position:string;account:string;name:string;note:string;actual?:Range|null;actualNote?:string;actualBy?:string};
type Target=Range&{id:string;machine:string;required:number};
type Data={revision:number;machines:string[];types:Record<string,string>;prefixes:Record<string,string>;positions:{machine:string;code:string}[];
  roster:{id:string;name:string;machines:string[]}[];assignments:Entry[];requirements:Target[];start:string;end:string};
type Editor={kind:'assign'|'actual'|'position'|'require';id?:string;position:string;account:string;prefix:string;note:string;required:string;startDate:string;endDate:string};

const csvCell=(value:unknown)=>{
  let text=String(value??'');
  if(/^[\s]*[=+\-@]/.test(text)&&typeof value!=='number')text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
};
const ordered=(a:Entry,b:Entry)=>a.start-b.start||a.name.localeCompare(b.name);
const covers=(item:Range,when:number)=>item.start<=when&&item.end>=when;
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const monday=(value:number)=>value-((value+3)%7+7)%7;
const machineColors=['#cedff7','#cde8dc','#f4dec2','#e4daf3','#f4d9df','#cde9ef','#efeac6','#d9e0ed'];
const engineerName=(name:string)=>'K. '+name.replace(/^K\.\s*/i,'');

export default function ManpowerPlan({project,role,api,write,onWork,onSettings}:{
  project:{id:string;name:string;status:string};role:string;account?:string;
  api:(url:string)=>Promise<any>;write:(url:string,method:string,value:any)=>Promise<any>;onWork:(machine:string)=>void;onSettings:()=>void
}){
  const lead=role==='team_lead',canEdit=project.status==='Active';
  const url='projects/'+project.id+'/manpower';
  const [data,setData]=useState<Data|null>(null),[selection,setSelection]=useState(''),[editor,setEditor]=useState<Editor|null>(null);
  const [selectedPosition,setSelectedPosition]=useState(''),[page,setPage]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const formRef=useRef<HTMLElement>(null),periodRef=useRef<HTMLElement>(null);
  const machine=data?.machines.includes(selection)?selection:(data?.machines.find(m=>data.types[m]==='FU')||data?.machines[0]||'');
  const changeMachine=(value:string)=>{setSelection(value);setSelectedPosition('');setEditor(null);setError('');};
  async function refresh(){
    const result:Data=await api(url);setData(result);return result;
  }
  useEffect(()=>{
    let live=true;
    api(url).then(result=>{if(live)setData(result);}).catch(e=>{if(live)setError(e.message);});
    return()=>{live=false;};
  },[url]);
  useEffect(()=>{if(editor)formRef.current?.scrollIntoView({block:'nearest'});},[editor?.kind,editor?.id]);

  const plan=useMemo(()=>{
    if(!data||!machine)return null;
    const first=day(data.start),last=day(data.end);
    const positions=data.positions.filter(pos=>pos.machine===machine);
    const entries=data.assignments.filter(entry=>entry.machine===machine).sort(ordered);
    const targets=data.requirements.filter(entry=>entry.machine===machine);
    const calendar=Array.from({length:last-first+1},(_,i)=>{
      const when=first+i;
      const planned=entries.filter(item=>covers(item,when)).length;
      const required=targets.find(item=>covers(item,when))?.required;
      return {when,planned,required,gap:required==null?0:Math.max(0,required-planned)};
    });
    const handovers=entries.flatMap(out=>entries.filter(incoming=>incoming.position===out.position&&incoming.start===out.end+1&&incoming.name!==out.name)
      .map(incoming=>({out,incoming}))).sort((a,b)=>a.incoming.start-b.incoming.start);
    return {first,last,positions,entries,targets,calendar,handovers,
      planned:entries.reduce((total,item)=>total+days(item.start,item.end),0),
      actual:entries.reduce((total,item)=>total+(item.actual?days(item.actual.start,item.actual.end):0),0),
      actualCount:entries.filter(item=>item.actual).length,
      gaps:calendar.filter(item=>item.gap).length};
  },[data,machine]);

  function open(kind:Editor['kind'],entry?:Entry|Target,position?:string,when?:number,forMachine=machine){
    if(!data||!plan)return;
    if(forMachine!==machine){setSelection(forMachine);setSelectedPosition('');}
    setError('');setNotice('');
    const assignee=entry&&'account'in entry?entry:undefined;
    const range=kind==='actual'&&assignee?.actual?assignee.actual:entry;
    const start=when??range?.start??plan.first;
    const end=when??range?.end??(kind==='require'?plan.last:start);
    setEditor({kind,id:entry?.id,position:position||assignee?.position||(forMachine===machine?selectedPosition:'')||data.positions.find(pos=>pos.machine===forMachine)?.code||'',
      account:assignee?.account||'',prefix:data.prefixes[forMachine]||'POS',note:(kind==='actual'?assignee?.actualNote:assignee?.note)||'',
      required:entry&&'required'in entry?String(entry.required):'1',startDate:date(start),endDate:date(end)});
  }
  async function save(action:string,fields:Record<string,unknown>){
    if(!data)return;
    setBusy(true);setError('');setNotice('');
    try{
      const result=await write(url,'POST',{action,revision:data.revision,machine,...fields});
      if(action==='position')setSelectedPosition(result.position);
      if(action==='removePosition')setSelectedPosition('');
      setEditor(null);await refresh();setNotice(action==='position'?result.position+' added. Select Assign engineer to fill it.':'Manpower plan saved.');
    }catch(e:any){setError(e.message);try{await refresh();}catch{}}
    finally{setBusy(false);}
  }
  function submit(){
    if(!editor)return;
    const {kind,startDate,endDate,required,...fields}=editor;
    void save(kind,{...fields,required:Number(required),plan:{startDate,endDate},actual:{startDate,endDate}});
  }
  function download(){
    if(!data)return;
    const headers=['Project ID','Project','Record type','Machine','Position','Engineer','Username','Planned start date','Planned end date','Planned person-days','Actual start date','Actual end date','Actual person-days','Technicians required per day','Plan note','Actual note','Actual recorded by'];
    const rows=[
      ...data.assignments.map(row=>[project.id,project.name,'Assignment',row.machine,row.position,row.name,row.account,date(row.start),date(row.end),days(row.start,row.end),
        ...(row.actual?[date(row.actual.start),date(row.actual.end),days(row.actual.start,row.actual.end)]:['','','']),'',row.note,row.actualNote,row.actualBy]),
      ...data.requirements.map(row=>[project.id,project.name,'Requirement',row.machine,'','','',date(row.start),date(row.end),'','','','',row.required,'','',''])
    ];
    const file=new Blob(['\ufeff'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const ref=URL.createObjectURL(file),link=document.createElement('a');
    link.href=ref;link.download='manpower-'+project.id.slice(0,8)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(ref),1000);
  }

  const weekStart=plan?monday(plan.first)+page*7:0,weekEnd=weekStart+6;
  const shown=plan?Array.from({length:7},(_,i)=>weekStart+i):[];
  const machinePlans=data?data.machines.map((id,index)=>{
    const entries=data.assignments.filter(row=>row.machine===id).sort(ordered);
    const weekly=entries.filter(row=>row.start<=weekEnd&&row.end>=weekStart);
    return {id,label:'MC'+(index+1),heading:[data.types[id],id].filter(Boolean).join(' · '),
      color:machineColors[index%machineColors.length],positions:data.positions.filter(pos=>pos.machine===id),entries,weekly,
      headcount:new Set(weekly.map(row=>row.account||row.name)).size};
  }):[];
  const editorEntry=editor?.id?data?.assignments.find(row=>row.id===editor.id):undefined;
  const accounts=data?.roster.filter(person=>person.machines.includes(machine))||[];
  return <section className="manpower-workspace">
    <header className="onsite-heading"><div><h1>{lead?'Manpower Plan':'My Shift Schedule'}</h1>
      <p>{lead?'Assign engineers to machine positions and plan their dates.':'See your positions and record the dates you worked.'}</p></div>
      {lead&&data&&<button className="button secondary" onClick={download}>Export project CSV</button>}</header>
    {!editor&&error&&<p className="alert error" role="alert">{error}</p>}
    {notice&&<p className="alert success" role="status">{notice}</p>}
    {!data?(error?<button className="button secondary" onClick={()=>{setError('');void refresh().catch(e=>setError(e.message));}}>Try again</button>:<p>Loading manpower plan…</p>):!plan?<p>Add a machine to plan staffing.</p>:<>
      <div className="panel manpower-machine">
        <label>Machine<select aria-label="Machine" value={machine} disabled={busy} onChange={e=>changeMachine(e.target.value)}>
          {data.machines.map(m=><option key={m} value={m}>{data.types[m]?data.types[m]+' · ':''}{m}</option>)}</select></label>
        <div className="onsite-buttons">
          {lead&&canEdit&&<><button className="button primary small" onClick={()=>open('position')}>Add position</button>
            <button className="button secondary small" disabled={!plan.positions.length} onClick={()=>open('assign')}>Assign engineer</button>
            <button className="text-button" onClick={()=>open('require')}>Set staffing target</button></>}
          <button className="text-button" onClick={()=>void refresh().catch(e=>setError(e.message))}>Refresh</button>
        </div>
      </div>
      {editor&&<section className="panel manpower-editor" aria-label="Staffing editor" ref={formRef}>
        <h2>{editor.kind==='position'?'Add position':editor.kind==='require'?'Staffing target':editor.kind==='actual'?'Record actual dates':editor.id?'Edit engineer assignment':'Assign engineer'}</h2>
        {error&&<p className="alert error" role="alert">{error}</p>}
        <form onSubmit={e=>{e.preventDefault();submit();}}>
          {editor.kind==='position'?<label>Position prefix<input required pattern="[A-Za-z]{1,4}" maxLength={4} value={editor.prefix} onChange={e=>setEditor({...editor,prefix:e.target.value.toUpperCase()})}/></label>:<>
            {editor.kind==='assign'&&<><div className="manpower-period">
              <label>Position<select aria-label="Position" required value={editor.position} onChange={e=>setEditor({...editor,position:e.target.value})}>
                {plan.positions.map(pos=><option key={pos.code}>{pos.code}</option>)}</select></label>
              <label>Engineer username<select aria-label="Engineer username" required value={editor.account} onChange={e=>setEditor({...editor,account:e.target.value})}>
                <option value="">Select engineer from Settings</option>{accounts.map(person=><option data-no-translate value={person.id} key={person.id}>{person.name} · {person.id}</option>)}</select></label></div>
              {!accounts.length&&<div className="onsite-buttons"><p>No engineer accounts have access to this machine.</p><button type="button" className="text-button" onClick={onSettings}>Open engineer settings</button></div>}</>}
            <div className="manpower-period">
              <label>Start date<input type="date" required min={data.start} max={data.end} value={editor.startDate} onChange={e=>setEditor({...editor,startDate:e.target.value})}/></label>
              <label>End date<input type="date" required min={editor.startDate||data.start} max={data.end} value={editor.endDate} onChange={e=>setEditor({...editor,endDate:e.target.value})}/></label>
            </div>
            <CalendarRangeSelect start={editor.startDate} end={editor.endDate} min={data.start} max={data.end}
             onApply={(startDate,endDate)=>setEditor({...editor,startDate,endDate})}/>
            {editor.kind==='require'?<label>Technicians required per day<input type="number" min="1" max="50" required value={editor.required} onChange={e=>setEditor({...editor,required:e.target.value})}/></label>:
              <label>{editor.kind==='actual'?'Actual work note':'Handover note'}<textarea maxLength={1000} value={editor.note} onChange={e=>setEditor({...editor,note:e.target.value})}/></label>}
          </>}
          <div className="onsite-buttons"><button className="button primary" disabled={busy}>{busy?'Saving…':'Save'}</button>
            <button type="button" className="button secondary" disabled={busy} onClick={()=>{setEditor(null);setError('');}}>Cancel</button>
            {editor.kind==='assign'&&editorEntry&&<><button type="button" className="button secondary" disabled={busy} onClick={()=>open('actual',editorEntry)}>{editorEntry.actual?'Edit actual':'Record actual'}</button>
              {!editorEntry.actual&&<button type="button" className="text-button" disabled={busy} onClick={()=>{if(confirm('Remove this assignment?'))void save('remove',{id:editorEntry.id});}}>Remove assignment</button>}</>}
            {editor.kind==='assign'&&editor.position&&!plan.entries.some(row=>row.position===editor.position)&&<button type="button" className="text-button" disabled={busy}
              onClick={()=>{if(confirm('Remove '+editor.position+'?'))void save('removePosition',{position:editor.position});}}>Remove empty position</button>}
            {editor.kind==='actual'&&data.assignments.some(row=>row.id===editor.id&&row.actual)&&<button type="button" className="text-button" disabled={busy}
              onClick={()=>{if(confirm('Clear these actual dates?'))void save('actual',{id:editor.id,actual:null});}}>Clear actual dates</button>}</div>
        </form>
      </section>}
      <section className="panel manpower-coverage" ref={periodRef}>
        <header><div><h2>Weekly manpower plan</h2><p>{period(weekStart,weekEnd)}</p></div>
          <div className="onsite-buttons"><button className="button secondary small" disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous week</button>
            <button className="button secondary small" disabled={weekEnd>=plan.last} onClick={()=>setPage(p=>p+1)}>Next week</button></div></header>
        <div className="manpower-scroll"><table aria-label="Weekly staffing for all machines">
          <thead><tr><th>Machine</th><th>Position</th>{shown.map((when,i)=><th key={when} scope="col"><strong>{weekdays[i]}</strong><small>{short(when)}</small></th>)}</tr></thead>
          {machinePlans.map(group=>{
            const positions=group.positions.length?group.positions:[{code:''}];
            return <tbody key={group.id} style={{'--machine-color':group.color} as CSSProperties}>{positions.map(({code},index)=><tr key={code}>
              {index===0&&<th className="manpower-machine-name" scope="rowgroup" rowSpan={positions.length}>{group.label}<small>{group.id}</small></th>}
              <th scope="row">{code||'—'}</th>
              {shown.map(when=>{
                const inProject=when>=plan.first&&when<=plan.last;
                const entry=group.weekly.find(item=>item.position===code&&covers(item,when));
                const label=group.label+' '+(code||'no position')+' · '+short(when)+' · '+(entry?engineerName(entry.name):inProject?'Unassigned':'Outside project');
                const actionable=inProject&&!!code&&canEdit&&(lead||!!entry);
                return <td key={when} className={entry?'manpower-covered':inProject?'manpower-unassigned':'manpower-outside'}
                  title={!actionable?label:undefined}>
                  {actionable?<button type="button" className="manpower-day" aria-label={label} title={label}
                    onClick={()=>open(lead?'assign':'actual',entry,code,entry?undefined:when,group.id)}>
                    {!entry&&<span className="manpower-dot" aria-hidden="true"/>}
                  </button>:!entry&&inProject?<span className="manpower-dot" aria-hidden="true"/>:null}
                </td>;
              })}
            </tr>)}</tbody>;
          })}
        </table></div>
        <dl className="manpower-key" aria-label="Machine and engineer key">{machinePlans.map(group=><div className="manpower-key-row" key={group.id}
          style={{'--machine-color':group.color} as CSSProperties}>
          <dt><span className="manpower-swatch" aria-hidden="true"/><strong>{group.label} = {group.heading}</strong></dt>
          <dd>{group.headcount} {group.headcount===1?'engineer':'engineers'}</dd>
          <dd className="manpower-key-positions">{group.positions.length?group.positions.map(({code})=>{
            const engineers=group.weekly.filter(entry=>entry.position===code);
            return <span key={code}><strong>{code}:</strong> {engineers.length?engineers.map(entry=>engineerName(entry.name)+(engineers.length>1?
              ' ('+period(Math.max(entry.start,weekStart),Math.min(entry.end,weekEnd))+')':'')).join(' → '):'—'}</span>;
          }):'—'}</dd>
        </div>)}</dl>
      </section>
      {!!plan.handovers.length&&<section className="panel manpower-list"><h2>Handovers</h2>
        {plan.handovers.map(({out,incoming})=><div className="manpower-record" key={out.id+incoming.id}>
          <div><strong>{incoming.position} · Day {incoming.start-plan.first+1} · {short(incoming.start)}</strong><span data-no-translate>{out.name} → {incoming.name}</span></div>
          <div className="onsite-buttons"><button className="button secondary small" onClick={()=>{setPage(Math.floor((incoming.start-monday(plan.first))/7));periodRef.current?.scrollIntoView({block:'start'});}}>Go to handover date</button>
            <button className="button secondary small" onClick={()=>onWork(machine)}>Review machine work</button></div></div>)}</section>}
      <section className="panel manpower-summary"><h2>{lead?'Staffing summary':'Work summary'}</h2>
        <p>{plan.planned} planned person-days · {plan.actual} recorded actual person-days · {plan.actualCount}/{plan.entries.length} actual records{lead?' · '+plan.gaps+' understaffed days':''}</p>
        {lead&&plan.targets.map(row=><div className="manpower-target" key={row.id}><span>Target: {row.required} per day · {period(row.start,row.end)}</span>
          {canEdit&&<div className="onsite-buttons"><button className="text-button" onClick={()=>open('require',row)}>Edit target</button>
            <button className="text-button" onClick={()=>{if(confirm('Remove this staffing target?'))void save('removeRequirement',{id:row.id});}}>Remove target</button></div>}</div>)}</section>
    </>}
  </section>;
}


