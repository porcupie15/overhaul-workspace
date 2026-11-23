'use client';

import {useMemo, useState,type ReactNode} from 'react';
import {Download} from 'lucide-react';
import {downloadWorkbook} from '../lib/files.mjs';
import {inspectionWorkbook} from '../lib/inspection-export.mjs';
import {bangkokDate} from '../lib/work-domain.mjs';

type Visit = {id:string; name:string; start_date:string; end_date:string};
type RecordLine = {
 id:string; material:string; category:string; designation:string; quantity:number|null;
 ordered?:number|null; replaced?:number|null; visit:Visit;
};
type Selection = {part:RecordLine; quantity:string};

export default function MachineHistoryTable({machine, years, records, canInspect,yearFilter}:{
 machine:string; years:string[]; records:RecordLine[]; canInspect:boolean; yearFilter?:ReactNode;
}) {
 const [selected,setSelected] = useState<Record<string,Selection>>({});
 const [inspectionYear,setInspectionYear] = useState(String(Number(bangkokDate().slice(0,4))+1));
 const groups = useMemo(() => {
  const parts = new Map<string,{part:RecordLine; byYear:Map<string,RecordLine[]>}>();
  for (const line of records) {
   const key = JSON.stringify([line.material,line.category || '']);
   let group = parts.get(key);
   if (!group) {
    group = {part:line,byYear:new Map()};
    parts.set(key,group);
   }
   const year = line.visit.start_date.slice(0,4);
   const list = group.byYear.get(year) || [];
   list.push(line);
   group.byYear.set(year,list);
  }
  return [...parts];
 }, [records]);
 const selections = Object.values(selected);
 const valid = /^\d{4}$/.test(inspectionYear) && Number(inspectionYear)>=1900 && selections.length>0 && selections.every(({quantity})=>Number(quantity)>=0.001&&Number(quantity)<=1e9);

 function toggle(key:string,part:RecordLine,checked:boolean) {
  setSelected(previous => {
   const next = {...previous};
   if (checked) next[key] = {part,quantity:'1'};
   else delete next[key];
   return next;
  });
 }

 function exportInspection() {
  if (!valid) return;
  const workbook = inspectionWorkbook(machine,inspectionYear,selections);
  downloadWorkbook(workbook.sheets,workbook.filename);
 }

 return <>
  <div className="inspection-toolbar">
   {yearFilter}
   {canInspect&&<>
   <label>Inspection year<input type="number" min="1900" max="9999" value={inspectionYear} onChange={e=>setInspectionYear(e.target.value)}/></label>
   <button type="button" className="button secondary" disabled={!valid} onClick={exportInspection}><Download size={16}/>Export inspection Excel</button>
   <span role="status">{selections.length} selected</span>
   {selections.length>0 && <button type="button" className="text-button" onClick={()=>setSelected({})}>Clear selection</button>}
   </>}
  </div>
  <div className="history-table-wrap">
   <table className="history-matrix">
    <thead><tr><th scope="col">Part / category</th>{years.map(year=><th scope="col" key={year}>{year}</th>)}{canInspect&&<th scope="col">Inspection</th>}</tr></thead>
    <tbody>{groups.map(([key,{part,byYear}])=><tr key={key}>
     <th scope="row"><strong className="mono">{part.material}</strong><span data-no-translate>{part.designation}</span><small data-no-translate>{part.category}</small></th>
     {years.map(year=><td key={year}>{byYear.get(year)?.map(line=><dl className="history-visit-record history-quantities" key={line.id}>
       <dt>Ordered</dt><dd>{line.ordered==null?'—':<>{line.ordered} <span>pcs.</span></>}</dd>
       <dt>Replaced</dt><dd>{line.replaced==null?'—':<>{line.replaced} <span>pcs.</span></>}</dd>
      </dl>)||<small>No visit record</small>}</td>)}
     {canInspect&&<td>
      <label className="check"><input type="checkbox" checked={!!selected[key]} onChange={e=>toggle(key,part,e.target.checked)} aria-label={`Select ${part.material} ${part.category} for inspection`}/>Select</label>
      {selected[key]&&<label className="inspection-qty">Qty to order<input type="number" min="0.001" max="1000000000" step="any" aria-label={`Qty to order for ${part.material} ${part.category}`} value={selected[key].quantity} onChange={e=>{
       const quantity=e.target.value;
       setSelected(previous=>({...previous,[key]:{part,quantity}}));
      }}/></label>}
     </td>}
    </tr>)}</tbody>
   </table>
  </div>
 </>;
}
