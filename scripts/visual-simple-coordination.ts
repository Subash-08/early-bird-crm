import {chromium} from "@playwright/test";
import {mkdir} from "node:fs/promises";
import {demoPackages} from "./demo-packages";
import {defaultInvoiceTemplate} from "../src/lib/invoice-domain";
async function main(){
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const errors:string[]=[];let checks=0;
  for(const role of ["owner","sales"]){
   const context=await browser.newContext({serviceWorkers:"block"});const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));
   const staff=[{_id:"owner",name:"Agency owner",role:"owner",status:"active"},{_id:"sales",name:"Sales lead",role:"sales",status:"active"},{_id:"optional-ops",name:"Optional future role",role:"operations",status:"active"}];
   await page.route("**/api/**",async route=>{
    if(route.request().method()!=="GET")return route.fulfill({status:403,json:{error:"Read-only visual fixture"}});
    const params=new URL(route.request().url()).searchParams;const scope=params.get("scope")||"operations";
    const released=scope!=="bookings";
    const booking={_id:"visual-trip",org:"visual",version:1,bookingNumber:"EB-BK-VISUAL",status:released?"Pending confirmation":"Ready for coordination",destination:"Munnar and Alleppey",serviceStart:"2027-02-10",serviceEnd:"2027-02-13",operationsReleased:released,operationsCoordinatorName:released?"Sales lead":"",operationsCoordinationMode:released?"direct":"",operationsAssigneeIds:[],salesAssigneeId:"sales",ownerId:"owner",quoteId:"visual-quote",quoteVersion:1,invoiceId:"visual-invoice",invoiceStatus:"Issued",paymentTracking:true,pricedPackage:true,optionalAdvance:true,totalMinor:5500000,verifiedPaidMinor:2000000,outstandingMinor:3500000,requiredAdvanceMinor:0,payer:{name:"Fictional traveller"},travellers:[{id:"guest",name:"Fictional traveller",lead:true,phone:"+919900000000"}],agreementSnapshot:{quoteNumber:"EB-Q-VISUAL",quoteVersion:1,content:demoPackages.find(p=>p.key==="kerala")!.content}};
    const data:any={actor:{id:role,authId:role,org:"visual",role,name:role==="owner"?"Agency owner":"Sales lead"},scope,recordId:params.get("recordId")||"",bookings:[booking],staff,invoiceTemplate:defaultInvoiceTemplate,notificationUnread:0,pagination:{page:1,pageSize:20,total:1,totalPages:1}};
    for(const key of ["customers","enquiries","quotes","quoteTemplates","payments","suppliers","vehicles","arrangements","tripSegments","readinessItems","incidents","collectionReports","operationsDocuments","travelDocuments","operationsRequests","tasks","notifications","activity","imports"])data[key]=[];
    data.invoices=[{_id:"visual-invoice",bookingId:"visual-trip",status:"Issued",invoiceNumber:"TEST-INVOICE",version:1}];
    await route.fulfill({json:data});
   });
   for(const width of [390,768,1440]){
    await page.setViewportSize({width,height:900});await page.goto("http://localhost:3100/operations");await page.locator("a.booking-card").first().click();await page.locator(".agreed-trip-details").waitFor();
    if(await page.locator(".ops-tabs").count()||await page.getByRole("button",{name:/Add service|Copy package services|Start setup|Suppliers|Vehicles|Incidents/}).count())throw new Error("Deferred controls visible");
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error("Trip overflow "+role+" "+width);
    if(width===390){await mkdir("tmp/simple-trip-review",{recursive:true});await page.screenshot({path:"tmp/simple-trip-review/"+role+"-fixture-phone.png",fullPage:true});}
    checks++;
   }
   await page.goto("http://localhost:3100/bookings/visual-trip");await page.getByRole("button",{name:"Trip",exact:true}).click();
   if(role==="owner"){
    const options=await page.locator(".release-form select option").evaluateAll(nodes=>nodes.map(n=>(n as HTMLOptionElement).value));
    if(!options.includes("owner")||!options.includes("sales")||options.includes("optional-ops"))throw new Error("Coordinator options do not match Owner/Sales scope");
   }else if(await page.locator(".release-form").count())throw new Error("Sales can assign coordinator");
   checks++;await context.close();
  }
  if(errors.length)throw new Error(errors.join("; "));
  console.log(JSON.stringify({checks,roles:["owner","sales"],advancedControls:false,coordinatorRoles:["owner","sales"],pageErrors:errors,fixtureOnly:true}));
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
