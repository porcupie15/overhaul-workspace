import assert from 'node:assert/strict';
import {enqueuePart,flushParts,overlayParts,accountKey} from '../lib/offline.mjs';
const map=new Map(),store={async list(account){return [...map.values()].filter(j=>j.account===account).map(j=>structuredClone(j));},async save(j){map.set(j.id,structuredClone(j));},async patch(id,v){if(map.has(id))map.set(id,{...map.get(id),...v});},async remove(id){map.delete(id);}};
const session={role:'engineer',name:'Synthetic Engineer',account_id:'synthetic-account-v1'},project={id:'synthetic-project',name:'Synthetic test',status:'Active'},part={id:'synthetic-part',machine:'DEMO',material:'000123',order_pos:'000010',ordered:2,replaced:null,status:'Not started',version:3};
let job=await enqueuePart(store,{session,project,part,value:{...part,replaced:'1',replacement_reason:'Partial replacement / work pending',status:'In progress',note:'Offline comment'}});assert.equal(map.size,1);assert.equal(job.body.replaced,1);
job=await enqueuePart(store,{session,project,part,value:{...part,version:99,replaced:'2',status:'Done',note:'Final local edit',note_customer_visible:true}});assert.equal(map.size,1);assert.equal(job.body.version,3);assert.equal(job.body.replaced,2);assert.equal(job.body.note_customer_visible,true);
const preview=overlayParts({project,parts:[part]},await store.list(accountKey(session)));assert.equal(preview.parts[0].receipt,'Matched');assert.equal(preview.parts[0].version,3);assert.equal(preview.parts[0].offline_state,'pending');assert.equal(part.replaced,null);
await flushParts({store,account:accountKey(session),send:async()=>{throw TypeError('Network lost');}});assert.equal(map.get(job.id).state,'retry');
await assert.rejects(enqueuePart(store,{session,project,part,value:part}),/sync or review/);
const retainedToken=map.get(job.id).token;let sends=0;await flushParts({store,account:accountKey(session),send:async j=>{sends++;assert.equal(j.token,retainedToken);}});assert.equal(map.size,0);assert.equal(sends,1);
job=await enqueuePart(store,{session,project,part,value:{...part,replaced:1,replacement_reason:'Partial replacement / work pending'}});await flushParts({store,account:accountKey(session),send:async()=>{const e=Error('Another device saved');e.status=409;throw e;}});assert.equal(map.get(job.id).state,'conflict');
await flushParts({store,account:accountKey(session),send:async()=>{throw Error('Must not resend conflicts');}});
const reviewed=await enqueuePart(store,{session,project,part,value:{...part,version:5,replaced:2},reviewId:job.id});assert.equal(reviewed.body.version,5);assert.notEqual(reviewed.token,job.token);
await flushParts({store,account:accountKey(session),send:async()=>{const e=Error('Expired');e.status=401;throw e;}});assert.equal(map.get(job.id).state,'retry');assert(map.get(job.id).message.includes('same account'));
await flushParts({store,account:'another-user',send:async()=>{throw Error('Cross-account sync');}});assert.equal(map.size,1);
await flushParts({store,account:accountKey(session),send:async()=>{const e=Error('Permission revoked');e.status=403;throw e;}});assert.equal(map.get(job.id).state,'blocked');
assert.notEqual(accountKey({...session,account_id:'recreated-account'}),accountKey(session));
await assert.rejects(enqueuePart({...store,save:async()=>{throw Error('Storage full');}},{session,project,part:{...part,id:'other'},value:part}),/Storage full/);
console.log('PASS: durable queue state, coalescing, numeric quantities, optimistic preview, network retry, stable retry token, conflicts, explicit reapply, session expiry and account isolation.');

await assert.rejects(enqueuePart(store,{session,project,part,value:{...part,replaced:1}}),/replacement reason/);

const paged={project,mode:'checklist',parts:[part],dashboard:{summary:{total:4000,done:123}}};const pagedPreview=overlayParts(paged,[{project:project.id,part:part.id,body:{status:'Done',replaced:2},state:'pending'}]);assert.equal(pagedPreview.dashboard.summary.total,4000);assert.equal(pagedPreview.dashboard.summary.done,123);assert.equal(pagedPreview.parts[0].status,'Done');
