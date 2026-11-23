import assert from 'node:assert/strict';
import fs from 'node:fs';
import {thaiText,TH} from '../lib/thai.mjs';
for(const term of ['Team Lead','Engineer','Customer','Sign in','Save part','Replacement checklist','Access & passwords','Qty replaced','Review pending device saves','Your session expired. Please sign in again.'])assert.notEqual(thaiText(term),term);
for(const term of ['000123','SYNTHETIC-MACHINE','admin','Jedsadaporn PHOLDEE','Sample custom project note'])assert.equal(thaiText(term),term);
assert.equal(thaiText('Page 2 of 10'),'หน้า 2 จาก 10');assert.equal(thaiText('  Save part  '),'  บันทึกรายการ  ');
const source=['app/page.tsx','components/site-workspace.tsx','components/replacement-reason.tsx','components/work-notes.tsx','components/project-timeline.tsx','components/site-project-access.tsx','components/report-options.tsx','components/machine-type-choices.tsx','components/issue-archive.tsx'].map(file=>fs.readFileSync(file,'utf8')).join('\n');const labels=new Set([...source.matchAll(/(?:label|title|text|hint|placeholder|aria-label)="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&')));assert.deepEqual([...labels].filter(x=>/[a-z]/i.test(x)&&thaiText(x)===x),[],'All static form labels / hints / placeholders must have Thai copy');
for(const [en,th] of Object.entries(TH)){assert(en&&th,'No empty translations');assert(/[\u0e00-\u0e7f]/.test(th),'Thai text required: '+en);}
console.log('PASS: Thai interface labels for all roles, offline messages, dynamic counts, unchanged identifiers and complete static form-label coverage.');

for(const term of ['Manpower Plan','My Shift Schedule','Record actual dates','Set staffing target','Executive dashboard','Go to handover date','No engineer accounts have access to this machine.']) assert.notEqual(thaiText(term),term);
assert.equal(thaiText(' · 3 understaffed days'),' · 3 วันที่กำลังคนไม่เพียงพอ');
assert.equal(thaiText('Remove FU1?'),'ต้องการลบตำแหน่ง FU1 หรือไม่?');
for(const term of ['FU1','K991231','UI engineer 123','000091']) assert.equal(thaiText(term),term);
