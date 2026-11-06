'use client';
import {useEffect,useState} from 'react';
import {thaiText} from '../lib/thai.mjs';

export default function LanguageControl(){
 const [language,setLanguage]=useState('en');
 useEffect(()=>{try{setLanguage(localStorage.getItem('overhaul-language')==='th'?'th':'en');}catch{}},[]);
 useEffect(()=>{
  document.documentElement.lang=language;
  document.title=language==='th'?'Krones | พื้นที่ทำงานโอเวอร์ฮอล':'Krones | Overhaul Workspace';
  try{localStorage.setItem('overhaul-language',language);}catch{}
  const originals=new Map<Text,{en:string;th:string}>(),attributes=new Map<Element,Map<string,{en:string;th:string}>>();
  const skip='script,style,textarea,[data-no-translate],.mono,.parts-table tbody td:first-child,.issue-card>p,.priority-row p,.offline-comment,.note-card p,.source-preview tbody,.backup-row strong,.sidebar-bottom strong,.role-row strong';
  const text=(node:Text)=>{if(node.parentElement?.closest(skip))return;const current=node.nodeValue||'',old=originals.get(node);const english=old&&(current===old.en||current===old.th)?old.en:current,translated=thaiText(english);originals.set(node,{en:english,th:translated});const target=language==='th'?translated:english;if(current!==target){const option=node.parentElement?.closest('option');if(option&&!option.hasAttribute('value'))option.setAttribute('value',option.textContent||'');node.nodeValue=target;}};
  const element=(el:Element)=>{if(el.closest(skip))return;for(const name of ['placeholder','title','aria-label']){const current=el.getAttribute(name);if(current==null)continue;let map=attributes.get(el);if(!map){map=new Map();attributes.set(el,map);}const old=map.get(name),english=old&&(current===old.en||current===old.th)?old.en:current,translated=thaiText(english);map.set(name,{en:english,th:translated});const target=language==='th'?translated:english;if(current!==target)el.setAttribute(name,target);}};
  const tree=(root:Node)=>{if(root.nodeType===Node.TEXT_NODE){text(root as Text);return;}if(root.nodeType!==Node.ELEMENT_NODE)return;const el=root as Element;element(el);for(const child of Array.from(el.querySelectorAll('*')))element(child);const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode()))text(node as Text);};
  tree(document.body);
  const observer=new MutationObserver(records=>{for(const record of records){if(record.type==='characterData')text(record.target as Text);else if(record.type==='attributes')element(record.target as Element);else for(const n of Array.from(record.addedNodes))tree(n);}});
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']});
  const invalid=(event:Event)=>{const input=event.target as HTMLInputElement;if(language==='th'&&input.setCustomValidity)input.setCustomValidity(input.validity.valueMissing?'กรุณากรอกข้อมูลในช่องนี้':'กรุณาตรวจสอบข้อมูลในช่องนี้ให้ถูกต้อง');};
  const input=(event:Event)=>{const el=event.target as HTMLInputElement;el.setCustomValidity?.('');};
  document.addEventListener('invalid',invalid,true);document.addEventListener('input',input,true);
  return()=>{observer.disconnect();document.removeEventListener('invalid',invalid,true);document.removeEventListener('input',input,true);for(const [node,value] of originals)if(node.isConnected&&node.nodeValue===value.th)node.nodeValue=value.en;for(const [el,map] of attributes)if(el.isConnected)for(const [name,value] of map)if(el.getAttribute(name)===value.th)el.setAttribute(name,value.en);};
 },[language]);
 return <div className="language-switch" data-no-translate><label htmlFor="workspace-language">Language / ภาษา</label><select id="workspace-language" aria-label="Language / ภาษา" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="th">ไทย</option></select></div>;
}
