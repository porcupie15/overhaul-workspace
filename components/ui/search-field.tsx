'use client';
import {useId} from 'react';
import {Search,X} from 'lucide-react';

export default function SearchField({label,placeholder,value,onValueChange,visibleLabel=false,className=''}:{label:string;placeholder?:string;value:string;onValueChange:(value:string)=>void;visibleLabel?:boolean;className?:string}){
 const id=useId();
 return <div className={'workspace-search '+className}><label htmlFor={id} className={visibleLabel?'workspace-search-label':'sr-only'}>{label}</label><div className="workspace-search-control"><Search size={18} aria-hidden="true"/><input id={id} type="search" aria-label={label} placeholder={placeholder||label} value={value} onChange={e=>onValueChange(e.target.value)}/>{value&&<button type="button" aria-label={'Clear '+label.toLowerCase()} onClick={()=>onValueChange('')}><X size={15}/></button>}</div></div>;
}
