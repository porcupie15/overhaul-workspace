import assert from 'node:assert/strict';
import {helpStepIds,findHelpSteps,helpDetails,helpImages} from '../lib/help-guide.mjs';
import {thaiText} from '../lib/thai.mjs';
for(const role of ['team_lead','engineer','customer']){
 const ids=helpStepIds(role);assert(ids.length>0);assert.equal(new Set(ids).size,ids.length);
 assert(ids.every(id=>id>=1&&id<=19));assert.equal(helpStepIds(role,true).length,19);
 const copy=helpStepIds(role);copy.pop();assert.deepEqual(helpStepIds(role),ids);
}
assert.deepEqual(helpStepIds('customer'),[9,19]);
assert.deepEqual(helpStepIds('unknown'),[]);
for(let id=1;id<=19;id++){
 const row=helpDetails[id];assert.equal(row.length,8);assert(['onsite','dashboard','issues'].includes(row[0]));
 assert(row.every(value=>typeof value==='string'&&value.length));
 for(const position of [3,5,7])assert(/[ก-๙]/.test(row[position]));
}
assert.match(helpDetails[9][2],/Quantity delivered now/);assert.match(helpDetails[9][4],/Delivery does not mean installation/);
assert.match(helpDetails[13][4],/Sending is not acceptance/);assert.match(helpDetails[17][4],/does not disable checks/);
assert.equal(Object.keys(helpImages.customer).length,0,'No unverified Customer screenshots');
const searchSteps=Array.from({length:19},(_,i)=>[i+1,'Actor','Step '+(i+1),'Brief summary','Next']);
const find=(role,query,all=false)=>findHelpSteps(searchSteps,role,all,query,thaiText).map(step=>step[0]);
assert(find('engineer','zero').includes(1),'Search detailed zero-versus-blank guidance');
assert(find('engineer','ศูนย์').includes(1),'Search Thai instructions');
assert(find('engineer','  SAVE   replacement result  ').includes(1),'Ignore case and extra whitespace');
assert(find('engineer','Qty replaced').includes(1),'Search the actual replacement field name');
assert(find('engineer','งานที่ต้องดำเนินการ').includes(1),'Search actual translated menu names');
assert(find('customer','Quantity delivered now').includes(9),'Search a customer delivery field');
assert.deepEqual(find('engineer','Quantity delivered now'),[],'Search must retain role scope');
assert.deepEqual(find('engineer','Quantity delivered now',true),[9],'All-role context explicitly includes other-role instructions');
assert.deepEqual(find('customer','\t  '),[9,19],'Whitespace-only search shows the role steps');
assert.deepEqual(find('customer','unfindable-string'),[],'No false results for unknown task');
assert.deepEqual(find('engineer','13'),[13],'Direct step-number lookup');
console.log('Help guide: role ownership, all 19 routes, bilingual instructions and handoff boundaries passed.');
