import { collection } from "./db";
import { acceptedQuotesWithoutBooking } from "./accepted-quote-queue";
import { indiaInput } from "@/lib/workspace-time";

export async function bookingListSummary(org:string,match:object){
 const [row]=await(await collection("bookings")).aggregate([
  {$match:match},
  {$lookup:{from:"payments",localField:"_id",foreignField:"bookingId",as:"reviewPayments",pipeline:[{$match:{org,status:"Pending verification"}},{$limit:1},{$project:{_id:1}}]}},
  {$group:{_id:null,total:{$sum:1},toCoordinate:{$sum:{$cond:[{$and:[{$not:[{$in:["$status",["Cancelled","Cancellation pending refund","Trip completed"]]}]},{$ne:[{$ifNull:["$operationsReleased",false]},true]}]},1,0]}},
   coordinating:{$sum:{$cond:[{$and:[{$eq:["$operationsReleased",true]},{$not:[{$in:["$status",["Cancelled","Cancellation pending refund","Trip completed"]]}]}]},1,0]}},
   paymentReview:{$sum:{$cond:[{$gt:[{$size:"$reviewPayments"},0]},1,0]}}}}
 ]).toArray();
 return {total:Number(row?.total||0),toCoordinate:Number(row?.toCoordinate||0),coordinating:Number(row?.coordinating||0),paymentReview:Number(row?.paymentReview||0)};
}
export async function quotationListSummary(org:string,match:object){
 const today=indiaInput(new Date().toISOString()).slice(0,10);
 const [[row], { count }] = await Promise.all([
 (await collection("quotes")).aggregate([
  {$match:match},{$group:{_id:null,total:{$sum:1},preparing:{$sum:{$cond:[{$in:["$status",["Requested","Draft"]]},1,0]}},
   needsChanges:{$sum:{$cond:[{$in:["$status",["Needs information","Changes requested"]]},1,0]}},
   readyToSend:{$sum:{$cond:[{$and:[{$eq:["$status","Approved"]},{$eq:["$pdfStatus","Ready"]},{$or:[{$eq:[{$ifNull:["$snapshot.content.validUntil",{$ifNull:["$content.validUntil",""]}]},""]},{$gte:[{$ifNull:["$snapshot.content.validUntil","$content.validUntil"]},today]}]}]},1,0]}}}}
 ]).toArray(),
 acceptedQuotesWithoutBooking(org,match,1),
 ]);
 return {total:Number(row?.total||0),preparing:Number(row?.preparing||0),needsChanges:Number(row?.needsChanges||0),readyToSend:Number(row?.readyToSend||0),readyToBook:count};
}
