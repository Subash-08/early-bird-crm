import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd(),out=path.join(root,'output/user-guide-review-extra'),req=createRequire(path.join(root,'package.json'));
const {MongoMemoryReplSet}=req('mongodb-memory-server');
const {chromium}=req('@playwright/test');
const load=f=>import(pathToFileURL(path.join(root,f)).href);
await mkdir(out,{recursive:true});
const repl=await MongoMemoryReplSet.create({replSet:{count:1}});
let server,browser,database;const result={screens:[],checks:[],errors:[]};
try{
 const org='isolated-user-guides',base='http://127.0.0.1:3191';
 Object.assign(process.env,{MONGODB_URI:repl.getUri(),MONGODB_DB_NAME:'isolated_user_guides',APP_ORG_ID:org,APP_ENV:'development',EMAIL_PROVIDER:'development',BETTER_AUTH_URL:base,BETTER_AUTH_SECRET:randomBytes(32).toString('hex')});
 database=await load('src/server/db.ts');await database.indexes();const db=await database.db();
 const {hashPassword}=await import(pathToFileURL(req.resolve('better-auth/crypto')).href);const password=randomBytes(20).toString('hex'),hashed=await hashPassword(password),now=new Date();
 for(const role of ['owner','sales','operations']){
  await db.collection('staff').insertOne({_id:role,authId:role,org,version:1,role,name:'Guide '+role,email:role+'@example.test',status:'active',capabilities:[]});
  await db.collection('user').insertOne({_id:role,name:'Guide '+role,email:role+'@example.test',emailVerified:true,createdAt:now,updatedAt:now});
  await db.collection('account').insertOne({_id:'account-'+role,userId:role,accountId:role,providerId:'credential',password:hashed,createdAt:now,updatedAt:now});
 }
 const {replaceDemoScenarioMatrix}=await load('scripts/demo-scenario-matrix.ts');await replaceDemoScenarioMatrix(org,{_id:'sales',name:'Guide sales'},{_id:'owner',name:'Guide owner'});
 const coordinated=await db.collection('bookings').findOne({org,operationsReleased:true,status:{$nin:['Cancelled','Cancellation pending refund','Trip completed']}});
 if(coordinated)await db.collection('bookings').updateOne({_id:coordinated._id},{$set:{operationsAssigneeIds:['operations']}});
 server=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'start','-p','3191','-H','127.0.0.1'],{cwd:root,env:process.env,windowsHide:true,stdio:'pipe'});
 let logs='';server.stderr.on('data',x=>logs=(logs+x).slice(-2000));server.stdout.on('data',x=>logs=(logs+x).slice(-2000));
 for(let i=0;i<75;i++){if(server.exitCode!==null)throw Error(logs);try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,350));}
 browser=await chromium.launch({channel:'chrome',headless:true});
 const record=(kind,id)=>'/'+kind+'/'+encodeURIComponent(id);
 const id=(scenario,kind)=>'demo:'+org+':matrix:'+scenario+':A:'+kind;
 for(const role of ['owner','sales','operations']){
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'}),page=await ctx.newPage();
  page.on('pageerror',e=>result.errors.push({role,message:e.message}));
  await page.goto(base);await page.getByLabel('Email',{exact:true}).fill(role+'@example.test');await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.locator('main.workspace section.content[aria-busy=false]').waitFor({timeout:25000});
  const identity=await(await ctx.request.get(base+'/api/crm?scope=shell')).json();result.checks.push({role,identity:identity.actor});
  const routes=role==='operations'?[]:['customers','enquiries','tasks',...(role==='owner'?['staff','package-templates']:[])];
  const detail=role==='operations'?[]:[record('bookings',id('15','booking')),record('bookings',id('13','booking')),record('settlements',id('19','booking'))];
  for(const route of [...routes.map(x=>'/'+x),...detail]){
   try{
    await page.goto(base+route);await page.locator('main.workspace section.content[aria-busy=false]').waitFor({timeout:20000});await page.waitForTimeout(650);
    const key=role+'-'+route.split('/').filter(Boolean).join('-').replaceAll(/[^a-zA-Z0-9_-]/g,'_');
    const snap=async(suffix='')=>{
     const body=await page.locator('main').innerText();const controls=await page.locator('main').locator('button,a,input,select,textarea').evaluateAll(es=>es.map(e=>({tag:e.tagName,text:(e.innerText||'').trim().slice(0,130),label:e.getAttribute('aria-label')||e.closest('label')?.innerText?.trim()||'',type:e.getAttribute('type'),href:e.getAttribute('href'),disabled:e.disabled,options:e.tagName==='SELECT'?[...e.options].map(o=>o.text):undefined})).filter(e=>e.text||e.label||e.tag==='INPUT'));
     result.screens.push({role,route,suffix,body,controls});await page.screenshot({path:path.join(out,key+suffix+'.png'),fullPage:true});
    };
    await snap();
    if(route.includes('/bookings/'))for(const tab of ['People & billing','Invoice','Payments','Documents','Trip']){
      const button=page.getByRole('navigation',{name:'Booking sections'}).getByRole('button',{name:tab,exact:true});if(await button.count()){await button.click();await page.waitForTimeout(550);await snap('-'+tab.replaceAll(/[^a-zA-Z]/g,''));if(tab==='Trip'){const create=page.getByRole('button',{name:'Create service voucher',exact:true});if(await create.count()){await create.click();await snap('-voucher-draft');}}}
    }
    if(route.includes('/settlements/')){await page.getByRole('button',{name:'Refunds',exact:true}).click();await snap('-refunds');}
    const openName={'/customers':'Add customer','/enquiries':'New enquiry','/tasks':'New task','/staff':'Invite team member','/package-templates':'New template'}[route];
    if(openName){const button=page.getByRole('button',{name:openName,exact:true});if(await button.count()){await button.click();await page.waitForTimeout(500);await snap('-form');}}
    console.log('SCREEN '+role+' '+route);
   }catch(e){result.errors.push({role,route,message:e.message.slice(0,500)});}
  }
  for(const path of ['/api/crm?scope=imports','/api/crm?resource=customer-search&q=Test','/api/reports?view=register&format=csv']){const r=await ctx.request.get(base+path);result.checks.push({role,path,status:r.status()});}
  await page.setViewportSize({width:390,height:844});await page.goto(base+'/dashboard');await page.waitForTimeout(750);await page.getByRole('navigation',{name:'Primary mobile navigation'}).waitFor();
  await page.screenshot({path:path.join(out,role+'-mobile.png'),fullPage:true});await page.getByRole('navigation',{name:'Primary mobile navigation'}).getByRole('button',{name:'More'}).click();result.screens.push({role,route:'mobile More',body:await page.getByRole('dialog',{name:'More navigation'}).innerText()});await page.screenshot({path:path.join(out,role+'-mobile-more.png'),fullPage:true});
  await ctx.close();
 }
}finally{await writeFile(path.join(out,'screen-inventory.json'),JSON.stringify(result,null,2));await browser?.close();server?.kill();if(database)await(await database.client()).close();try{await repl.stop()}catch(e){console.log('Temporary database cleanup warning: '+e.message)}}
console.log('Completed '+result.screens.length+' screen records; '+result.errors.length+' errors');
