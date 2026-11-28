import assert from 'node:assert/strict';
import {onsiteApi,compareOnsiteRows} from '../lib/onsite-flow.mjs';
import {check} from '../lib/domain.mjs';
const part=(id,extra={})=>({id,machine:'M1',material:id,designation:'Synthetic part',order_pos:'1',ordered:1,replaced:null,status:'Not started',...extra});
const row=(id,state,extra={})=>({part:part(id),state,critical:false,f:{},...extra});
const ranked=[row('ordinary','record'),row('blocked','triage'),row('review','verify'),row('late','record',{f:{due_date:'2020-01-01'}}),row('critical','triage',{critical:true})];
assert.deepEqual(ranked.sort((a,b)=>compareOnsiteRows(a,b,'2026-11-27')).map(x=>x.part.id),['critical','late','review','blocked','ordinary']);
const ties=[row('b','record'),row('a','record')]; assert.equal(compareOnsiteRows(ties[0],ties[1],'2026-11-27'),1);
const user=(id,extra={})=>({username:id,name:'Synthetic '+id,created_at:'1',active:1,all_machines:1,machines:'[]',all_projects:1,projects:'[]',all_sites:1,sites:'[]',...extra});
const users=[user('eligible'),user('wrong-machine',{all_machines:0,machines:'["OTHER"]'}),user('wrong-project',{all_projects:0,projects:'["OTHER"]'}),user('wrong-site',{all_sites:0,sites:'["OTHER"]'}),user('site-eligible',{all_sites:0,sites:'["S1"]'}),user('caller')];
function context(role='team_lead',query='assigneesFor=p1',flow={}) {
 const calls=[]; const p={id:'project',site_id:'S1',status:'Active',workflow_enabled:1,revision:3};
 const ctx={request:new Request('https://synthetic.invalid/api/onsite?'+query),db:{},p,s:{role,account_id:'engineer:caller:1'},
  all:async(db,sql)=>{calls.push(sql);if(sql.includes('FROM engineer_users'))return users;
   if(sql.includes('FROM parts'))return [part('p1'),part('p2',{material:'A'})].map(p=>({id:p.id,data:JSON.stringify(p),version:1,owner:''}));
   if(sql.includes('FROM onsite_part_flow'))return Object.entries(flow).map(([part_id,data])=>({part_id,data:JSON.stringify(data)}));return [];},
  json:value=>value,role:(s,...allowed)=>check(allowed.includes(s.role),'Forbidden',403),
  machineAllowed:(s,m)=>s.role!=='engineer'||s.all_machines!==false&&!('all_machines' in s)||s.all_machines||JSON.parse(JSON.stringify(s.machines||[])).includes(m),
  projectAllowed:(s,id)=>(!s.site_projects||s.site_projects.includes(id))&&(s.all_projects||s.projects.includes(id)),
  withSiteScope:async()=>{throw Error('Roster must not perform N+1 site lookups');}};
 return {ctx,calls};
}
let fixture=context(); let result=await onsiteApi(fixture.ctx);
assert.deepEqual(result.assignees.map(x=>x.id),['eligible','site-eligible','caller']);
assert(result.assignees.every(x=>Object.keys(x).sort().join(',')==='id,name'));
assert.equal(fixture.calls.filter(q=>q.includes('FROM engineer_users')).length,1);
fixture=context('customer');await assert.rejects(()=>onsiteApi(fixture.ctx),error=>error.status===403);assert.equal(fixture.calls.length,0);
fixture=context('team_lead','assigneesFor=missing');await assert.rejects(()=>onsiteApi(fixture.ctx),error=>error.status===404);
fixture=context('engineer','assigneesFor=p1',{p1:{owner:'Other',ownerAccountId:'engineer:other:1'}});await assert.rejects(()=>onsiteApi(fixture.ctx),error=>error.status===403);
fixture=context('engineer');fixture.ctx.s.name='Synthetic eligible';result=await onsiteApi(fixture.ctx);assert.deepEqual(result.assignees.map(x=>x.id),['eligible','site-eligible'],'Exclude own account, not matching display names');
fixture=context('customer','filter=all',{p1:{request:{quantity:1,message:'Shared instruction',due:'2030-01-01'},due_date:'2000-01-01',note:'Internal note',owner:'Private owner'},p2:{request:{quantity:1,message:'Shared instruction',due:'2030-01-01'}}});
result=await onsiteApi(fixture.ctx);assert.deepEqual(result.rows.map(x=>x.id),['p2','p1']);assert(result.rows.every(x=>x.note===''&&x.next==='Customer'&&x.due==='2030-01-01'&&!x.critical));
assert(!fixture.calls.some(q=>q.includes('FROM engineer_users')));
console.log('PASS onsite urgency order, deterministic ties, scoped eligible roster, one roster query, customer privacy, wrong part, owner authorization, no per-user site queries.');
