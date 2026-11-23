'use client';

import {useEffect,useRef,type ReactNode} from 'react';
import {Menu,PanelLeftClose,PanelLeftOpen,X} from 'lucide-react';

export function Sidebar({brand,children,collapsed,toggleCollapsed,mobileOpen,setMobileOpen}:{
 brand:ReactNode;children:ReactNode;collapsed:boolean;toggleCollapsed:()=>void;
 mobileOpen:boolean;setMobileOpen:(value:boolean)=>void
}){
 const trigger=useRef<HTMLButtonElement>(null);
 const aside=useRef<HTMLElement>(null);
 useEffect(()=>{
  if(!mobileOpen)return;
  const desktop=window.matchMedia('(min-width: 721px)');
  function escape(event:KeyboardEvent){
   if(event.defaultPrevented||document.querySelector('[role=dialog]'))return;
   if(event.key==='Escape'){setMobileOpen(false);trigger.current?.focus();return;}
   if(event.key!=='Tab')return;
   const controls=Array.from(aside.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')||[]).filter(item=>item.getClientRects().length);
   const first=controls[0],last=controls.at(-1);
   if((event.shiftKey&&document.activeElement===first)||(!event.shiftKey&&document.activeElement===last)){
    event.preventDefault();(event.shiftKey?last:first)?.focus();
   }
  }
  const resize=()=>{if(desktop.matches)setMobileOpen(false);};
  window.addEventListener('keydown',escape);
  desktop.addEventListener('change',resize);
  return()=>{window.removeEventListener('keydown',escape);desktop.removeEventListener('change',resize);};
 },[mobileOpen,setMobileOpen]);
 const label=collapsed?'Expand sidebar':'Collapse sidebar';
 return <aside ref={aside} className="sidebar" data-mobile-open={mobileOpen} aria-label="Workspace sidebar">
  <div className="sidebar-brand-row">
   {brand}
   <button ref={trigger} type="button" className="mobile-menu-toggle" aria-expanded={mobileOpen} aria-controls="workspace-navigation"
    onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X size={18}/>:<Menu size={18}/>}Menu</button>
  </div>
  <button type="button" className="sidebar-collapse-toggle" onClick={toggleCollapsed} aria-expanded={!collapsed}
   aria-controls="workspace-navigation" aria-label={label} title={label}>
   {collapsed?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}
  </button>
  <div className="sidebar-drawer">{children}</div>
 </aside>;
}
