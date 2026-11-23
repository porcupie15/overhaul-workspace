import {check,recordView} from './domain.mjs';
import {checklistMachineSql,machineScope} from './dashboard.mjs';

export const receiptSql = alias => `CASE WHEN json_extract(${alias}.data,'$.ordered') IS NULL THEN 'Unknown expected' WHEN json_extract(${alias}.data,'$.replaced') IS NULL THEN 'Not recorded' WHEN json_extract(${alias}.data,'$.replaced')=json_extract(${alias}.data,'$.ordered') THEN 'Matched' WHEN json_extract(${alias}.data,'$.replaced')<json_extract(${alias}.data,'$.ordered') THEN 'Short' ELSE 'Over' END`;

// Keyset pages do not scan previous pages. Exact unfiltered counts come from the
// transactional read model; filtered pages deliberately avoid COUNT(*) scans.
export async function checklistPage(db,p,s,url){
 const limit=Number(url.searchParams.get('limit')||50),after=Number(url.searchParams.get('after')||0);
 check(Number.isInteger(limit)&&limit>=1&&limit<=100&&Number.isSafeInteger(after)&&after>=0,'Invalid checklist page.');
 const q=(url.searchParams.get('search')||'').trim().slice(0,160),position=/^\d+$/.test(q),indexed=[...q].length>=3&&!position,rowKey=indexed?'checklist_search.rowid':'parts.rowid';
 const scope=machineScope(s,p),args=[...indexed?[([...(p.id||'')].length>=3?'"'+p.id.replaceAll('"','""')+'" AND ':'')+'"'+q.replaceAll('"','""')+'"']:[],p.id,after,...scope.args],clauses=[...indexed?['checklist_search MATCH ?']:[],'project_id=?',rowKey+'>?',scope.sql,checklistMachineSql("json_extract(parts.data,'$.machine')")];
 for(const field of ['machine','category','status']){const v=url.searchParams.get(field);if(v&&v!=='All'){clauses.push(`json_extract(parts.data,'$.${field}')=?`);args.push(v);}}
 const receipt=url.searchParams.get('receipt');if(receipt&&receipt!=='All'){check(['Unknown expected','Not recorded','Matched','Short','Over'].includes(receipt),'Invalid replacement filter.');clauses.push(receiptSql('parts')+'=?');args.push(receipt);}
 if(q){
  // FTS narrows candidates, INSTR preserves literal matching (%, _, quotes).
  const fields=['material','designation','order_no',...(position?['order_pos']:[])];
  clauses.push('('+fields.map(field=>`INSTR(LOWER(json_extract(parts.data,'$.${field}')),LOWER(?))>0`).join(' OR ')+')');
  args.push(...fields.map(()=>q));
 }
 const rows=(await db.prepare(`SELECT parts.rowid AS page_key,parts.* FROM ${indexed?'checklist_search JOIN parts NOT INDEXED ON parts.rowid=checklist_search.rowid':'parts'} WHERE ${clauses.join(' AND ')} ORDER BY ${rowKey} LIMIT ?`).bind(...args,limit+1).all()).results;
 const items=rows.slice(0,limit);
 return {parts:items.map(r=>recordView(r,s.role)),nextAfter:rows.length>limit?items.at(-1).page_key:null,revision:p.revision};
}
