import assert from "node:assert/strict";
import { client, collection, org } from "../src/server/db";
import { bookingPaymentRegister } from "../src/server/booking-payments";
import { snapshot } from "../src/server/crm";
import { demoScenarioNames } from "./demo-scenario-matrix";
async function main() {
 const agency=org();
 const owner=await(await collection("staff")).findOne({org:agency,role:"owner",status:"active"});
 assert(owner,"Active Owner required.");
 const actor={id:owner._id,authId:owner.authId||owner._id,org:agency,name:owner.name,role:"owner" as const};
 const customers=await(await collection("customers")).countDocuments({org:agency,demoMatrix:true});
 const bookings=await(await collection("bookings")).countDocuments({org:agency,demoMatrix:true});
 assert.equal(customers,demoScenarioNames.length*2);assert.equal(bookings,(demoScenarioNames.length-11)*2);
 const register=await bookingPaymentRegister(actor,new URLSearchParams());
 assert(register.count>=bookings);assert.equal(register.rows.length,20);
 const pending=await bookingPaymentRegister(actor,new URLSearchParams("q=EB-BK-TEST-14&view=pending"));
 assert.equal(pending.count,2);assert.equal(pending.totals[0].pending,2000000);
 const reversed=await bookingPaymentRegister(actor,new URLSearchParams("q=EB-BK-TEST-36A"));
 assert.equal(reversed.rows[0].finance.verifiedMinor,0);
 const version=await(await collection("quotes")).find({org:agency,quoteNumber:"EB-Q-TEST-44A"}).toArray();
 assert.deepEqual(version.map(row=>row.status).sort(),["Accepted","Superseded"]);
 const sample=await(await collection("bookings")).findOne({org:agency,bookingNumber:"EB-BK-TEST-29A"});
 const changes=await snapshot(actor,"settlements",{recordId:sample!._id});
 assert.equal(changes.bookings[0].changeSummary.pending,1);
 for(const driver of await(await collection("staff")).find({org:agency,role:"operations",status:"active"}).toArray()) {
  const driverActor={...actor,id:driver._id,authId:driver.authId||driver._id,role:"operations" as const};
  await assert.rejects(()=>bookingPaymentRegister(driverActor,new URLSearchParams()),/403/);
 }
 console.log(JSON.stringify({passed:true,scenarios:demoScenarioNames.length,customers,bookings,paymentRegisterCount:register.count,pendingPaymentExamples:pending.count}));
}
main().catch(error=>{console.error(error instanceof assert.AssertionError ? error.message : "Demo scenario verification failed. Run the test suite and check the current demo reset.");process.exitCode=1;}).finally(async()=>{await(await client()).close();});
