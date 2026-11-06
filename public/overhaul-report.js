// Consume this tab's one-time report payload. No project data lives at this public URL.
const html=sessionStorage.getItem('overhaul-print-report');
sessionStorage.removeItem('overhaul-print-report');
if(html){
 document.documentElement.innerHTML=html;
 const button=document.getElementById('print-report');
 button?.addEventListener('click',async()=>{
  button.disabled=true;
  try{await Promise.all(Array.from(document.images).map(img=>img.decode().catch(()=>{})));window.print();}
  finally{button.disabled=false;}
 });
}
