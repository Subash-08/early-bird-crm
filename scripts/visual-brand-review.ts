/** Read-only visual harness. API reads are supplied in an isolated browser; no login or write actions. */
import { canOpenWorkspace } from "../src/lib/workspace-access";
import { chromium } from "@playwright/test";
import { mkdir,writeFile } from "node:fs/promises";
import { client,collection,org } from "../src/server/db";
import { snapshot,customerDetail,enquiryActivity } from "../src/server/crm";
import { enquiryQuoteWorkspace,packageTemplateWorkspace } from "../src/server/quotes";
import { bookingPaymentRegister } from "../src/server/booking-payments";
import { attendanceOverview } from "../src/server/attendance";
import { customerRegister } from "../src/server/customer-register";
import { reportData } from "../src/server/reports";
import { settlementView } from "../src/server/settlements";

async function main(){
 const role=(process.argv.find(value=>value.startsWith("--role="))?.split("=")[1]||"owner") as "owner"|"sales"|"operations";
 const owner=await(await collection("staff")).findOne({org:org(),role,status:"active"});
 if(!owner)throw new Error("Owner required for read-only visual review.");
 const actor:any={id:owner._id,authId:owner.authId||owner._id,org:org(),role,name:owner.name,capabilities:owner.capabilities||[]};
 const browser=await chromium.launch({channel:"chrome",headless:true});
 const context=await browser.newContext({serviceWorkers:"block"});
 const page=await context.newPage();const errors:string[]=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.route("**/api/**",async route=>{
  const url=new URL(route.request().url()),p=url.searchParams;
  if(route.request().method()!=="GET")return route.fulfill({status:403,json:{error:"Visual review does not save changes."}});
  try{
   let data:any;
   if(url.pathname==="/api/crm"){
    const id=p.get("id")||"",resource=p.get("resource");
    if(resource==="customer-detail")data=await customerDetail(actor,id);
    else if(resource==="enquiry-quote")data=await enquiryQuoteWorkspace(actor,id);
    else if(resource==="enquiry-activity")data=await enquiryActivity(actor,id);
    else if(resource==="package-templates")data=await packageTemplateWorkspace(actor,id,1,"");
    else data=await snapshot(actor,(p.get("scope")||"dashboard") as any,{recordId:p.get("recordId")||"",page:1,pageSize:20});
   }else if(url.pathname==="/api/booking-payments")data=await bookingPaymentRegister(actor,p);
   else if(url.pathname==="/api/attendance")data=await attendanceOverview(actor);
   else if(url.pathname==="/api/reports")data=p.get("view")==="register"?await customerRegister(actor,Object.fromEntries(p)):await reportData(actor,Object.fromEntries(p));
   else if(url.pathname.startsWith("/api/settlements/"))data=await settlementView(actor,decodeURIComponent(url.pathname.split("/").pop()!));
   else return route.fulfill({status:404,json:{error:"Preview resource not supplied."}});
   await route.fulfill({json:data});
  }catch(error){await route.fulfill({status:400,json:{error:error instanceof Error?error.message:"Preview unavailable"}});}
 });
 const output=process.argv.includes("--details")?"tmp/brand-review-details":role==="owner"?"tmp/brand-review":"tmp/brand-review-"+role;await mkdir(output,{recursive:true});
 const checks:any[]=[];
 let sections=["dashboard","enquiries","customers","quotations","bookings","operations","settlements","payments","tasks","attendance","notifications","staff","imports","invoice-settings","package-templates","reports"];
 if(process.argv.includes("--details")){
  const quote=await(await collection("quotes")).findOne({org:org(),quoteNumber:"EB-Q-TEST-03A"});
  if(quote)sections=["quotations/"+encodeURIComponent(quote._id),"enquiries/"+encodeURIComponent(quote.enquiryId),"customers/"+encodeURIComponent(quote.customerId)];
 }
 for(const width of (process.argv.find(v=>v.startsWith("--width="))?[Number(process.argv.find(v=>v.startsWith("--width="))!.split("=")[1])]:[390,768,1440])){
  await page.setViewportSize({width,height:900});
  for(const section of sections.filter(section=>canOpenWorkspace(role,section.split("/")[0] as any)&&(!process.argv.some(v=>v.startsWith("--only="))||section===process.argv.find(v=>v.startsWith("--only="))!.split("=")[1]))){
   await page.goto("http://localhost:3100/"+section);await page.locator(".app-shell").waitFor();
   await page.locator(".content-loading").waitFor({state:"detached"});
   await page.waitForLoadState("networkidle",{timeout:15000}).catch(()=>{});
   await page.waitForTimeout(200);
   const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,font:getComputedStyle(document.body).fontFamily,overflowElements:[...document.querySelectorAll(".workspace *")].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,15).map(el=>({tag:el.tagName,cls:el.className,right:Math.round(el.getBoundingClientRect().right)})),sidebarVisible:!!document.querySelector(".sidebar")&&getComputedStyle(document.querySelector(".sidebar")!).display!=="none"}));
   checks.push({section,width,...result});
   if(["dashboard","bookings","attendance","payments","enquiries"].includes(section)||process.argv.some(v=>v.startsWith("--only="))||process.argv.includes("--details"))await page.screenshot({path:output+"/"+section.replaceAll("/","-")+"-"+width+".png",fullPage:true});
  }
 }
 const booking=await(await collection("bookings")).findOne({org:org(),bookingNumber:"EB-BK-TEST-14A"});
 if(booking&&role!=="operations"&&!process.argv.some(v=>v.startsWith("--only="))){await page.setViewportSize({width:390,height:900});await page.goto("http://localhost:3100/bookings/"+encodeURIComponent(booking._id));await page.locator(".app-shell").waitFor();await page.getByRole("button",{name:"Invoice",exact:true}).click();await page.waitForLoadState("networkidle",{timeout:15000}).catch(()=>{});
   await page.waitForTimeout(200);await page.screenshot({path:output+"/invoice-mobile.png",fullPage:true});checks.push({section:"invoice-detail",width:390,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)});}
 await writeFile(output+"/results.json",JSON.stringify({checks,errors},null,2));
 console.log(JSON.stringify({screens:checks.length,overflow:checks.filter(row=>row.overflow),pageErrors:errors}));
 await browser.close();
}
main().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(async()=>{await(await client()).close();});
