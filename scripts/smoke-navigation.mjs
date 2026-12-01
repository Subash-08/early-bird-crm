import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";
import path from "node:path";
const root=process.cwd(), port=3189, base="http://127.0.0.1:"+port, org="isolated-navigation-audit";
const load=(file)=>import(pathToFileURL(path.join(root,file)).href);
const req=createRequire(path.join(root,"package.json"));
const { MongoMemoryReplSet }=req("mongodb-memory-server");
const { chromium, expect }=req("@playwright/test");
async function main(){
 const replica=await MongoMemoryReplSet.create({replSet:{count:1}});
 let server,browser,db;
 try {
  Object.assign(process.env,{MONGODB_URI:replica.getUri(),MONGODB_DB_NAME:"isolated_nav_audit",APP_ORG_ID:org,APP_ENV:"development",EMAIL_PROVIDER:"development",BETTER_AUTH_URL:base,BETTER_AUTH_SECRET:randomBytes(32).toString("hex")});
  const password=randomBytes(20).toString("hex");
  const { hashPassword }=await import(pathToFileURL(req.resolve("better-auth/crypto")).href);
  const hashed=await hashPassword(password);
  db=await load("src/server/db.ts");
  await db.indexes();
  const d=await db.db(), date=new Date(), stamp=date.toISOString();
  for(const role of ["owner","sales"]){
    const name="Navigation Audit "+role,email=role+"@example.test";
    await d.collection("staff").insertOne({_id:role,authId:role,org,version:1,name,email,status:"active",role,capabilities:[]});
    await d.collection("user").insertOne({_id:role,email,name,emailVerified:true,createdAt:date,updatedAt:date});
    await d.collection("account").insertOne({_id:"acct-"+role,userId:role,accountId:role,providerId:"credential",password:hashed,createdAt:date,updatedAt:date});
  }
  const {replaceDemoScenarioMatrix}=await load("scripts/demo-scenario-matrix.ts");
  await replaceDemoScenarioMatrix(org, {_id:"sales",name:"Audit sales"},{_id:"owner",name:"Audit owner"});
  const bookingId="demo:"+org+":matrix:15:A:booking";
  await d.collection("bookings").updateOne({org,_id:bookingId},{$set:{status:"Cancellation pending refund",updatedAt:stamp}});
  await d.collection("notifications").insertOne({_id:"cancellation-refund-reopened:audit",org,version:1,recipient:"owner",title:"Audit refund reopened",recordId:bookingId,read:false,createdAt:new Date().toISOString()});
  server=spawn(process.execPath,[path.join(root,"node_modules/next/dist/bin/next"),"start","-p",String(port),"-H","127.0.0.1"],{cwd:root,env:process.env,windowsHide:true,stdio:"pipe"});
  let logs="";
  server.stdout.on("data",x=>{logs=(logs+x).slice(-2200)});
  server.stderr.on("data",x=>{logs=(logs+x).slice(-2200)});
  for(let i=0;i<60;i++){if(server.exitCode!==null)throw Error(logs);try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,350));}
  browser=await chromium.launch({channel:"chrome",headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:"block"});
  const page=await context.newPage();
  await page.goto(base);
  await page.getByLabel("Email",{exact:true}).fill("owner@example.test");
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Refunds to finish"})).toBeVisible({timeout:20000});
  await page.getByRole("button",{name:"Audit refund reopened"}).click();
  await expect(page).toHaveURL(/settlements.*tab=refunds/);
  await expect(page.getByRole("heading",{name:"Customer refunds"})).toBeVisible();
  console.log("PASS mobile refund alert opens exact booking and Refunds tab");
  const ref = encodeURIComponent(bookingId);
  await page.goto(base+"/settlements/"+ref);
  await page.getByRole("heading",{name:"Munnar and Alleppey",exact:true}).waitFor({timeout:12000});
  await page.evaluate(()=>window.history.pushState(null,"",window.location.pathname+"?tab=refunds"));
  await expect(page.getByRole("heading",{name:"Customer refunds"})).toBeVisible();
  console.log("PASS same-booking deep link changes current tab");
  const enquiryPath="/enquiries/"+encodeURIComponent("demo:"+org+":matrix:02:A:enquiry");
  const quotePath="/quotations/"+encodeURIComponent("demo:"+org+":matrix:02:A:quote");
  const cases=[{name:"enquiry",href:enquiryPath,list:"Enquiries",field:"Destination or place"},{name:"quote",href:quotePath,list:"Quotations",field:"Quotation title"}];
  for(const {name,href,list,field} of cases){
    await page.goto(base+"/"+list.toLowerCase());
    await page.locator("main.workspace section.content[aria-busy=false]").waitFor({timeout:18000});
    const listPath=new URL(page.url()).pathname;
    await page.locator("main.workspace h1").click(); await page.evaluate(h=>window.history.pushState(null,"",h),href);
    if(name==="quote") await page.getByRole("button",{name:"Edit Quotation title",exact:true}).click(); const input=name === "quote" ? page.locator(".quote-inline-input") : page.getByLabel(field,{exact:true});
    if(name==="quote"&&!(await input.count())){
      const edit=page.getByRole("button",{name:/^Edit$/});
      if(await edit.count())await edit.click();
    }
    await expect(input).toBeVisible({timeout:12000});
    const value="Unsaved "+name+" draft";
    await input.fill(value); await page.waitForTimeout(200);
    const dismissed=page.waitForEvent("dialog",{timeout:10000});
    const backward=page.goBack({waitUntil:"commit", timeout:1000}).catch(()=>null);
    const reject=await dismissed;
    if(!reject.message().includes("Discard unsaved changes"))throw Error("Unexpected dialog "+reject.message());
    await reject.dismiss();
    await backward;
    await expect(page).toHaveURL(base+href);
    await expect(input).toHaveValue(value);
    const accepted=page.waitForEvent("dialog",{timeout:10000});
    const second=page.goBack({waitUntil:"commit", timeout:1000}).catch(()=>null);
    await (await accepted).accept();
    await second;
    await expect(page).toHaveURL(base+listPath);
    console.log("PASS "+name+" browser Back keeps edited values when declined and leaves when confirmed");
  }
  await context.close();
 }finally{await browser?.close();server?.kill();if(db)await(await db.client()).close();try { await replica.stop(); } catch (cleanupError) { console.warn("Temporary database cleanup", cleanupError.message); }}
}
main().catch(e=>{console.error(e);process.exitCode=1;});








