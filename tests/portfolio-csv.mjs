import assert from 'node:assert/strict';
import {buildPortfolioCsv} from '../lib/portfolio-report.mjs';

function parseCsv(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=1;i<text.length;i++){
  const char=text[i];
  if(char==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(char===','&&!quoted){row.push(cell);cell='';}
  else if(char==='\r'&&text[i+1]==='\n'&&!quoted){row.push(cell);rows.push(row);row=[];cell='';i++;}
  else cell+=char;
 }
 return rows;
}
const base={id:'p',name:'ไทย, "Visit"\nSecond line',site_id:'site-1',site_name:'Factory',status:'Finished',delivery:'on_time',start_date:'2026-01-01',end_date:'2026-01-02',recorded_finish:'2026-01-02',task_state:'complete',task_total:2,task_done:2,overdue_tasks:0,late_tasks:0,part_total:3,part_done:3,blocked_parts:0,open_issues:0,serious_issues:0};
const snapshot={start:'2026-01-01',end:'2026-12-31',today:'2026-11-27',projects:[base,{...base,id:'open',status:'Active',delivery:'overdue',recorded_finish:null,task_state:'no_plan',task_total:0,task_done:0},{...base,id:'unknown',delivery:'finish_unknown',recorded_finish:null,simulated:true}]};
const csv=buildPortfolioCsv(snapshot,'site-1');
assert.equal(csv.charCodeAt(0),0xFEFF);
const [headers,...rows]=parseCsv(csv);
const record=Object.fromEntries(headers.map((header,i)=>[header,rows[0][i]]));
assert.equal(record.Project,base.name);
assert.equal(record['On-time denominator (finished with date, scope)'],'1');
assert.equal(record['Task completion denominator (recorded tasks, scope)'],'4');
assert.equal(record['Selected site ID'],'site-1');
assert.equal(record['Status as of (Bangkok)'],snapshot.today);
assert.equal(rows.length,3);
assert.equal(rows[1][headers.indexOf('Task plan state')],'no_plan');
assert.equal(rows[2][headers.indexOf('Record origin')],'Simulated service record');
for(const name of ['=HYPERLINK("bad")','  +SUM(1,1)','\t@bad','\r\n-cmd','\uFEFF=bad']){
 const [,row]=parseCsv(buildPortfolioCsv({...snapshot,projects:[{...base,name}]}));
 assert.equal(row[headers.indexOf('Project')],"'"+name);
}
assert.equal(parseCsv(buildPortfolioCsv({...snapshot,projects:[]})).length,1);
assert.equal(csv.includes('Internal comment'),false);
console.log('Portfolio CSV: scope, denominators, unknown plans, multilingual quoting and formula protection passed.');
