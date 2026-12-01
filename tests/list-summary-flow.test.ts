import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { Actor } from "../src/lib/domain";
let replica:MongoMemoryReplSet;
let db:typeof import("../src/server/db");
let crm:typeof import("../src/server/crm");
let summaries:typeof import("../src/server/list-summaries");
const org="summary-regression";
const owner:Actor={id:"owner",authId:"owner-auth",org,name:"Owner",role:"owner"};
const sales:Actor={...owner,id:"sales",role:"sales"};
const stamp="2026-11-27T18:45:00.000Z";
beforeAll(async()=>{
 replica=await MongoMemoryReplSet.create({replSet:{count:1}});
 process.env.MONGODB_URI=replica.getUri();process.env.MONGODB_DB_NAME="summary_test";
 db=await import("../src/server/db");crm=await import("../src/server/crm");summaries=await import("../src/server/list-summaries");
 await db.indexes();
 await(await db.collection("staff")).insertMany([owner,sales].map(row=>({version:1,_id:row.id,org,name:row.name,role:row.role,status:"active",email:row.id+"@example.test"})));
 await(await db.collection("customers")).insertOne({version:1,_id:"customer",org,name:"Summary Traveller",assigneeId:"owner",phone:"9999999999"});
 await(await db.collection("enquiries")).insertOne({version:1,_id:"enquiry",org,customerId:"customer",assigneeId:"sales",stage:"Gathering details",createdAt:stamp,updatedAt:stamp});
 const quotes=Array.from({length:30},(_,i)=>({version:1,_id:"draft"+i,org,quoteNumber:"DRAFT"+i,assigneeId:"sales",customerId:"customer",enquiryId:"enquiry",status:i%2?"Draft":"Requested",content:{title:"Forest package",destinations:"Kerala"},updatedAt:stamp}));
 await(await db.collection("quotes")).insertMany(quotes);
 for(const [id,status,validUntil] of [["ready","Approved","2030-01-01"],["expired","Approved","2020-01-01"],["info","Needs information",""],["changes","Changes requested",""],["accepted","Accepted",""],["booked","Accepted",""],["amending","Accepted",""]]){
  await(await db.collection("quotes")).insertOne({version:1,_id:id,org,quoteNumber:id,assigneeId:"sales",customerId:"customer",enquiryId:"enquiry",status,pdfStatus:"Ready",amendmentRequested:id==="amending",content:{title:"Forest package",validUntil},updatedAt:stamp});
 }
 await(await db.collection("bookings")).insertMany(Array.from({length:30},(_,i)=>({version:1,_id:"booking"+i,org,bookingNumber:"BOOK"+i,quoteId:i===0?"booked":"unused"+i,customerId:"customer",salesAssigneeId:"sales",destination:"Kerala",status:i===28?"Trip completed":i===29?"Cancelled":"Ready for coordination",...(i>=20?{operationsReleased:true}:{}),createdAt:stamp,updatedAt:stamp,currency:"INR",totalMinor:10000})));
 await(await db.collection("payments")).insertMany([{version:1,_id:"pending1",org,bookingId:"booking0",status:"Pending verification",amountMinor:100},{version:1,_id:"pending2",org,bookingId:"booking0",status:"Pending verification",amountMinor:100},{version:1,_id:"foreign",org:"other",bookingId:"booking1",status:"Pending verification",amountMinor:100}].map(row=>({...row,referenceKey:row._id})));
});
afterAll(async()=>{if(db)await(await db.client()).close();if(replica)await replica.stop();});
describe("filtered workspace summary correctness",()=>{
 it("counts all matches rather than the visible page and names Owner-owned customers",async()=>{
  const first=await crm.snapshot(sales,"bookings",{page:1,pageSize:10});
  const second=await crm.snapshot(sales,"bookings",{page:2,pageSize:10});
  expect(first.bookings).toHaveLength(10);
  expect(first.listSummary).toEqual({total:30,toCoordinate:20,coordinating:8,paymentReview:1});
  expect(second.listSummary).toEqual(first.listSummary);
  expect(first.bookings[0].customerName).toBe("Summary Traveller");
  expect(first.payments).toEqual([]);
  expect(first.invoices).toEqual([]);
  const detail = await crm.snapshot(sales, "bookings", { recordId: "booking0" });
  expect(detail.bookings[0].customerName).toBe("Summary Traveller");
  expect(detail.payments).toHaveLength(2);
  const changes = await crm.snapshot(sales, "settlements", { query: "Summary Traveller" });
  expect(changes.pagination.total).toBe(30);
  const trips = await crm.snapshot(sales, "operations", { query: "Summary Traveller" });
  expect(trips.pagination.total).toBe(10);
  expect(first.acceptedBookingCount).toBe(1);
  expect(first.quotes.map(row=>row._id)).toEqual(["accepted"]);
 });
 it("uses the same status/search/access filters for the list and cards",async()=>{
  const completed=await crm.snapshot(sales,"bookings",{status:"Trip completed",query:"Summary Traveller"});
  expect(completed.bookings).toHaveLength(1);
  expect(completed.listSummary).toEqual({total:1,toCoordinate:0,coordinating:0,paymentReview:0});
  expect(completed.acceptedBookingCount).toBe(0);
  const hidden=await crm.snapshot({...sales,id:"unassigned"},"bookings",{});
  expect(hidden.listSummary?.total).toBe(0);
  expect(hidden.acceptedBookingCount).toBe(0);
 });
 it("excludes expired PDFs, booked acceptances and revisions from actionable quotation counts",async()=>{
  const result=await crm.snapshot(sales,"quotations",{page:2,pageSize:10,query:"Summary Traveller"});
  expect(result.quotes).toHaveLength(10);
  expect(result.listSummary).toEqual({total:37,preparing:30,needsChanges:2,readyToSend:1,readyToBook:1});
  expect(result.customers.find(row=>row._id==="customer")?.name).toBe("Summary Traveller");
  const drafts=await crm.snapshot(sales,"quotations",{status:"Draft"});
  expect(drafts.listSummary).toMatchObject({total:15,preparing:15,readyToSend:0,readyToBook:0});
 });
 it("uses India midnight for quotation date filters and returns zeros for no matches",async()=>{
  const today=await crm.snapshot(owner,"quotations",{from:"2026-11-28",to:"2026-11-28"});
  expect(today.listSummary?.total).toBe(37);
  const yesterday=await crm.snapshot(owner,"quotations",{from:"2026-11-27",to:"2026-11-27"});
  expect(yesterday.listSummary?.total).toBe(0);
  expect(await summaries.bookingListSummary(org,{org,destination:"Missing"})).toEqual({total:0,toCoordinate:0,coordinating:0,paymentReview:0});
 });
});

it("reconciles report and payment totals by currency without double-counting reserved refunds",async()=>{
 const financeOrg="summary-finance";
 const actor={...owner,org:financeOrg};
 await(await db.collection("bookings")).insertMany([
  {version:1,_id:"f1",org:financeOrg,quoteId:"fq1",bookingNumber:"F1",currency:"INR",totalMinor:4000,salesAssigneeId:"sales",createdAt:stamp},
  {version:1,_id:"f2",org:financeOrg,quoteId:"fq2",bookingNumber:"F2",currency:"INR",totalMinor:10000,salesAssigneeId:"sales",createdAt:stamp},
  {version:1,_id:"f3",org:financeOrg,quoteId:"fq3",bookingNumber:"F3",currency:"USD",totalMinor:5000,salesAssigneeId:"other",createdAt:stamp},
 ]);
 await(await db.collection("payments")).insertMany([
  {version:1,_id:"fp1",bookingId:"f1",status:"Verified",amountMinor:6000},
  {version:1,_id:"fp2",bookingId:"f2",status:"Verified",amountMinor:12000},
  {version:1,_id:"fp3",bookingId:"f2",status:"Pending verification",amountMinor:1000},
  {version:1,_id:"fp4",bookingId:"f2",status:"Rejected",amountMinor:99000},
  {version:1,_id:"fp5",bookingId:"f3",status:"Verified",amountMinor:2500},
 ].map(row=>({...row,org:financeOrg,referenceKey:row._id})));
 await(await db.collection("settlementEntries")).insertMany([
  {version:1,_id:"refundapproved",kind:"Refund approved",baseMinor:2000},
  {version:1,_id:"refundpaid",kind:"Refund paid",baseMinor:1000},
 ].map(row=>({...row,org:financeOrg,bookingId:"f1",status:"Posted",referenceKey:row._id})));
 const {bookingPaymentRegister}=await import("../src/server/booking-payments");
 const {reportData}=await import("../src/server/reports");
 const register=await bookingPaymentRegister(actor,new URLSearchParams());
 expect(register.totals.find(row=>row.currency==="INR")).toEqual({currency:"INR",received:18000,pending:1000,due:0,refundDue:1000,refunded:1000,credit:2000});
 expect(register.totals.find(row=>row.currency==="USD")).toMatchObject({received:2500,due:2500,credit:0});
 const report=await reportData(actor,{});
 expect(report.finance.find((row:any)=>row.currency==="INR")).toMatchObject({collectedMinor:18000,pendingVerificationMinor:1000,outstandingMinor:0,refundsPendingMinor:1000,refundedMinor:1000,otherCreditMinor:2000});
 const restricted=await bookingPaymentRegister({...actor,id:"sales",role:"sales"},new URLSearchParams());
 expect(restricted.totals.map(row=>row.currency)).toEqual(["INR"]);
 const secondPage=await bookingPaymentRegister(actor,new URLSearchParams({page:"2"}));
 expect(secondPage.rows).toHaveLength(0);
 expect(secondPage.totals).toEqual(register.totals);
});
