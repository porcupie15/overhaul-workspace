import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildPrintReport,showPrintReport,evidenceCandidates,waitForReportPage,launchPrintReport} from '../lib/print-report.mjs';
import vm from 'node:vm';
const project={id:'SYNTHETIC',name:'SYNTHETIC overhaul <test>',status:'Finished',start_date:'2026-10-01',end_date:'2026-10-20',revision:12};
const part={id:'p1',machine:'DEMO-A',category:'001 Test',material:'000123',designation:'Synthetic seal',ordered:2,replaced:0,order_no:'000045',order_pos:'000010',status:'Blocked',owner:'PRIVATE ENGINEER',note:'PRIVATE WORK RECORD <script>alert(1)</script>',modified_at:'2026-10-19T23:00:00Z',has_image:true,image_count:3};
const issue={id:'i1',part_id:'p1',type:'Damaged',severity:'High',status:'Open',approval:'Approved',customer_visible:true,customer_summary:'Approved demonstration summary',details:'PRIVATE ISSUE',severity_reason:'PRIVATE REASON',resolution:'PRIVATE RESOLUTION',review_note:'PRIVATE REVIEW',owner:'PRIVATE ENGINEER'};
const data={project,parts:[part,{...part,id:'p2',machine:'DEMO-B',replaced:2,status:'Done',has_image:false}],issues:[issue,{...issue,id:'i2',approval:'Pending',customer_summary:'HIDDEN PENDING'},{...issue,id:'i3',customer_visible:false,customer_summary:'HIDDEN INTERNAL'},{...issue,id:'i4',part_id:'other-machine',customer_summary:'HIDDEN SCOPE'}],notes:[{date:'2026-10-02',summary:'PRIVATE MEETING',decisions:'Synthetic only',action:'Review spare shipment',owner:'PRIVATE ENGINEER'}]};
const opts={origin:'http://127.0.0.1:5174',generatedAt:'2026-11-05T01:00:00Z'};
const report=buildPrintReport(data,opts);assert(report.html.includes('000010'));assert(report.html.includes('0 / 2'));assert(report.html.includes('20/10/2026'));assert(report.html.includes('08:00:00 ICT'));assert(!report.html.includes('Replacement checklist:'));assert(report.html.includes('Parts needing attention'));assert(!report.html.includes('<script>'));assert(!report.filename.includes('<'));
const customer=buildPrintReport(data,{...opts,customer:true});assert(!customer.html.includes('PRIVATE'));assert(!customer.html.includes('HIDDEN'));assert(customer.html.includes('Approved demonstration summary'));assert(!customer.html.includes('Daily coordination record'));
const restricted=buildPrintReport({...data,parts:[part],restricted:true},opts);assert(!restricted.html.includes('DEMO-B'));assert(!restricted.html.includes('PRIVATE MEETING'));assert(restricted.html.includes('assigned machines only'));
const draft=buildPrintReport({...data,project:{...project,status:'Active'}},opts);assert(draft.html.includes('DRAFT - active project snapshot'));assert(draft.filename.includes('Draft'));
assert.throws(()=>showPrintReport(report,null),/pop-ups/);let listener,printed=false;const fake={location:{pathname:'/overhaul-report.html'},document:{readyState:'complete',documentElement:{innerHTML:''},images:[],getElementById(){return{addEventListener(event,cb){listener=cb}}}},print(){printed=true}};await waitForReportPage(fake);showPrintReport(report,fake);assert.equal(fake.document.documentElement.innerHTML,report.html);assert.equal(fake.location.pathname,'/overhaul-report.html');await listener();assert(printed);await assert.rejects(waitForReportPage({closed:true}),/pop-ups/);
fs.mkdirSync('.sites-runtime/print-preview',{recursive:true});fs.writeFileSync('.sites-runtime/print-preview/index.html',report.html);fs.copyFileSync('public/krones-logo.png','.sites-runtime/print-preview/krones-logo.png');
fs.writeFileSync('.sites-runtime/print-preview/customer.html',customer.html);
const longReport=buildPrintReport({...data,parts:Array.from({length:100},(_,n)=>({...part,id:'p'+n,status:'Not started',replaced:null})),issues:[]},opts);assert(longReport.html.includes('Showing 60 of 100'));assert(!longReport.html.includes('Replacement checklist:'));
const hiddenPhoto={...issue,id:'hidden-photo',approval:'Pending',has_image:true};assert(!evidenceCandidates({...data,issues:[hiddenPhoto]},{customer:true}).some(x=>x.kind==='issues'));
assert(evidenceCandidates(data).length<=6);
const payload=new Map();let destination='';launchPrintReport(report,{sessionStorage:{setItem:(k,v)=>payload.set(k,v)},location:{replace:v=>destination=v}});assert.equal(destination,'/overhaul-report.html');assert.equal(payload.get('overhaul-print-report'),report.html);
const reportDocument={documentElement:{innerHTML:''},getElementById(){return{addEventListener(){}}}};
vm.runInNewContext(fs.readFileSync('public/overhaul-report.js','utf8'),{sessionStorage:{getItem:k=>payload.get(k),removeItem:k=>payload.delete(k)},document:reportDocument});assert.equal(reportDocument.documentElement.innerHTML,report.html);assert.equal(payload.size,0,'The report payload must be consumed and cleared');
const reportMeta={mode:'range',start:'2026-10-01',end:'2026-10-20',asOf:'2026-10-20T16:59:59Z',historyStarted:'2026-10-01T01:00:00Z'};
const groupedParts=[{...part,note:'Shared seal comment',note_customer_visible:true},
 {...part,id:'p3',material:'000124',designation:'Drive belt',category:'Drive',status:'In progress',note:'Shared drive comment',note_customer_visible:true},
 {...part,id:'p4',machine:'DEMO-B',status:'Not started',note:'Other machine comment',note_customer_visible:true}];
const recommendations=[{machine:'DEMO-A',source_machine:'SOURCE-ONLY',material:'000123',designation:'Seal',quantity:1,reason:'Hold spare',status:'Requested'},
 {machine:'DEMO-A',source_machine:'SOURCE-ONLY',material:'000124',designation:'Drive belt',quantity:2,reason:'Low stock',status:'Ordered'}];
const grouped=buildPrintReport({...data,parts:groupedParts,recommendations,reportMeta},opts).html;
const attention=grouped.split('<h2>Parts needing attention</h2>')[1].split('</section>')[0];
assert.equal(attention.match(/<h3 class="report-machine">DEMO-A<\/h3>/g).length,1);
assert(attention.indexOf('Blocked')<attention.indexOf('In progress')&&attention.indexOf('In progress')<attention.indexOf('DEMO-B'));
const comments=grouped.split('<h2>Shared work comments</h2>')[1].split('</section>')[0];
assert.equal(comments.match(/<h3 class="report-machine">DEMO-A<\/h3>/g).length,1);
assert(comments.includes('Synthetic seal')&&comments.includes('001 Test')&&comments.includes('Shared seal comment'));
const spares=grouped.split('<h2>Spare parts recommendations</h2>')[1].split('</section>')[0];
assert.equal(spares.match(/DEMO-A/g).length,1);
assert(!spares.includes('SOURCE-ONLY')&&spares.includes('Drive belt'));
console.log('PASS: print report privacy, machine scope, zero quantities, leading zeros, escaping, Bangkok timestamps, draft/final labelling and print action.');
