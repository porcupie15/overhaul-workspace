import {addWorkbookImages} from './workbook-images.mjs';
import {isOperationalMachine} from './operational-machines.mjs';
export const machineFromFilename=name=>String(name).replace(/\.xlsx$/i,'').split(/[^A-Za-z0-9]+/).find(t=>/^K[A-Z0-9]{5,}$/i.test(t))?.toUpperCase()||'';
const text=v=>String(v??'').trim();
const numeric=v=>v==null||text(v)===''?null:Number(text(v).replaceAll(',',''));
const headerKey=value=>text(value).toLowerCase().replace(/\s+/g,' ');
const overhaulHeaders=['Material number','English designation','Order no.'];
const salesHeaders=['Material','Description','Equipment','Order Quantity','Comm./imp. code no.'];
function partsFormat(cells){
 const headers=new Set(cells.map(headerKey));
 if(overhaulHeaders.every(name=>headers.has(headerKey(name))))return 'overhaul';
 if(salesHeaders.every(name=>headers.has(headerKey(name))))return 'sales';
 return null;
}

function readSalesRows(rows,at,file){
 const parts=[],catalog_parts=[];
 for(const row of rows){
  const material=at(row,'Material');
  if(!material)continue;
  const machine=at(row,'Equipment').toUpperCase();
  const designation=at(row,'Description');
  const order_no=at(row,'Comm./imp. code no.');
  const ordered=numeric(at(row,'Order Quantity'));
  if(!machine)throw Error(`${file.name} row ${row.row}: part has no Equipment value.`);
  if(order_no&&!designation)throw Error(`${file.name} row ${row.row}: ordered part has no description.`);
  if((order_no&&ordered===null)||(ordered!==null&&(!Number.isFinite(ordered)||ordered<0||ordered>1e9))){
   throw Error(`${file.name} row ${row.row}: invalid Order Quantity.`);
  }
  const part={
   machine,material,designation:designation||'Description not provided',category:'Category not specified in source',
   quantity:null,recommended:null,ordered,received:null,replaced:null,
   order_no,order_pos:at(row,'Sales Document Item'),status:'Not started',note:'',source_file:file.name,source_row:row.row
  };
  catalog_parts.push(part);
  if(order_no&&isOperationalMachine(machine))parts.push(part);
 }
 return {parts,catalog_parts};
}

function workbookResult(file,digest,parts,catalog_parts,fallbackMachine=''){
 const machines=[...new Set(catalog_parts.map(part=>part.machine).filter(isOperationalMachine))];
 const total=catalog_parts.length;
 return {
  original:file,file:file.name,digest,machine:machines.join(', ')||fallbackMachine,machines,
  total,included:parts.length,skipped:total-parts.length,parts,catalog_parts
 };
}
export async function unzip(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),entries=new Map();let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50){end=i;break;}
 if(end<0)throw Error('This is not a readable XLSX ZIP file.');let offset=view.getUint32(end+16,true),count=view.getUint16(end+10,true),expanded=0;
 if(count>5000)throw Error('The workbook contains too many ZIP entries.');
 for(let i=0;i<count;i++){
  if(view.getUint32(offset,true)!==0x02014b50)throw Error('Workbook ZIP directory is invalid.');
  const method=view.getUint16(offset+10,true),size=view.getUint32(offset+20,true),uncompressed=view.getUint32(offset+24,true),nameLength=view.getUint16(offset+28,true),extra=view.getUint16(offset+30,true),comment=view.getUint16(offset+32,true),local=view.getUint32(offset+42,true),name=new TextDecoder().decode(bytes.subarray(offset+46,offset+46+nameLength));
  expanded+=uncompressed;if(expanded>60000000)throw Error('Expanded workbook is too large.');
  const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);let payload=bytes.slice(start,start+size);
  if(method===8){try{payload=new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}catch{throw Error('This browser cannot decompress the workbook. Use an up-to-date Chrome, Edge or Safari.');}}
  else if(method!==0)throw Error('Workbook compression is not supported.');
  entries.set(name,payload);offset+=46+nameLength+extra+comment;
 }
 return entries;
}
export async function parseWorkbook(file){
 if(file.size>15000000)throw Error(`${file.name}: file is too large.`);
 const bytes=new Uint8Array(await file.arrayBuffer());const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 const z=await unzip(bytes),decoder=new TextDecoder();const xml=name=>{if(!z.has(name))throw Error(`${file.name}: missing ${name}`);const doc=new DOMParser().parseFromString(decoder.decode(z.get(name)),'application/xml');if(doc.querySelector('parsererror'))throw Error(`${file.name}: invalid workbook XML.`);return doc;};
 const workbook=xml('xl/workbook.xml'),rels=Array.from(xml('xl/_rels/workbook.xml.rels').getElementsByTagName('Relationship'));
 const strings=z.has('xl/sharedStrings.xml')?Array.from(xml('xl/sharedStrings.xml').getElementsByTagName('si')).map(si=>Array.from(si.getElementsByTagName('t')).map(t=>t.textContent).join('')):[];
 const candidates=[];
 for(const sheet of Array.from(workbook.getElementsByTagName('sheet'))){
  const rel=rels.find(r=>r.getAttribute('Id')===sheet.getAttribute('r:id'));if(!rel)continue;const target=rel.getAttribute('Target'),sheetPath=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
  const rows=Array.from(xml(sheetPath).getElementsByTagName('row')).map(row=>{const cells=[];for(const c of row.getElementsByTagName('c')){const address=c.getAttribute('r')||'',letters=address.match(/^[A-Z]+/)?.[0]||'A';let col=0;for(const letter of letters)col=col*26+letter.charCodeAt(0)-64;const type=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent;cells[col-1]=type==='s'?strings[Number(v)]:type==='inlineStr'?Array.from(c.getElementsByTagName('t')).map(t=>t.textContent).join(''):v??'';}return {row:Number(row.getAttribute('r')),cells};});
  const headerIndex=rows.findIndex(r=>partsFormat(r.cells));
  if(headerIndex>=0)candidates.push({name:sheet.getAttribute('name'),rows:rows.slice(headerIndex+1),headers:rows[headerIndex].cells.map(headerKey),format:partsFormat(rows[headerIndex].cells)});
 }
 if(!candidates.length)throw Error(`${file.name}: no compatible parts table found. Use an overhaul checklist or a sales export with Material, Description, Equipment, Order Quantity and Comm./imp. code no.`);
 const preferred=candidates.filter(c=>c.name==='Parts for overhaul');if(candidates.length>1&&preferred.length!==1)throw Error(`${file.name}: multiple compatible parts sheets found. Keep one parts sheet per file.`);
 const {rows,headers,format}=preferred[0]||candidates[0];
 const at=(r,key)=>text(r.cells[headers.indexOf(headerKey(key))]);
 if(format==='sales'){
  const {parts,catalog_parts}=readSalesRows(rows,at,file);
  return workbookResult(file,digest,parts,catalog_parts);
 }
 let machine=machineFromFilename(file.name),category='';const parts=[],catalog_parts=[];
 for(const r of rows){
  const material=at(r,'Material number'),description=at(r,'English designation');
  if(!material){if(/^\d{3}\s+\S/.test(description))category=description;if(!machine&&description&&/^K[A-Z0-9]{5,}$/i.test(description))machine=description.toUpperCase();continue;}
  const order=at(r,'Order no.');if(order&&!description)throw Error(`${file.name} row ${r.row}: ordered part has no description.`);
  if(!machine)throw Error(`${file.name}: machine ID was not found. Include the K-machine ID in the filename.`);
  const parsed={machine,category:category||'Category not specified in source',material,designation:description,quantity:numeric(at(r,'Quantity')),recommended:numeric(at(r,'Spare parts recommendation')),ordered:numeric(at(r,'Spare parts ordered')),received:null,order_no:order,order_pos:at(r,'Order pos.'),status:'Not started',note:'',source_file:file.name,source_row:r.row};catalog_parts.push({...parsed,designation:description||'Description not provided'});if(order)parts.push(parsed);
 }
 return workbookResult(file,digest,parts,catalog_parts,machine);
}
export async function readSelectedFiles(files){const names=new Set(),hashes=new Set(),sources=[];
 for(const file of files){if(names.has(file.name.toLowerCase()))throw Error('A filename was selected twice.');names.add(file.name.toLowerCase());const result=await parseWorkbook(file);if(hashes.has(result.digest))throw Error('Two files contain identical data.');hashes.add(result.digest);sources.push(result);}
 return sources;
}
const escape=s=>String(s??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function crc32(bytes){let c=-1;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xedb88320:0);}return (c^-1)>>>0;}
function concat(parts){const output=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){output.set(p,i);i+=p.length;}return output;}
function zipStored(files){const encoder=new TextEncoder(),local=[],directory=[];let offset=0;
 for(const [name,text]of files){const filename=encoder.encode(name),data=text instanceof Uint8Array?text:encoder.encode(text),crc=crc32(data),a=new Uint8Array(30+filename.length),av=new DataView(a.buffer);av.setUint32(0,0x04034b50,true);av.setUint16(4,20,true);av.setUint32(14,crc,true);av.setUint32(18,data.length,true);av.setUint32(22,data.length,true);av.setUint16(26,filename.length,true);a.set(filename,30);local.push(a,data);const d=new Uint8Array(46+filename.length),dv=new DataView(d.buffer);dv.setUint32(0,0x02014b50,true);dv.setUint16(4,20,true);dv.setUint16(6,20,true);dv.setUint32(16,crc,true);dv.setUint32(20,data.length,true);dv.setUint32(24,data.length,true);dv.setUint16(28,filename.length,true);dv.setUint32(42,offset,true);d.set(filename,46);directory.push(d);offset+=a.length+data.length;}
 const cd=concat(directory),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,cd.length,true);ev.setUint32(16,offset,true);return concat([...local,cd,end]);
}
const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
export function buildWorkbookBytes(sheets){const files=[],ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',relNs='http://schemas.openxmlformats.org/package/2006/relationships';
 files.push(['[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`]);
 files.push(['_rels/.rels',`<Relationships xmlns="${relNs}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`]);
 files.push(['xl/workbook.xml',`<workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${escape(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames>${sheets.map((s,i)=>`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${escape(s.name.replaceAll("'","''"))}'!$1:$1</definedName>`).join('')}</definedNames></workbook>`]);
 files.push(['xl/_rels/workbook.xml.rels',`<Relationships xmlns="${relNs}">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="style" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`]);
 const xf=(font,fill,num=0)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="1" xfId="0" applyAlignment="1" applyFill="1" applyFont="1" applyNumberFormat="1"><alignment vertical="top" wrapText="1"/></xf>`;
 files.push(['xl/styles.xml',`<styleSheet xmlns="${ns}"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yy"/><numFmt numFmtId="165" formatCode="#,##0.###;[Red](#,##0.###);0"/><numFmt numFmtId="166" formatCode="dd/mm/yy hh:mm"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/><color rgb="FF243953"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font><font><u/><color rgb="FF2F51A3"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['2F51A3','F1F5FB','FFF1CF','E2F1E9','FBE4E6'].map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills><borders count="2"><border/><border><bottom style="hair"><color rgb="FFDCE4EF"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">${[xf(0,0),xf(1,2),xf(0,0,164),xf(0,3),xf(0,0,165),xf(0,4),xf(0,5),xf(0,6),xf(0,0,166),xf(2,0)].join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]);
 sheets.forEach((sheet,i)=>{const hyperlinks=[],rels=[],maxColumns=Math.max(...sheet.rows.map(r=>r.length)),last=col(maxColumns-1),freeze=sheet.freezeColumns||0;
  const rows=sheet.rows.map((row,r)=>{const header=r===0||sheet.headerRows?.includes(r);return `<row r="${r+1}"${header?' ht="32" customHeight="1"':sheet.rowHeights?.[r]?` ht="${sheet.rowHeights[r]}" customHeight="1"`:''}>${row.map((raw,c)=>{const object=raw&&typeof raw==='object'&&!(raw instanceof Date)?raw:null,value=object?object.value:raw,cell=col(c)+(r+1);let style=header?1:r%2?0:3;if(!header){if(value instanceof Date)style=object?.format==='datetime'?8:2;else if(typeof value==='number')style=4;else if(['Done','Resolved','Matched'].includes(value))style=6;else if(['Blocked','Critical','High','Short','Over'].includes(value))style=7;else if(['In progress','Investigating','Not recorded','Unknown expected'].includes(value))style=5;}
   if(object?.location){hyperlinks.push(`<hyperlink ref="${cell}" location="${escape(object.location)}"/>`);style=9;}else if(object?.url){const id='h'+(rels.length+1);rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escape(object.url)}" TargetMode="External"/>`);hyperlinks.push(`<hyperlink ref="${cell}" r:id="${id}"/>`);style=9;}
   if(value instanceof Date&&!Number.isNaN(value.valueOf()))return `<c r="${cell}" s="${style}"><v>${value.valueOf()/86400000+25569}</v></c>`;
   if(typeof value==='number'&&Number.isFinite(value))return `<c r="${cell}" s="${style}"><v>${value}</v></c>`;
   return `<c r="${cell}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${escape(value)}</t></is></c>`;}).join('')}</row>`;}).join('');
  files.push([`xl/worksheets/sheet${i+1}.xml`,`<worksheet xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${sheet.rows.length}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ${freeze?`xSplit="${freeze}" `:''}ySplit="1" topLeftCell="${col(freeze)}2" activePane="${freeze?'bottomRight':'bottomLeft'}" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="24"/><cols>${Array.from({length:maxColumns},(_,c)=>`<col min="${c+1}" max="${c+1}" width="${sheet.widths?.[c]||22}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${sheet.filter===false?'':`<autoFilter ref="A1:${last}${sheet.rows.length}"/>`}${hyperlinks.length?`<hyperlinks>${hyperlinks.join('')}</hyperlinks>`:''}<printOptions horizontalCentered="0"/><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`]);
  if(rels.length)files.push([`xl/worksheets/_rels/sheet${i+1}.xml.rels`,`<Relationships xmlns="${relNs}">${rels.join('')}</Relationships>`]);
 });addWorkbookImages(files,sheets);return zipStored(files);
}
export function downloadWorkbook(sheets,filename){const blob=new Blob([buildWorkbookBytes(sheets)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

export async function importCatalogue(api,projectId,sources){for(const source of sources){const parts=source.catalog_parts||source.parts||[];for(let n=0;n<parts.length;n+=500)await api(`projects/${projectId}/catalog`,{method:"POST",body:JSON.stringify({parts:parts.slice(n,n+500)})});}}
