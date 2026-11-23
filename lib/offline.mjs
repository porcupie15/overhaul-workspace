import {replacementVariance,hasReplacementExplanation} from './replacement.mjs';
import {receipt} from './domain.mjs';
const DB='overhaul-offline-v1',TABLE='changes';
export const accountKey=s=>s?.account_id||`${s?.role}:${String(s?.name||'').normalize('NFKC').toLowerCase()}`;
const fields=['machine','category','material','designation','quantity','recommended','ordered','replaced','order_no','order_pos','status','note','note_customer_visible','replacement_reason','replacement_comment','version'];
const bodyOf=value=>Object.fromEntries(fields.filter(k=>k in value).map(k=>[k,['quantity','recommended','ordered','replaced'].includes(k)?value[k]==null||value[k]===''?null:Number(value[k]):value[k]]));
let database;
function openDB(){if(!database)database=new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore(TABLE,{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>{database=null;reject(Error('Device storage is unavailable. Your changes have not been saved.'));};});return database;}
export function deviceStore(){
 async function transaction(mode,fn){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(TABLE,mode),table=tx.objectStore(TABLE);let result;try{fn(table,value=>{result=value;});}catch(e){tx.abort();reject(e);}tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(Error('Could not save changes on this device. Keep the form open and try again.'));tx.onabort=()=>reject(Error('Could not save changes on this device. Keep the form open and try again.'));});}
 return {
  list:account=>transaction('readonly',(t,done)=>{const r=t.getAll();r.onsuccess=()=>done(r.result.filter(j=>j.account===account).sort((a,b)=>a.created.localeCompare(b.created)));}),
  save:job=>transaction('readwrite',(t,done)=>{t.put(job);done(job);}),
  patch:(id,values)=>transaction('readwrite',(t,done)=>{const r=t.get(id);r.onsuccess=()=>{if(r.result){t.put({...r.result,...values});done({...r.result,...values});}};}),
  remove:id=>transaction('readwrite',t=>t.delete(id)),
 };
}
export async function enqueuePart(store,{session,project,part,value,reviewId}){
 if(!session||session.role==='customer')throw Error('Sign in as an engineer or Team Lead to save part changes.');
 if(replacementVariance({...part,...value})&&!hasReplacementExplanation({...part,...value}))throw Error('Choose a replacement reason before saving. Add an explanation when choosing Other.');
 const account=accountKey(session),jobs=await store.list(account),existing=jobs.find(j=>j.project===project.id&&j.part===part.id);
 if(existing&&existing.state!=='pending'&&reviewId!==existing.id)throw Error('This part has a queued save needing sync or review. Open Offline saves before editing it again.');
 if(!existing&&jobs.length>=2000)throw Error('The device queue is full. Connect and sync before saving more changes.');
 const id=existing?.id||crypto.randomUUID(),body=bodyOf(value);
 if(existing&&reviewId!==existing.id)body.version=existing.body.version;
 const job={id,account,project:project.id,projectName:project.name,part:part.id,label:`${part.machine} / ${part.material} / Pos. ${part.order_pos||'—'}`,body,state:'pending',message:'Waiting to sync',created:existing?.created||new Date().toISOString(),saved:new Date().toISOString(),token:crypto.randomUUID()};
 await store.save(job);return job;
}
export function overlayParts(data,jobs){if(!data)return data;const queue=jobs.filter(j=>j.project===data.project.id);return {...data,...(queue.length?{dashboard:data.mode&&data.mode!=='full'?data.dashboard:undefined}:{}),parts:data.parts.map(p=>{const j=queue.find(j=>j.part===p.id);if(!j)return p;const preview={...p,...j.body,version:p.version,offline_state:j.state,offline_saved:j.saved};preview.receipt=receipt(preview);return preview;})};}
export async function flushParts({store,account,send,changed=()=>{}}){
 const jobs=await store.list(account);let sent=0;
 for(const job of jobs){
  if(['conflict','blocked','invalid'].includes(job.state))continue;
  await store.patch(job.id,{state:'sending',message:'Syncing…'});await changed();
  try{await send(job);await store.remove(job.id);sent++;}
  catch(e){const code=Number(e.status||0);let state='retry',message='Connection interrupted. Saved changes remain on this device.';
   if(code===401){message='Sign in again with the same account to sync.';}
   else if(code===409){state='conflict';message='The record changed or the project finished. Review the latest project before applying this save.';}
   else if(code===403||code===404){state='blocked';message='Access or project availability changed. Contact the Team Lead. This save has not been applied.';}
   else if(code>=400&&code<500&&code!==429){state='invalid';message=e.message||'The server could not accept this save. Review it before retrying.';}
   await store.patch(job.id,{state,message});await changed();
   if(!code||code===401||code>=500||code===429)break;
  }
 }
 await changed();return sent;
}
