'use client';
import {confirmDelete} from '../lib/confirm-delete.mjs';
import {useState} from 'react';
export function ArchiveIssue({issue,api,changed}:any){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <div>{error&&<small role="alert">{error}</small>}<button className="button danger small" disabled={busy} onClick={async()=>{if(!await confirmDelete('Delete this issue? Administration can restore it from Deleted issues.'))return;setBusy(true);setError('');try{await api(`projects/${issue.project_id}/issues/${issue.id}`,{method:'DELETE',body:JSON.stringify({version:issue.version})});await changed();}catch(e:any){setError(e.message);}finally{setBusy(false);}}}>Delete issue</button></div>;
}
export function DeletedIssues({projectId,api,changed}:any){
 const [rows,setRows]=useState<any[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=async()=>setRows((await api(`projects/${projectId}/issues?deleted=1`)).issues);
 return <div className="deleted-issues"><button className="button secondary small" onClick={async()=>{if(rows){setRows(null);return;}setError('');try{await load();}catch(e:any){setError(e.message);}}}>{rows?'Close deleted issues':'Deleted issues'}</button>{error&&<div className="alert error" role="alert">{error}</div>}{rows&&<div className="panel"><h3>Deleted issues</h3><p>Deleted issues are excluded from active counts and reports. Restoring returns their saved details and photos.</p>{!rows.length&&<p>No deleted issues.</p>}{rows.map(i=><div className="deleted-issue-row" key={i.id}><div><strong>{i.part?.machine} · {i.part?.material} · {i.type}</strong><small>Deleted {i.deleted_at} · {i.deleted_by}</small></div><button className="button secondary small" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await api(`projects/${projectId}/issues/${i.id}/restore`,{method:'PUT',body:JSON.stringify({version:i.version})});await load();await changed();}catch(e:any){setError(e.message);}finally{setBusy(false);}}}>Restore issue</button></div>)}</div>}</div>;
}
