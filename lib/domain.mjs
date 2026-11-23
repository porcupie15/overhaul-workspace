import {REPLACEMENT_REASONS,replacementVariance,hasReplacementExplanation} from './replacement.mjs';
export const ROLES=['team_lead','engineer','customer'];
export const STATUSES=['Not started','In progress','Blocked','Done'];
export const ISSUE_TYPES=['Quality / warranty','Missing / short shipment','Damaged','Wrong part','Unusual condition','Other'];
export function check(condition,message,status=400){if(!condition){const e=new Error(message);e.status=status;throw e;}}
export const str=(v,max=2000)=>String(v??'').trim().slice(0,max);
export function number(v){if(v===''||v==null)return null;const n=Number(v);check(Number.isFinite(n)&&n>=0&&n<=1e9,'Quantities must be non-negative numbers.');return n;}
export function dateValid(v){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(new Date(v+'T00:00:00Z').valueOf())&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;}
export function days(start,end){check(dateValid(start)&&dateValid(end),'Choose valid project dates.');const n=(Date.parse(end)-Date.parse(start))/86400000+1;check(n>=1&&n<=366,'Project duration must be between 1 and 366 days.');return n;}
export function partData(raw){
 const p={machine:str(raw.machine,160),category:str(raw.category,250),material:str(raw.material,160),designation:str(raw.designation,600),quantity:number(raw.quantity),recommended:number(raw.recommended),ordered:number(raw.ordered),received:number(raw.received),replaced:number(raw.replaced),order_no:str(raw.order_no,160),order_pos:str(raw.order_pos,100),status:str(raw.status||'Not started',30),note:str(raw.note,4000),note_customer_visible:raw.note_customer_visible===true,source_file:str(raw.source_file,260),source_row:Number.isInteger(raw.source_row)?raw.source_row:null,origin:raw.origin==='Onsite'?'Onsite':'Imported'};
 check(p.machine&&p.category&&p.material&&p.designation&&p.order_no,'Machine, category, material, description and Order no. are required.');check(STATUSES.includes(p.status),'Invalid task status.');if(p.status==='Done')check(p.replaced!==null,'Qty replaced is required before marking a part Done. Enter 0 if none replaced.');p.replacement_reason=replacementVariance(p)?str(raw.replacement_reason,100):'';p.replacement_comment=replacementVariance(p)?str(raw.replacement_comment,2000):'';check(!p.replacement_reason||REPLACEMENT_REASONS.includes(p.replacement_reason),'Choose a valid replacement reason.');check(!replacementVariance(p)||hasReplacementExplanation(p),'Choose a replacement reason before saving. Add an explanation when choosing Other.');return p;
}
export function receipt(p){if(p.ordered==null)return 'Unknown expected';if(p.replaced==null)return 'Not recorded';return p.replaced===p.ordered?'Matched':p.replaced<p.ordered?'Short':'Over';}
export function projectView(row,role){const p={...row,site_id:row.site_id||'legacy',customer_visible:!!row.customer_visible,duration:days(row.start_date,row.end_date)};if(role!=='team_lead')delete p.removed_machines;if(role==='customer'){delete p.created_by;delete p.updated_by;}return p;}
export const imageKeys=d=>d.image_keys|| (d.image_key?[d.image_key]:[]);
export function customerImageKeys(d,kind='parts'){
 const keys=imageKeys(d);if(kind==='issues'&&d.approval&&d.approval!=='Approved')return [];
 if(Array.isArray(d.shared_image_keys))return d.shared_image_keys.filter(k=>keys.includes(k));
 return kind==='parts'||d.customer_visible?keys:[];
}
export function recordView(row,role){const d=JSON.parse(row.data),keys=role==='customer'?customerImageKeys(d):imageKeys(d);const result={id:row.id,project_id:row.project_id,version:row.version,...d,has_image:keys.length>0,image_count:keys.length,modified_at:row.modified_at};delete result.image_key;delete result.image_keys;delete result.shared_image_keys;
 if(role!=='customer'){result.owner=row.owner;result.photo_sharing=imageKeys(d).map(k=>customerImageKeys(d).includes(k));}else {if(!d.note_customer_visible)delete result.note;delete result.replacement_reason;delete result.replacement_comment;delete result.source_file;delete result.source_row;}
 result.receipt=receipt(d);return result;
}
export const relatedPartView=p=>Object.fromEntries(['id','machine','material','designation','category','order_no','order_pos','source_kind'].map(k=>[k,p[k]??'']));
export function issueFollowUp(value){
 const owner=str(value?.owner,120),action=str(value?.action,1000),due=dateValid(value?.due)?value.due:'';
 return owner&&action&&due?{owner,action,due}:null;
}
export function issueView(row,role){const d=JSON.parse(row.data),shared=!!d.customer_visible&&(!d.approval||d.approval==='Approved');if(role==='customer'){const keys=customerImageKeys(d,'issues');return {id:row.id,part_id:row.part_id,created_at:row.created_at||null,...d.part?{part:relatedPartView(d.part)}:{},type:d.type,severity:d.severity,status:d.status,customer_comment_shared:shared,customer_summary:shared?d.customer_summary:'',follow_up:shared?issueFollowUp(d.follow_up):null,has_image:keys.length>0,image_count:keys.length,modified_at:row.modified_at};}const out={id:row.id,part_id:row.part_id,created_at:row.created_at||null,version:row.version,owner:row.owner,modified_at:row.modified_at,...d,approval:d.approval||'Approved',has_image:imageKeys(d).length>0,image_count:imageKeys(d).length,photo_sharing:imageKeys(d).map(k=>customerImageKeys(d,'issues').includes(k))};delete out.image_key;delete out.image_keys;delete out.shared_image_keys;return out;}
export function summary(parts,issues){const byMachine={},statuses=Object.fromEntries(STATUSES.map(s=>[s,0])),receipts={Matched:0,Short:0,Over:0,'Not recorded':0,'Unknown expected':0};
 for(const p of parts){statuses[p.status]++;receipts[p.receipt||receipt(p)]++;const m=byMachine[p.machine]??={machine:p.machine,total:0,done:0,matched:0,expected:0,blocked:0};m.total++;if(p.status==='Done')m.done++;if(p.status==='Blocked')m.blocked++;if(p.ordered!=null){m.expected++;if((p.receipt||receipt(p))==='Matched')m.matched++;}}
 const known=parts.filter(p=>p.ordered!=null).length;return {total:parts.length,done:statuses.Done,progress:parts.length?statuses.Done/parts.length:0,blocked:statuses.Blocked,openIssues:issues.filter(i=>i.status!=='Resolved').length,criticalIssues:issues.filter(i=>i.status!=='Resolved'&&['Critical','High'].includes(i.severity)).length,receiptCoverage:known?receipts.Matched/known:null,knownExpected:known,statuses,receipts,byMachine:Object.values(byMachine)};
}

