import {collection,client,org} from "../src/server/db";
async function main(){
 for(const key of ["366aba03-973c-4a8b-8c92-a19267189b7a","EB-BK-TEST-44B","EB-BK-TEST-13A","EB-BK-TEST-37A"]){
 const b=await(await collection("bookings")).findOne({org:org(),$or:[{_id:key},{bookingNumber:key}]});if(!b){console.log(JSON.stringify({key,found:false}));continue;}
 const invoice=await(await collection("invoices")).findOne({org:org(),bookingId:b._id,status:{$in:["Draft","Issued"]}},{sort:{createdAt:-1}});
 const changes=await(await collection("bookingChanges")).find({org:org(),bookingId:b._id},{projection:{status:1}}).toArray();
 console.log(JSON.stringify({key,booking:b.bookingNumber,status:b.status,totalMinor:b.totalMinor,received:b.verifiedPaidMinor,outstanding:b.outstandingMinor,coordination:b.operationsReleased,invoice:invoice&&{status:invoice.status,taxMode:invoice.taxMode,total:invoice.totals?.grandTotalMinor,rates:invoice.lines?.filter((x:any)=>x.kind==="Charge").map((x:any)=>x.gstRate),issuedSnapshotGst:invoice.snapshot?.totals?.totalGstMinor,issuedSnapshotRates:invoice.snapshot?.lines?.filter((x:any)=>x.kind==="Charge").map((x:any)=>x.gstRate)},changes:changes.map(x=>x.status)}));
 }
}
main().finally(async()=>{await(await client()).close();});
