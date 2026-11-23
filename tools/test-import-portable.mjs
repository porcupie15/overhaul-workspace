// Standards-based XML parsing for Node tests; production uses the browser DOMParser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {parseWorkbook,machineFromFilename,buildWorkbookBytes} from '../lib/files.mjs';
import '../tests/import-fixtures.mjs';
const python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
const script=`import json,sys
from xml.dom.minidom import parseString
def tree(n):
 return {'tag':n.nodeName,'attrs':dict(n.attributes.items()) if n.attributes else {},'text':''.join(c.data for c in n.childNodes if c.nodeType in (3,4)),'children':[tree(c) for c in n.childNodes if c.nodeType==1]}
print(json.dumps(tree(parseString(sys.stdin.buffer.read()).documentElement)))
`;
function node(d){const children=d.children.map(node);return {tagName:d.tag,textContent:d.text+children.map(c=>c.textContent).join(''),getAttribute:k=>d.attrs[k]??null,getElementsByTagName:k=>children.flatMap(c=>[...(c.tagName===k?[c]:[]),...c.getElementsByTagName(k)])};}
globalThis.DOMParser=class{parseFromString(text){try{const n=node(JSON.parse(execFileSync(python,['-X','utf8','-c',script],{input:text,encoding:'utf8',maxBuffer:32*1024*1024})));return {getElementsByTagName:k=>[...(n.tagName===k?[n]:[]),...n.getElementsByTagName(k)],querySelector:()=>null};}catch{return {querySelector:()=>({})};}}};
const read=(file,name)=>parseWorkbook(new File([fs.readFileSync('.sites-runtime/import-check/'+file)],name));
const a=await read('inspection.xlsx','Start with inspection KB86003.xlsx');
assert.equal(a.machine,'KB86003');assert.equal(a.included,1);assert.equal(a.skipped,1);assert.equal(a.parts[0].material,'000123');assert.equal(a.parts[0].order_no,'000456');assert.equal(a.parts[0].order_pos,'000010');assert.equal(a.parts[0].category,'082 Basic machine');
assert.equal(a.catalog_parts.length,a.total);assert(a.catalog_parts.some(p=>!p.order_no),'Unordered rows must remain in the complete catalogue');
const b=await read('service.xlsx','Service K129B89.xlsx');assert.equal(b.machine,'K129B89');assert.equal(b.parts.length,1);
await assert.rejects(read('ambiguous.xlsx','Inspection K129B89.xlsx'),/multiple compatible/);
await assert.rejects(read('unsupported.xlsx','Inspection K129B89.xlsx'),/no compatible/);
assert.equal(machineFromFilename('random-file.xlsx'),'');
const salesRows=[
 ['Sales Document Item','Material','Description','Order Quantity','Sales Document','Equipment','Comm./imp.   code no.'],
 ['01000','000123','SEAL',67,'34275553','K323414','004016999'],
 ['01000','000123','SEAL',2,'76142528','K441314','004016999'],
 ['01010','000456','NO ORDER CODE',3,'34275553','K323414',''],
 ['01020','','DESCRIPTIVE LINE',0,'34275553','K323414','']
];
const sales=await parseWorkbook(new File([buildWorkbookBytes([{name:'Sheet1',rows:salesRows}])],'OH Part Line C370055.XLSX'));
assert.deepEqual(sales.machines,['K323414','K441314']);
assert.deepEqual(sales.parts.map(({machine,material,ordered,order_no,order_pos,replaced})=>
 [machine,material,ordered,order_no,order_pos,replaced]),[
 ['K323414','000123',67,'004016999','01000',null],
 ['K441314','000123',2,'004016999','01000',null]
]);
assert.equal(sales.catalog_parts.length,3);
assert.equal(sales.skipped,1);
assert.equal(sales.catalog_parts[2].order_no,'');
console.log('PASS: actual XLSX import; inspection/service filenames and sheets; header below title; leading zeros; ordered-only scope; empty categories; ambiguous/unsupported worksheets.');
