'use client';
import {useEffect,useRef} from 'react';
import {REPLACEMENT_REASONS,hasReplacementExplanation} from '../lib/replacement.mjs';
export default function ReplacementReason({value,onChange,close,cancel}:any){
 const first=useRef<HTMLSelectElement>(null),dialog=useRef<HTMLElement>(null);
 useEffect(()=>{first.current?.focus();},[]);
 return <div className="replacement-reason-backdrop"><section ref={dialog} className="replacement-reason-dialog" role="dialog" aria-modal="true" aria-label="Required replacement explanation" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();cancel();}if(e.key==='Tab'){const elements=dialog.current?.querySelectorAll<HTMLElement>('select,textarea,button:not(:disabled)');if(!elements?.length)return;const start=elements[0],end=elements[elements.length-1];if(e.shiftKey&&document.activeElement===start){e.preventDefault();end.focus();}else if(!e.shiftKey&&document.activeElement===end){e.preventDefault();start.focus();}}}}>
 <span className="eyebrow">REPLACEMENT DIFFERENCE</span><h3>{Number(value.replaced)>Number(value.ordered)?'More parts replaced than ordered':'Fewer parts replaced than ordered'}</h3><p>Ordered: <strong>{value.ordered}</strong> · Replaced: <strong>{value.replaced}</strong></p><p>A reason is required when replaced and ordered quantities differ. Choose Other to enter your own explanation.</p>
 <label>Reason *<select required ref={first} value={value.replacement_reason||''} onChange={e=>onChange({...value,replacement_reason:e.target.value})}><option value="">Choose a reason…</option>{REPLACEMENT_REASONS.map((r:string)=><option value={r} key={r}>{r}</option>)}</select></label>
 <label>Additional explanation<textarea required={value.replacement_reason==='Other'} value={value.replacement_comment||''} maxLength={2000} rows={3} placeholder="Add context for the next service visit" onChange={e=>onChange({...value,replacement_comment:e.target.value})}/></label>
 <div className="form-footer"><button type="button" className="text-button" onClick={cancel}>Back to part</button><button type="button" className="button primary" disabled={!hasReplacementExplanation(value)} onClick={close}>Continue</button></div>
 </section></div>;
}
