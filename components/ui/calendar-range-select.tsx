'use client';

import {useId,useRef,useState} from 'react';
import {CalendarDays} from 'lucide-react';
import type {DateRange} from 'react-day-picker';
import {Calendar} from '@/components/ui/calendar';

function calendarDate(value:string){
 const [year,month,day]=value.split('-').map(Number);
 return year&&month&&day?new Date(year,month-1,day):undefined;
}
function dateInput(value:Date){
 return [value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
}

export default function CalendarRangeSelect({start,end,min,max,onApply}:{
 start:string;end:string;min?:string;max?:string;onApply:(start:string,end:string)=>void
}){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState<DateRange>();
 const trigger=useRef<HTMLButtonElement>(null),id=useId();
 const first=min?calendarDate(min):undefined,last=max?calendarDate(max):undefined;
 function close(){setOpen(false);trigger.current?.focus({preventScroll:true});}
 function toggle(){
  if(open){close();return;}
  setDraft(start?{from:calendarDate(start),to:end?calendarDate(end):undefined}:undefined);
  setOpen(true);
 }
 return <div className="calendar-range-select" onKeyDown={e=>{if(open&&e.key==='Escape'){e.stopPropagation();close();}}}>
  <button ref={trigger} type="button" className="button secondary small" aria-expanded={open} aria-controls={id} onClick={toggle}>
   <CalendarDays size={16} aria-hidden="true"/>Choose date range
  </button>
  {open&&<div id={id} className="calendar-range-panel">
   <Calendar mode="range" weekStartsOn={1} selected={draft} onSelect={setDraft}
    defaultMonth={draft?.from||first} startMonth={first} endMonth={last}
    disabled={[...(first?[{before:first}]:[]),...(last?[{after:last}]:[])]} showOutsideDays={false}
    excludeDisabled resetOnSelect
    className="workspace-range-calendar"
    classNames={{range_start:'workspace-range-start',range_end:'workspace-range-end',range_middle:'workspace-range-middle'}}/>
   <div className="calendar-range-footer">
    <button type="button" className="button secondary small" onClick={close}>Cancel dates</button>
    <button type="button" className="button primary small" disabled={!draft?.from} onClick={()=>{
     if(!draft?.from)return;
     onApply(dateInput(draft.from),dateInput(draft.to||draft.from));close();
    }}>Apply dates</button>
   </div>
  </div>}
 </div>;
}
