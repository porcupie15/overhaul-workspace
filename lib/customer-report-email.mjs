import {check} from './domain.mjs';

export function customerEmailEnabled(env){
 return Boolean(env.RESEND_API_KEY?.trim()&&env.REPORT_EMAIL_FROM?.trim());
}

const message='Your Overhaul Workspace report is attached. Open the file in a browser to read it without signing in.';
const subject=projectName=>'Overhaul report — '+projectName.replace(/[\r\n]/g,' ');
const base64=value=>Buffer.from(value,'utf8').toString('base64');

function validateRecipient(to,confirm){
 check(typeof to==='string'&&to.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(to),'Enter one customer email address.');
 check(confirm===true,'Confirm the recipient is authorized to receive this report.');
}

function reportAttachment(html){
 const bytes=new TextEncoder().encode(html);
 check(bytes.length<=2_000_000,'This report is too large for email. Open the customer copy and save a PDF.',413);
 return Buffer.from(bytes).toString('base64');
}

export function customerReportDraft({to,confirm,projectName,html}){
 validateRecipient(to,confirm);
 const boundary='overhaul-'+crypto.randomUUID(),attachment=reportAttachment(html).match(/.{1,76}/g).join('\r\n');
 const encodedSubject=Array.from(subject(projectName)).reduce((chunks,char)=>{
  const last=chunks.at(-1);
  if(!last||Buffer.byteLength(last+char)>40)chunks.push(char);
  else chunks[chunks.length-1]=last+char;
  return chunks;
 },[]).map(chunk=>'=?UTF-8?B?'+base64(chunk)+'?=').join('\r\n ');
 return {filename:'overhaul-customer-report.eml',content:[
  'To: '+to,'Subject: '+encodedSubject,'X-Unsent: 1','MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"','',
  '--'+boundary,'Content-Type: text/plain; charset=utf-8','',message,'',
  '--'+boundary,'Content-Type: text/html; charset=utf-8; name="overhaul-customer-report.html"',
  'Content-Disposition: attachment; filename="overhaul-customer-report.html"','Content-Transfer-Encoding: base64','',attachment,'--'+boundary+'--',''
 ].join('\r\n')};
}

export async function sendCustomerReport(env,{to,requestId,confirm,projectName,html}){
 check(customerEmailEnabled(env),'Direct email is not configured. Open the customer copy to save a PDF and attach it from your email app.',503);
 validateRecipient(to,confirm);
 check(typeof requestId==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId),'Open the report again before sending.');
 const attachment=reportAttachment(html);
 let response;
 try{
  response=await fetch('https://api.resend.com/emails',{
   method:'POST',signal:AbortSignal.timeout(12000),
   headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'overhaul-report/'+requestId},
   body:JSON.stringify({from:env.REPORT_EMAIL_FROM,to:[to],subject:subject(projectName),
    text:message,
    attachments:[{filename:'overhaul-customer-report.html',content:attachment,content_type:'text/html'}]})
  });
 }catch{check(false,'The email provider did not confirm receipt. Verify delivery before sending again.',502);}
 check(response.ok,response.status===429?'The email provider is busy. Try again later.':'The email provider rejected the request. Check the email configuration or use the customer copy.',502);
 const result=await response.json().catch(()=>null);
 check(typeof result?.id==='string','The email provider did not confirm receipt. Verify delivery before sending again.',502);
 return result.id;
}

