// Run only against a disposable Wrangler --local database on port 5194.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.OVHW_PLAYWRIGHT || 'playwright');
const origin = 'http://127.0.0.1:5194';
const preview = 'http://127.0.0.1:5182/line6-full';
const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const title = 'Synthetic handoff QA '+Date.now();
const siteTitle = title+' site';
const privateText = 'QA PRIVATE ISSUE DO NOT PUBLISH';
const sharedText = 'Replacement is pending inspection';
const credentials = {team_lead:'fixture-lead-093',engineer:'fixture-engineer-582',customer:'fixture-customer-427'};
const roleName = {team_lead:'admin',engineer:'Fixture Engineer',customer:'Fixture Customer'};

async function api(context, session, path, method='GET', data, expected=200) {
  const response = await context.request.fetch(origin+'/api/'+path,{
    method, data, headers:{Origin:origin,...(session?.csrf?{'X-CSRF-Token':session.csrf}:{})}
  });
  const body = await response.json();
  assert.equal(response.status(),expected,path+' · '+body.error);
  return body;
}
async function login(context,role) {
  return api(context,null,'login','POST',{role,name:roleName[role],password:credentials[role]});
}
async function openProject(context) {
  const page=await context.newPage();
  page.setDefaultTimeout(9000);
  await page.goto(origin);
  await page.getByRole('button',{name:'Sites',exact:true}).click();
  await page.locator('.site-card').filter({hasText:siteTitle}).click();
  await page.getByRole('button',{name:new RegExp(title)}).first().click();
  await page.getByRole('button',{name:/Replacement checklist|Parts & replacements/}).waitFor();
  return page;
}
async function fit(page,width,height) {
  await page.setViewportSize({width,height});
  const dimensions=await page.locator('.parts-table').evaluate(table=>({
    page:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,
    content:table.parentElement.scrollWidth,container:table.parentElement.clientWidth
  }));
  assert(dimensions.page<=dimensions.viewport+1&&dimensions.content<=dimensions.container+1,JSON.stringify(dimensions));
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  const [lead,engineer,customer,unassigned]=await Promise.all(Array.from({length:4},()=>browser.newContext({viewport:{width:1340,height:594}})));
  const meta=await api(lead,null,'meta');
  if(!meta.configured) await api(lead,null,'setup','POST',{setup_token:'line6-synthetic-test-bootstrap',passwords:credentials});
  const l=await login(lead,'team_lead');
  const registered=await api(lead,l,'engineers');
  if(!JSON.stringify(registered).includes(roleName.engineer)) await api(lead,l,'engineers','POST',{name:roleName.engineer},201);
  const [e,c]=await Promise.all([login(engineer,'engineer'),login(customer,'customer')]);
  const basePart={machine:'K991234',category:'001 QA',material:'000091',designation:'Synthetic QA seal A',quantity:1,recommended:1,ordered:1,order_no:'QA-ORDER',order_pos:'000010'};
  const site=await api(lead,l,'sites','POST',{name:siteTitle},201);
  const {id}=await api(lead,l,'projects','POST',{name:title,site_id:site.id,start:today,end:today,parts:[basePart,{...basePart,material:'000092',designation:'Synthetic QA seal B',order_pos:'000020'}]},201);
  const root='projects/'+id;
  const initial=await api(lead,l,root);
  const first=initial.parts.find(p=>p.material==='000091');
  await api(customer,c,root,'GET',undefined,404);
  await api(lead,l,root+'/settings','PUT',{version:initial.project.revision,customer_visible:true});
  const work=await api(engineer,e,root+'/work/tasks','POST',{machine:basePart.machine,title:'QA planned task',start_date:today,planned_days:1},201);
  await api(engineer,e,root+'/work/tasks/'+work.id+'/progress','POST',{version:1,progress:25,date:today});
  await api(engineer,e,root+'/parts/'+first.id,'PUT',{version:first.version,replaced:0,status:'Done'},400);
  const engineerPage=await openProject(engineer);
  await engineerPage.getByRole('button',{name:'Replacement checklist'}).click();
  await engineerPage.locator('.parts-table tbody tr').first().waitFor();
  const search=engineerPage.getByPlaceholder('Material, description, order no. or position…');
  await search.fill('QA-ORDER');
  await engineerPage.waitForResponse(r=>r.url().includes('search=QA-ORDER')&&r.ok());
  for(const width of [1340,1024,390]) await fit(engineerPage,width,width===1340?594:768);
  await engineerPage.setViewportSize({width:1340,height:594});
  const row=engineerPage.locator('.parts-table tbody tr').filter({hasText:'Synthetic QA seal A'});
  await row.getByRole('button',{name:'Edit part'}).click();
  const part=engineerPage.getByRole('dialog',{name:'Update part'});
  await part.getByLabel('Qty replaced').fill('0');
  await part.getByLabel('Qty replaced').press('Tab');
  const reason=engineerPage.getByRole('dialog',{name:'Required replacement explanation'});
  await reason.waitFor();
  {
    await reason.getByRole('combobox').selectOption('Other');
    await reason.getByLabel('Additional explanation').fill('QA fixture part unavailable');
    await reason.getByRole('button',{name:'Continue'}).click();
  }
  await part.getByLabel('Task status').selectOption('Done');
  await part.getByRole('button',{name:/Save & next/i}).click();
  await part.locator('input[value="000092"]').waitFor();
  await engineerPage.keyboard.press('Escape');
  assert.equal(await search.inputValue(),'QA-ORDER');
  await engineerPage.waitForFunction(()=>document.activeElement?.closest('tr')?.textContent?.includes('Synthetic QA seal B'));
  await engineerPage.waitForFunction(async({url})=>(await (await fetch(url)).json()).part.replaced===0,{url:'/api/'+root+'/parts/'+first.id});
  console.log('PASS fixture zero, invalid variance rejected, Save & Next, filter and responsive checklist');
  await row.getByRole('button',{name:'Edit part'}).click();
  await part.getByRole('button',{name:'Report a part issue'}).click();
  let issueForm=engineerPage.getByRole('dialog',{name:'Report a part issue'});
  await issueForm.getByLabel('Reason for severity ranking').fill('QA fixture only');
  await issueForm.getByLabel('Internal details').fill(privateText);
  await issueForm.getByRole('button',{name:'Save issue'}).click();
  await issueForm.waitFor({state:'hidden'});
  const pending=(await api(lead,l,'notifications')).items.find(item=>item.project_id===id);
  assert.equal(pending.material,basePart.material);
  const reportPath=root+'/report?mode=daily&start='+today;
  assert.equal((await api(customer,c,reportPath)).issues.length,0);
  await api(unassigned,null,reportPath,'GET',undefined,401);
  const leadPage=await openProject(lead);
  await leadPage.getByRole('button',{name:/Issue approvals/}).click();
  const submission=leadPage.getByRole('button',{name:new RegExp(title)});
  assert.match(await submission.innerText(),/K991234.*000091.*000010/s);
  await submission.click();
  issueForm=leadPage.getByRole('dialog',{name:'Update part issue'});
  await issueForm.getByLabel('Issue review decision').selectOption('Approved');
  await issueForm.getByRole('checkbox').first().check();
  await issueForm.getByLabel('Customer-facing summary').fill(sharedText);
  await issueForm.getByLabel('Follow-up owner').fill('Fixture coordinator');
  await issueForm.getByLabel('Follow-up due date').fill(today);
  await issueForm.getByLabel('Next action').fill('Confirm replacement stock');
  await issueForm.getByRole('button',{name:'Save issue'}).click();
  await issueForm.waitFor({state:'hidden'});
  await leadPage.locator('.issue-card').filter({hasText:sharedText}).getByRole('button',{name:'Open checklist part'}).click();
  await leadPage.getByRole('dialog',{name:'Update part'}).locator('input[value="000091"]').waitFor();
  await leadPage.keyboard.press('Escape');
  const daily=await api(customer,c,reportPath);
  const live=await api(customer,c,root+'/work?date='+today);
  assert.equal(daily.tasks[0].planned,live.tasks[0].metrics.plannedPercent);
  assert.equal(daily.tasks[0].progress,live.tasks[0].metrics.actualPercent);
  assert.equal(daily.issues[0].part.order_pos,basePart.order_pos);
  assert.equal(daily.issues[0].follow_up.action,'Confirm replacement stock');
  assert(!JSON.stringify(daily).includes(privateText));
  const customerPage=await openProject(customer);
  await customerPage.getByRole('button',{name:'Print / Save PDF'}).click();
  await customerPage.getByLabel('Report scope').selectOption('daily');
  const popupPromise=customerPage.waitForEvent('popup');
  await customerPage.getByRole('button',{name:'Create report'}).click();
  const popup=await popupPromise;
  await popup.getByRole('heading',{name:'Daily Progress Report',exact:true}).waitFor();
  const body=await popup.locator('main').innerText();
  for(const term of [basePart.machine, basePart.material, basePart.order_pos, sharedText, 'Fixture coordinator','Confirm replacement stock','100%','25%']) assert(body.includes(term),term);
  assert(!body.includes(privateText));
  if(process.env.OVHW_QA_PDF) await popup.pdf({path:process.env.OVHW_QA_PDF,printBackground:true,preferCSSPageSize:true});
  console.log('PASS Engineer → Team Lead → Customer; matching plan and actual; private notes absent; browser print report');
  const livePage=await (await browser.newContext({viewport:{width:390,height:844}})).newPage();
  await livePage.goto(preview+'/customer');
  const direct=livePage.getByRole('button',{name:'Open daily progress report'});
  await direct.click();
  await livePage.getByRole('dialog',{name:'Report period'}).waitFor();
  assert.equal(await livePage.getByLabel('Report scope').inputValue(),'daily');
  await livePage.getByRole('button',{name:'Close dialog'}).click();
  await livePage.locator('.language-switch select').selectOption('th');
  await livePage.getByRole('button',{name:'เปิดรายงานความคืบหน้ารายวัน'}).waitFor();
  console.log('PASS active Local Customer opens Daily report directly and switches to Thai');
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
