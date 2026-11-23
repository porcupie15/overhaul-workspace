import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';

export async function renderCustomerPdf(html,mode,projectName,signal){
 const portrait=mode==='daily';
 const width=portrait?710:1010;
 const frame=document.createElement('iframe');
 frame.title='Customer report preview';
 frame.setAttribute('aria-hidden','true');
 frame.setAttribute('sandbox','allow-same-origin');
 Object.assign(frame.style,{position:'fixed',left:'-12000px',top:'0',width:width+'px',height:'800px',border:'0'});
 try{
  await new Promise((resolve,reject)=>{
   frame.onload=resolve;
   frame.onerror=()=>reject(Error('Could not load the customer report.'));
   frame.srcdoc=html;
   document.body.append(frame);
  });
  signal?.throwIfAborted();
  const doc=frame.contentDocument;
  const sheet=doc?.querySelector('main.sheet');
  if(!sheet)throw Error('Could not find the customer report.');
  doc.querySelector('.toolbar')?.remove();
  sheet.style.padding='0';
  await Promise.all([doc.fonts.ready,...Array.from(doc.images,image=>image.decode().catch(()=>{}))]);
  signal?.throwIfAborted();
  const pdf=new jsPDF({orientation:portrait?'portrait':'landscape',unit:'mm',format:'a4',compress:true});
  const margin=12,pageWidth=pdf.internal.pageSize.getWidth()-2*margin,pageHeight=pdf.internal.pageSize.getHeight()-2*margin;
  const bounds=sheet.getBoundingClientRect();
  const pagePixels=Math.floor(pageHeight*bounds.width/pageWidth);
  const total=Math.ceil(bounds.height);
  const cuts=Array.from(sheet.querySelectorAll('h2,h3,tr,p,figure'),element=>Math.floor(element.getBoundingClientRect().top-bounds.top))
   .filter(value=>value>0).sort((a,b)=>a-b);
  for(let y=0;y<total;){
   signal?.throwIfAborted();
   const limit=Math.min(y+pagePixels,total);
   const next=limit===total?total:cuts.findLast(cut=>cut<=limit&&cut>=y+pagePixels*.63)??limit;
   const height=next-y;
   const canvas=await html2canvas(sheet,{backgroundColor:'#fff',scale:1.5,width:bounds.width,height,y,logging:false,removeContainer:true});
   signal?.throwIfAborted();
   if(y)pdf.addPage();
   pdf.addImage(canvas.toDataURL('image/jpeg',.9),'JPEG',margin,margin,pageWidth,height*pageWidth/bounds.width);
   canvas.width=0;canvas.height=0;
   y=next;
  }
  for(let page=1;page<=pdf.getNumberOfPages();page++){
   pdf.setPage(page);
   pdf.setFontSize(8);
   pdf.setTextColor(81,104,132);
   pdf.text(page+' / '+pdf.getNumberOfPages(),pageWidth+margin,pageHeight+margin+5,{align:'right'});
  }
  const filename='Overhaul - '+projectName.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,90)+'.pdf';
  return new File([pdf.output('blob')],filename,{type:'application/pdf'});
 }finally{frame.remove();}
}

export async function downloadCustomerDraft(file,subject){
 const boundary='overhaul-'+crypto.randomUUID();
 const bytes=new Uint8Array(await file.arrayBuffer());
 let attachment='';
 // Each 57-byte block produces one standard 76-character MIME line.
 for(let offset=0;offset<bytes.length;offset+=57)attachment+=btoa(String.fromCharCode(...bytes.subarray(offset,offset+57)))+'\r\n';
 const encodedSubject=[];
 let chunk='';
 const encoder=new TextEncoder();
 const add=value=>encodedSubject.push('=?UTF-8?B?'+btoa(String.fromCharCode(...encoder.encode(value)))+'?=');
 for(const char of subject.replace(/[\r\n]/g,' ')){
  if(encoder.encode(chunk+char).length>42){add(chunk);chunk='';}
  chunk+=char;
 }
 if(chunk)add(chunk);
 const name=encodeURIComponent(file.name).replace(/['()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase());
 const draft=[
  'Subject: '+encodedSubject.join('\r\n '),'X-Unsent: 1','MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"','',
  '--'+boundary,'Content-Type: text/plain; charset=utf-8','','Please find the customer overhaul report attached.','',
  '--'+boundary,'Content-Type: application/pdf','Content-Disposition: attachment; filename="Overhaul-customer-report.pdf"; filename*=UTF-8\'\''+name,
  'Content-Transfer-Encoding: base64','',attachment+'--'+boundary+'--',''
 ].join('\r\n');
 downloadFile(new File([draft],'Overhaul-customer-report.eml',{type:'message/rfc822'}));
}

export function downloadFile(file){
 const url=URL.createObjectURL(file);
 const link=document.createElement('a');
 link.href=url;link.download=file.name;
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}

