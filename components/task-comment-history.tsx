'use client';

import {useEffect,useState} from 'react';

type Comment = {id:string;report_date:string;owner?:string;internal_comment?:string;external_comment:string;comment_side:string};
type CommentPage = {comments:Comment[];nextCursor:string|null};

export default function TaskCommentHistory({api,projectId,machine,taskId,customer,revision}:{
 api:(path:string)=>Promise<CommentPage>; projectId:string; machine:string; taskId:string|null; customer:boolean; revision?:number;
}) {
 const [open,setOpen]=useState(false);
 const [comments,setComments]=useState<Comment[]>([]);
 const [next,setNext]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const path=`projects/${projectId}/work/comments?`+new URLSearchParams({machine,...(taskId?{task:taskId}:{})});

 useEffect(()=>{
  if(!open)return;
  let cancelled=false;
  setError('');
  setBusy(true);
  api(path).then(result=>{
   if(cancelled)return;
   setComments(result.comments);
   setNext(result.nextCursor);
  }).catch((error:Error)=>{
   if(!cancelled)setError(error.message);
  }).finally(()=>{if(!cancelled)setBusy(false);});
  return ()=>{cancelled=true;};
 },[open,path,revision]);

 async function loadMore() {
  if(!next||busy)return;
  setBusy(true);
  setError('');
  try {
   const result=await api(path+'&cursor='+encodeURIComponent(next));
   setComments(previous=>[...previous,...result.comments]);
   setNext(result.nextCursor);
  } catch(error) {
   setError((error as Error).message);
  } finally {
   setBusy(false);
  }
 }

 return <details className="task-comment-history" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>Comment history</summary>
  {error&&<p role="alert">{error}</p>}
  {busy&&<p role="status">Loading comments…</p>}
  {!busy&&!error&&!comments.length&&<p>No comments recorded.</p>}
  {comments.map(comment=><article className="daily-entry" data-comment-side={comment.external_comment?comment.comment_side:undefined} key={comment.id}>
   <strong><time dateTime={comment.report_date}>{comment.report_date}</time>{comment.owner&&<span data-no-translate> · {comment.owner}</span>}</strong>
   {!customer&&comment.internal_comment&&<><small>Private Krones note</small><p data-no-translate>{comment.internal_comment}</p></>}
   {comment.external_comment&&<><small>{comment.comment_side}</small><p data-no-translate>{comment.external_comment}</p></>}
  </article>)}
  {next&&<button type="button" className="text-button" disabled={busy} onClick={()=>void loadMore()}>Load older comments</button>}
 </details>;
}
