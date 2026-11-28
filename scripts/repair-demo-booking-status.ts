import { client,collection,org } from "../src/server/db";
async function main(){
 if(process.env.APP_ENV!=="development")throw new Error("Development only.");
 let updated=0;
 for(const b of await(await collection("bookings")).find({org:org(),demoMatrix:true,status:{$exists:false}}).toArray()){
  const match=b._id.match(/:matrix:(\d+):[AB]:booking$/);if(!match)continue;
  const i=Number(match[1])-1;
  const status=i>=20&&i<=22?"Cancelled":i===23||i===24?"Trip completed":i===37?"In progress":[25,26,27,36,38].includes(i)?"Pending confirmation":"Ready for coordination";
  const result=await(await collection("bookings")).updateOne({_id:b._id,org:org(),demoMatrix:true,status:{$exists:false}},{$set:{status,updatedAt:new Date().toISOString()},$inc:{version:1}});updated+=result.modifiedCount;
 }
 console.log(JSON.stringify({updatedDemoStatuses:updated}));
}
main().catch(()=>{console.error("Demo status repair failed.");process.exitCode=1;}).finally(async()=>{await(await client()).close();});
