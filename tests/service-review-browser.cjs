// Synthetic browser regression. Refuses every host except the disposable local preview.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.OVHW_PLAYWRIGHT||'playwright');
const origin='http://127.0.0.1:5194';
const passwords={team_lead:'service-review-lead-731',engineer:'service-review-engineer-428',customer:'service-review-customer-917'};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const results=[];
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const contexts=await Promise.all(Array.from({length:3},()=>browser.newContext({viewport:{width:1340,height:594}})));
 const [lead,engineer,customer]=contexts;
 const request=async(ctx,s,path,method='GET',data,expected=200)=>{const r=await ctx.request.fetch(origin+'/api/'+path,{method,data,headers:{Origin:origin,...(s?{'X-CSRF-Token':s.csrf}:{})}});const b=await r.json();assert.equal(r.status(),expected,path+': '+JSON.stringify(b));return b;};
 const meta=await request(lead,null,'meta');if(!meta.configured)await request(lead,null,'setup','POST',{setup_token:'line6-synthetic-test-bootstrap',passwords});
 const l=await request(lead,null,'login','POST',{role:'team_lead',name:'admin',password:passwords.team_lead});
 const tag='Service review '+Date.now();
 const base={machine:'K991234',category:'001 QA',material:'000091',designation:'QA replacement seal',quantity:2,recommended:2,ordered:2,order_no:'QA-ORDER',order_pos:'000010'};
 const site=await request(lead,l,'sites','POST',{name:tag+' site'},201);
 const project=await request(lead,l,'projects','POST',{name:tag,site_id:site.id,start:today,end:today,parts:[base,{...base,material:'000092',designation:'QA unrecorded seal',order_pos:'000020'},{...base,machine:'K991235',material:'000093',order_pos:'000030'}]},201);
 const root='projects/'+project.id;
 const engineerName='QA Engineer '+Date.now(),recipientName='QA Receiver '+Date.now();
 for(const name of [engineerName,recipientName])await request(lead,l,'engineers','POST',{name,all_projects:false,projects:[project.id],all_machines:false,machines:[base.machine]},201);
 const e=await request(engineer,null,'login','POST',{role:'engineer',name:engineerName,password:passwords.engineer});
 const full=await request(lead,l,root);
 await request(lead,l,root+'/settings','PUT',{version:full.project.revision,customer_visible:true});
 const c=await request(customer,null,'login','POST',{role:'customer',name:'QA customer',password:passwords.customer});
 const p=full.parts.find(x=>x.material===base.material);
 await request(engineer,e,root+'/parts/'+p.id,'PUT',{version:p.version,status:'Blocked',replaced:0,replacement_reason:'Partial replacement / work pending',replacement_comment:'Waiting for an inspected seal',note:'PRIVATE SERVICE REVIEW'});
 const privateText='PRIVATE ENGINEERING DETAILS '+Date.now();
 const created=await request(engineer,e,root+'/issues','POST',{part_id:p.id,type:'Damaged',severity:'High',severity_reason:'Cannot continue before inspection',status:'Open',details:privateText});
 const pages=await Promise.all(contexts.map(x=>x.newPage()));const [lp,ep,cp]=pages;const errors=[];pages.forEach(p=>p.on('pageerror',err=>errors.push(err.message)));
 const open=async(page,view)=>{await page.goto(origin+'/?visit='+project.id+'&view='+view);await page.locator('main h1').waitFor();};
 await open(lp,'dashboard');await lp.getByText('Parts marked Done',{exact:true}).waitFor();await lp.getByText(/not recorded.*below plan.*above plan/).waitFor();results.push('Dashboard distinguishes missing entries, status and activity progress');
 await open(ep,'onsite');await ep.getByRole('heading',{name:'My Actions',exact:true}).waitFor();await ep.locator('.onsite-current-action').waitFor();const actionPosition=await ep.locator('.onsite-current-action').boundingBox();assert(actionPosition.y+actionPosition.height<=594,'Next action and its button must fit the first laptop viewport');await ep.screenshot({path:'.sites-runtime/service-review/engineer-laptop.png'});results.push('Engineer next action is visible in the first laptop viewport');
 assert.notEqual(await ep.locator('.sync').evaluate(x=>getComputedStyle(x).display),'none');results.push('Visible connection/sync state');
 await open(lp,'notifications');await lp.getByRole('button').filter({hasText:tag}).first().click();const dialog=lp.getByRole('dialog',{name:'Update part issue'});await dialog.getByLabel('Issue review decision').selectOption('Approved');await dialog.getByRole('checkbox').first().check();await dialog.getByLabel('Customer-facing summary').fill('Customer: inspect and provide replacement seal');await dialog.getByLabel('Follow-up owner').fill('Service team');await dialog.getByLabel('Follow-up due date').fill(today);await dialog.getByLabel('Next action').fill('Provide inspected replacement seal');await dialog.getByRole('button',{name:'Save issue',exact:true}).click();await dialog.waitFor({state:'hidden'});results.push('Engineer issue reviewed and explicitly published by Lead');
 await open(cp,'issues');assert(!(await cp.locator('main').innerText()).includes(privateText));await cp.getByText('Customer: inspect and provide replacement seal',{exact:true}).waitFor();results.push('Customer receives published instruction without internal detail');
 for(const [index,page] of pages.entries()){for(const width of [1340,1024,390]){await page.setViewportSize({width,height:width===390?844:768});await open(page,'checklist');await page.locator('.parts-table').waitFor();const fit=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));assert(fit.scroll<=fit.width+1,JSON.stringify(fit));}await page.locator('.language-switch select').selectOption('th');await page.waitForFunction(()=>document.documentElement.lang==='th');assert.notEqual(await page.locator('.sync').evaluate(x=>getComputedStyle(x).display),'none');await page.locator('.language-switch select').selectOption('en');results.push(['Lead','Engineer','Customer'][index]+' checklist EN/TH at 1340/1024/390');}
 await lp.getByRole('button',{name:'Print / Save PDF',exact:true}).click();await lp.getByRole('dialog',{name:'Report period'}).waitFor();assert.equal(await lp.getByText('Verified historical state',{exact:true}).count(),0);await lp.getByRole('button',{name:'Close dialog'}).click();results.push('Latest report does not claim a historical-day snapshot');
 let failRead=true;await lp.route('**/api/projects',route=>{if(failRead){failRead=false;return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Synthetic temporary read failure'})});}return route.continue();});await lp.reload();await lp.getByRole('button',{name:'Retry loading workspace',exact:true}).click();await lp.waitForFunction(()=>!document.querySelector('main [role=alert]'));await lp.unroute('**/api/projects');results.push('Temporary read failure has visible retry and recovers without writes');
 await open(lp,'onsite');await lp.locator('.onsite-queue-body button').first().click();await lp.getByLabel('Route this work').selectOption('handoff');const owner=lp.getByLabel('Engineer username',{exact:true});assert.equal(await owner.evaluate(x=>x.tagName),'SELECT');await owner.selectOption(recipientName.toLowerCase());await owner.focus();await lp.keyboard.press('Tab');assert(await lp.getByLabel('Follow-up due date').evaluate(x=>x===document.activeElement),'Keyboard reaches the due date after recipient');results.push('Recipient selector supports keyboard continuation');await lp.getByLabel('Follow-up due date').fill(today);await lp.getByLabel('Internal next action',{exact:true}).fill('Inspect this seal and continue the same linked record.');await lp.getByRole('button',{name:'Send shift handover',exact:true}).click();await lp.getByText('Saved to the shared workspace.',{exact:true}).waitFor();results.push('Scoped engineer chooser sends handover with explicit action');
 await open(cp,'onsite');const customerText=await cp.locator('main').innerText();assert(!customerText.includes(privateText));assert(!customerText.includes(recipientName));results.push('Internal handover recipient remains private to Customer');
 assert.deepEqual(errors,[]);
 fs.writeFileSync('.sites-runtime/service-review/browser-results.json',JSON.stringify({executedAt:new Date().toISOString(),origin,productionWrites:0,fieldParticipants:0,project:project.id,checks:results,errors},null,2));console.log('PASS service browser: '+results.length+' checks; '+results.join('; '));
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
