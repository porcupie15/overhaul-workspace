'use client';
import {useEffect,useMemo,useState} from 'react';
import {ArrowRight,Plus,Eye,Lock,LayoutGrid,List,Settings2,ChevronLeft,ChevronRight} from 'lucide-react';
import SearchField from './ui/search-field';
import {machineLabel} from '../lib/machine-label.mjs';
type Project={id:string;name:string;start_date:string;end_date:string;status:string;customer_visible:boolean;machines:string[];machineTypes?:any[]};
const formatDate=(v:string)=>new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
export default function ProjectBrowser({projects,lead,canInspect,years,year,setYear,onOpen,onNew,onHistory}:{projects:Project[];lead:boolean;canInspect:boolean;years:string[];year:string;setYear:(s:string)=>void;onOpen:(s:string)=>void;onNew:()=>void;onHistory:(s:string)=>void}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState(''),[page,setPage]=useState(0),[selected,setSelected]=useState(''),[layout,setLayout]=useState('list');
 const size=4;
 const rows=useMemo(()=>projects.filter(p=>{
   const term=query.trim().toLocaleLowerCase();
   return (!year||(p.start_date<=year+'-12-31'&&p.end_date>=year+'-01-01'))&&(!status||p.status===status)&&(!term||[p.name,...p.machines.map(m=>machineLabel(m,p.machineTypes||[]))].join(' ').toLocaleLowerCase().includes(term));
 }),[projects,year,status,query]);
 const pages=Math.max(1,Math.ceil(rows.length/size)),current=Math.min(page,pages-1),shown=rows.slice(current*size,(current+1)*size);
 const choice=shown.find(p=>p.id===selected)||shown[0];
 useEffect(()=>{setPage(0);setSelected('');},[year,status,query]);
 function machineLink(p:Project){return <><Settings2 size={16} aria-hidden="true"/>{p.machines.length} <span>{p.machines.length===1?'machine':'machines'}</span></>;}
 function access(p:Project){return <span className="preview-access">{p.customer_visible?<Eye size={17}/>:<Lock size={17}/>}<span>{p.customer_visible?'Shared':'Internal'}</span></span>;}
 return <div className="project-browser">
  <div className="preview-project-heading"><p className="preview-summary"><strong>{projects.length} <span>projects</span></strong><span>{projects.filter(p=>p.status==='Active').length} <span>active</span></span><span>{projects.filter(p=>p.status==='Finished').length} <span>finished</span></span></p>{lead&&<button className="button primary" onClick={onNew}><Plus size={18}/>New project</button>}</div>
  <div className="preview-toolbar">
   <SearchField className="project-search" label="Search project or machine" placeholder="Search project or machine…" value={query} onValueChange={setQuery}/>
   <label><span className="sr-only">Year</span><select aria-label="Year" value={year} onChange={e=>setYear(e.target.value)}><option value="">All years</option>{years.map(y=><option value={y} key={y}>{y}</option>)}</select></label>
   <label><span className="sr-only">Project status</span><select aria-label="Project status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option value="Active">Active</option><option value="Finished">Finished</option></select></label>
   <div className="preview-layout" role="group" aria-label="Project layout"><button aria-label="List view" aria-pressed={layout==='list'} onClick={()=>setLayout('list')}><List size={20}/></button><button aria-label="Grid view" aria-pressed={layout==='grid'} onClick={()=>setLayout('grid')}><LayoutGrid size={18}/></button></div>
  </div>
  <div className="preview-project-surface">
   {layout==='list'?<div className="preview-table-scroll"><table className="preview-project-table"><thead><tr><th>Project</th><th>Service dates</th><th>Machines</th><th>Status</th>{canInspect&&<th>Customer access</th>}<th>Action</th></tr></thead><tbody>{shown.map(p=><tr key={p.id} data-selected={choice?.id===p.id}>
    <td><button className="preview-project-name" data-no-translate aria-label={'Select '+p.name} aria-pressed={choice?.id===p.id} onClick={()=>setSelected(p.id)}>{p.name}</button><small>{p.start_date.slice(0,4)} · <span>Service visit</span></small></td>
    <td><time dateTime={p.start_date}>{formatDate(p.start_date)}</time><span className="preview-date-to">—</span><time dateTime={p.end_date}>{formatDate(p.end_date)}</time></td>
    <td><span className="preview-machine-count">{machineLink(p)}</span></td>
    <td><span className={'preview-status '+p.status.toLowerCase()}><i aria-hidden="true"/><span>{p.status}</span></span></td>
    {canInspect&&<td>{access(p)}</td>}<td><button className="preview-open" aria-label={'Open project '+p.name} onClick={()=>onOpen(p.id)}>Open project<ArrowRight size={17}/></button></td>
   </tr>)}</tbody></table></div>:<div className="preview-grid">{shown.map(p=><article key={p.id} data-selected={choice?.id===p.id}><div className="preview-grid-meta"><span className={'preview-status '+p.status.toLowerCase()}><i/><span>{p.status}</span></span>{canInspect&&access(p)}</div><button className="preview-project-name" data-no-translate onClick={()=>setSelected(p.id)} aria-pressed={choice?.id===p.id}>{p.name}</button><p>{formatDate(p.start_date)} — {formatDate(p.end_date)}</p><span className="preview-machine-count">{machineLink(p)}</span><button className="preview-open" aria-label={'Open project '+p.name} onClick={()=>onOpen(p.id)}>Open project<ArrowRight size={17}/></button></article>)}</div>}
   {!rows.length&&<div className="preview-empty" role="status"><strong>No matching projects</strong><p>Try another search, year or status.</p><button className="button secondary" onClick={()=>{setQuery('');setStatus('');setYear('');}}>Clear filters</button></div>}
   <footer className="preview-pagination"><span aria-live="polite">{rows.length?current*size+1:0}–{Math.min((current+1)*size,rows.length)} / {rows.length} <span>projects</span></span><div><button aria-label="Previous project page" disabled={current===0} onClick={()=>{setPage(current-1);setSelected('');}}><ChevronLeft size={18}/></button><span>{current+1} / {pages}</span><button aria-label="Next project page" disabled={current===pages-1} onClick={()=>{setPage(current+1);setSelected('');}}><ChevronRight size={18}/></button></div></footer>
  </div>
  {choice&&<section className="preview-selection" aria-label="Selected project"><div><h2><span>Selected project</span> · <span data-no-translate>{choice.name}</span></h2><div className="preview-machine-tags">{choice.machines.map(m=><button key={m} data-no-translate onClick={()=>onHistory(m)} aria-label={'History '+m}>{machineLabel(m,choice.machineTypes||[])}</button>)}</div></div>{choice.machines.length>0&&<button className="preview-open" onClick={()=>onHistory(choice.machines[0])}>View machine history<ArrowRight size={17}/></button>}</section>}
  <p className="preview-help">Open a project to access its work tools, checklist and issues.</p>
 </div>;
}
