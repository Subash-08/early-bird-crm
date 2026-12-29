import { collection, type Row } from "../src/server/db";
import { transact } from "../src/server/crm";
import { demoPackages } from "./demo-packages";
import { optionAmounts, publicQuoteForRole } from "../src/lib/quote-domain";
import { calculateInvoice, defaultInvoiceTemplate } from "../src/lib/invoice-domain";

export const demoScenarioNames = [
 "Quote requested", "Draft missing details", "Draft ready", "Approved priced", "Approved without price",
 "Sent to customer", "Customer on hold", "Customer wants changes", "Customer declined", "Quote expired", "Accepted not booked",
 "Booked dates pending", "Booked unpaid", "Payment awaiting review", "Partly paid", "Fully paid", "Customer overpaid",
 "Refund approved", "Refund partly paid", "Refund paid", "Cancelled no payment", "Cancelled fee due", "Cancelled refund due",
 "Completed without setup", "Completed with records", "Coordination no services", "Coordination draft services", "Coordination confirmed services",
 "Change pending Owner", "Change pending customer", "Change declined", "Change applied", "Package revision draft", "Invoice draft mismatch",
 "Payment rejected", "Payment reversed", "Driver assigned", "Driver trip in progress", "Open trip incident", "Refund request awaiting Owner", "Refund request declined", "Invoice correction draft", "Partial cancellation", "Revised quotation accepted", "Cancellation refund paid",
] as const;

export async function replaceDemoScenarioMatrix(agency: string, sales: Row, owner: Row, progress?: (message: string) => void) {
 if (process.env.APP_ENV !== "development") throw new Error("Demo replacement requires APP_ENV=development.");
 const timestamp = new Date().toISOString();
 const date = (offset:number) => new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
 const due = new Date(Date.now()+86400000).toISOString();
 const records: {name:string;row:any}[] = [];
 const drivers = await (await collection("staff")).find({org:agency,role:"operations",status:"active"}).limit(3).toArray();
 const add = (name:string,id:string,fields:any) => records.push({name,row:{...fields,_id:id,org:agency,version:1,demoSeed:true,demoMatrix:true,createdAt:timestamp,updatedAt:timestamp}});
 for (let index=0; index<demoScenarioNames.length; index++) {
  for (const copy of ["A","B"]) {
   const label = demoScenarioNames[index], id = "demo:"+agency+":matrix:"+String(index+1).padStart(2,"0")+":"+copy;
   const customerId=id+":customer",enquiryId=id+":enquiry",quoteId=id+":quote",bookingId=id+":booking",invoiceId=id+":invoice";
   const name="Test "+String(index+1).padStart(2,"0")+copy+" · "+label;
   const content:any=structuredClone(demoPackages.find(item=>item.key===(copy==="A"?"kerala":"bali"))!.content);
   const total=5000000+(index*10000)+(copy==="B"?5000:0);
   const option={...content.options[0],id:"total",name:"Package total",priceBasis:"Total package",quantity:1,unitPrice:String(total/100),priceItems:[],discount:"0",taxAmount:"0",internalCost:"0"};
   content.options=[option];content.stays=content.stays.filter((row:any)=>!row.optionId||row.optionId===option.id||row.optionId===content.options[0].id);
   // All existing selected stay rows belong to this one package total.
   content.stays=structuredClone(demoPackages.find(item=>item.key===(copy==="A"?"kerala":"bali"))!.content.stays).filter((row:any)=>!row.optionId||row.optionId==="option-1"||copy==="B");
   content.stays.forEach((row:any)=>row.optionId="");
   content.transport.forEach((row:any)=>row.optionId="");
   content.adults=2;content.title=content.destinations+" travel package";content.validUntil=index===9?date(-2):date(30);
   content.dateScope="Indicative";content.startDate="";content.endDate="";content.dateLabel="Dates to confirm";
   const booked=index>=11, completed=index===23||index===24, cancelled=(index>=20&&index<=22)||index===44;
   const dated=booked&&index!==11&&index!==25;
   if(dated){content.dateScope="Exact";content.startDate=date(index===37?-1:completed?-8:15+index);content.endDate=date(index===37?1:completed?-4:18+index);content.dateLabel="";}
   if(index===4){content.options=[];content.showPrices=false;}else content.showPrices=true;
   if(index===1){content.stays=[];content.services=["Accommodation"];}
   const state=index===0?"Requested":index<=2?"Draft":index<=4?"Approved":index===5?"Sent":index===6?"On hold":index===7?"Changes requested":index===8?"Rejected":index===9?"Expired":"Accepted";
   const frozen={...content,options:content.options.map((row:any)=>({...row,...optionAmounts(row)}))};
   const quoteNumber="EB-Q-TEST-"+String(index+1).padStart(2,"0")+copy,bookingNumber="EB-BK-TEST-"+String(index+1).padStart(2,"0")+copy;
   const snapshot={quoteNumber,quoteVersion:1,approvedAt:timestamp,approvedBy:owner.name,pricedPackage:true,paymentHandledInBooking:true,customer:{name: name.split(" · ")[0]},company:{legalName:"Early Bird Vacations"},content:publicQuoteForRole({content:frozen},"sales").content};
   const stage=state==="Accepted"?"Won":state==="Rejected"?"Lost":["Sent","On hold","Changes requested","Expired"].includes(state)?"Quote sent":"Quote requested";
   add("customers",customerId,{name,phone:"+91980"+String(index*2+(copy==="A"?1:2)).padStart(7,"0"),email:"scenario"+index+copy.toLowerCase()+"@example.test",language:"English",assigneeId:sales._id,reviewNeeded:false,notes:"Fictional manual test record. Do not contact."});
   add("enquiries",enquiryId,{customerId,createdById:owner._id,assigneeId:sales._id,collaboratorIds:[],source:copy==="A"?"Phone":"WhatsApp",stage,destination:content.destinations,dateMode:dated?"Exact":"Unknown",departure:content.startDate,returnDate:content.endDate,adults:2,childrenAges:"",infants:0,services:"Hotel, transfers and sightseeing",hotelPreference:"Hotels in package",rooms:"One double room",pickup:"Arrival airport",dropoff:"Departure airport",reviewNeeded:false,firstContactCompletedAt:timestamp,nextAction:booked?"":label,nextFollowUp:state==="On hold"||state==="Sent"?due:"",notes:"Test scenario "+label});
   const pdfReady=!["Requested","Draft"].includes(state);
   add("quotes",quoteId,{quoteNumber,quoteVersion:1,groupId:quoteId,customerId,enquiryId,assigneeId:sales._id,requesterId:sales._id,requestedDueAt:due,status:state,pdfStatus:pdfReady?"Ready":"Not started",content:pdfReady?frozen:content,...(pdfReady?{snapshot,pdfDocumentId:quoteId+":pdf",approvedAt:timestamp}:{}),...(["Accepted","Rejected","Changes requested","On hold"].includes(state)?{customerDecision:state,decisionAt:timestamp,decisionReason:"Fictional "+label,decisionChannel:"Phone",decisionReference:"Sample customer call"}:{}),...(state==="Accepted"?{selectedOptionId:"total",acceptedSnapshot:snapshot}:{}),...(["Sent","On hold","Accepted","Rejected","Changes requested","Expired"].includes(state)?{lastSharedAt:timestamp,shares:[{id:id+":share",channel:"Printed",sharedAt:timestamp,byId:sales._id,byName:sales.name}]}:{})});
   if(pdfReady)add("documents",quoteId+":pdf",{quoteId,quoteVersion:1,kind:"Quotation",storage:"snapshot",layoutVersion:3,mimeType:"application/pdf"});
   if(!booked){
    if(!["Rejected","Accepted"].includes(state))add("tasks","follow:"+enquiryId,{customerId,enquiryId,quoteId,assigneeId:state==="Requested"?owner._id:sales._id,title:label,dueAt:due,status:"To do"});
    continue;
   }
   const released=[24,25,26,27,36,37,38].includes(index);
   const issued=[14,15,16,17,18,19,21,22,24,25,26,27,28,29,30,31,36,37,38,39,40,42,44].includes(index);
   const refundCase=[17,18,19,22,39,40,44].includes(index);
   const agreed=index===42?Math.round(total*.75):refundCase?Math.round(total/2):cancelled&&index===20?0:cancelled&&index===21?1000000:total;
   const received=refundCase?total:index===15||index===24?total:index===16?total+500000:index===14||index===23?2500000:0;
   const pending=index===13?1000000:0,credit=Math.max(0,received-agreed),refunded=index===18||(index===22&&copy==="B")?Math.floor(credit/2):index===19||index===44?credit:0;
   const refundApproved=[17,18,19,22,44].includes(index)?credit:0;
   const status=index===22?"Cancellation pending refund":cancelled?"Cancelled":completed?"Trip completed":index===37?"In progress":released?"Pending confirmation":"Ready for coordination";
   const payer={name,phone:"+919800000000",email:"sample@example.test",billingAddress:"Sample billing address, Chennai",deliveryAddress:"",taxId:"",placeOfSupply:"Tamil Nadu",stateCode:"33"};
   const lines=[{id:"package",kind:"Charge",hsnCode:"998552",description:content.title,quantity:1,unitPrice:(issued&&(refundCase||cancelled||index===42)?total:index===33?agreed-100000:agreed)/100,gstRate:0}];
   const totals=calculateInvoice(lines,"No GST",0);
   const template={...defaultInvoiceTemplate,address:"Sample company address, Chennai",showPaymentSummary:true};
   const invoiceNumber="EBV-TEST-"+String(index+1).padStart(2,"0")+copy;
   const invoiceSnapshot={kind:"Invoice",number:invoiceNumber,issuedAt:timestamp,currency:"INR",bookingNumber,payer,lines:totals.lines,totals,template,copyLabels:["Customer copy"],taxMode:"No GST",verifiedPaidMinor:received,outstandingMinor:Math.max(0,agreed-received+refunded)};
   add("bookings",bookingId,{bookingNumber,status,quoteId,quoteGroupId:quoteId,quoteVersion:1,customerId,enquiryId,ownerId:owner._id,salesAssigneeId:sales._id,destination:content.destinations,currency:"INR",totalMinor:agreed,originalTotalMinor:total,verifiedPaidMinor:received,outstandingMinor:Math.max(0,agreed-received+refunded),unappliedCreditMinor:Math.max(0,received-refunded-agreed),refundedMinor:refunded,refundPendingMinor:refundApproved-refunded,paymentTracking:true,pricedPackage:true,optionalAdvance:true,requiredAdvanceMinor:0,paymentStatus:received>=agreed?"Paid":received?"Partially paid":"Unpaid",invoiceId,invoiceStatus:issued?"Issued":"Draft",serviceStart:content.startDate,serviceEnd:content.endDate,operationsReleased:released,operationsCoordinationMode:released?"direct":"",operationsCoordinatorId:released?sales._id:"",operationsCoordinatorName:released?sales.name:"",operationsAssigneeIds:[],operationsChecklist:[],payer,expectedTravellers:{adults:content.adults,childrenAges:content.childrenAges || "",infants:content.infants || 0},travellers:[{id:"lead",name,type:"Adult",lead:true,phone:payer.phone,notes:""},{id:"guest-2",name:name+" · Guest 2",type:"Adult",lead:false,phone:"",notes:""}],agreementSnapshot:{quoteNumber,quoteVersion:1,selectedOptionId:"total",selectedOption:frozen.options[0],content:snapshot.content,approvedAt:timestamp,acceptedAt:timestamp},...(completed?{tripCompletedAt:timestamp,tripCompletionMethod:index===23?"Owner confirmation":"Checklist",tripCompletionNote:"Fictional completed trip"}:{}),...(status==="Cancelled"?{cancelledAt:timestamp}:{})});
   add("invoices",invoiceId,{bookingId,invoiceVersion:index===41?2:1,status:issued?"Issued":"Draft",currency:"INR",taxMode:"No GST",tcsRate:0,copyLabels:["Customer copy"],lines:totals.lines,totals,totalMinor:totals.grandTotalMinor,...(issued?{invoiceNumber,documentId:invoiceId+":pdf",snapshot:invoiceSnapshot}:{})});
   if(issued)add("financeDocuments",invoiceId+":pdf",{bookingId,kind:"Invoice",number:invoiceNumber,mimeType:"application/pdf",layoutVersion:3,storage:"snapshot",snapshot:invoiceSnapshot});
   if(received){
    const receiptNumber="EB-RCT-TEST-"+String(index+1).padStart(2,"0")+copy, receiptDocumentId=id+":receipt";
    add("payments",id+":payment",{bookingId,invoiceId,amountMinor:received,currency:"INR",status:"Verified",reference:"DEMO-"+id,referenceKey:id,payerName:name,method:"UPI",receivedAt:timestamp,submittedById:sales._id,verifiedById:owner._id,verifiedAt:timestamp,receiptNumber,receiptDocumentId});
    const receipt={kind:"Receipt",number:receiptNumber,bookingNumber,payer,amountMinor:received,currency:"INR",receivedAt:timestamp,method:"UPI",reference:"DEMO-"+id,payerName:name,allocationLabel:"Applied to booking "+bookingNumber,outstandingMinor:Math.max(0,agreed-received+refunded)};
    add("financeDocuments",receiptDocumentId,{bookingId,paymentId:id+":payment",kind:"Receipt",number:receiptNumber,mimeType:"application/pdf",storage:"snapshot",snapshot:receipt});
   }
   if([14,22,44].includes(index)){
    const number=bookingNumber.replace("EB-BK-","EB-SV-");
    const voucher={number,guest:name.split(" · ")[0],destination:content.destinations,start:content.startDate,end:content.endDate,phone:"",email:"",
      adults:2,children:0,infants:0,flights:[],hotels:[],itinerary:[["1",content.startDate,"","Sample airport pickup","Private transfer"]],
      meeting:[],requirements:"Demo only",emergency:"",office:"",operations:"",notes:"Fictional document for CRM testing"};
    add("serviceVoucherNumbers",agency+":"+number,{bookingId});
    add("serviceVouchers",id+":voucher",{bookingId,number,revision:1,content:voucher,issuedAt:date(-1)+"T12:00:00.000Z",
      issuedBy:owner.name,issuedById:owner._id,quoteId,bookingChangeId:"",layoutVersion:1});
   }
   if(pending)add("payments",id+":pending",{bookingId,invoiceId,amountMinor:pending,currency:"INR",status:"Pending verification",reference:"PENDING-"+id,referenceKey:id+":pending",payerName:name,method:"Bank transfer",receivedAt:timestamp,submittedById:sales._id});
   if(refundApproved){
    add("settlementEntries",id+":refund",{bookingId,kind:"Refund approved",status:"Posted",amountMinor:refundApproved,baseMinor:refundApproved,currency:"INR",reference:id+":refund",referenceKey:id+":refund",submittedById:sales._id,reviewedById:owner._id,reason:"Agreed sample cancellation/refund",occurredAt:timestamp,...(index===22?{dueAt:due}:{})});
    add("ledgerEvents","settlement:"+id+":refund",{bookingId,type:"Refund approved",entryId:id+":refund",amountMinor:refundApproved,baseMinor:refundApproved,currency:"INR",rate:"1",actorId:owner._id});
   }
   if(refunded){
    add("settlementEntries",id+":refunded",{bookingId,kind:"Refund paid",status:"Posted",targetId:id+":refund",amountMinor:refunded,baseMinor:refunded,currency:"INR",reference:id+":refunded",referenceKey:id+":refunded",submittedById:sales._id,reviewedById:owner._id,reason:"Actual sample refund",occurredAt:timestamp});
    add("ledgerEvents","settlement:"+id+":refunded",{bookingId,type:"Refund paid",entryId:id+":refunded",targetId:id+":refund",amountMinor:refunded,baseMinor:refunded,currency:"INR",rate:"1",actorId:owner._id});
   }
   if([24,26,27].includes(index)){
    for(const [n,stay] of content.stays.entries())add("arrangements",id+":stay:"+n,{bookingId,type:"Hotel",title:stay.property,responsibility:"Agency arranged",supplierId:"demo:"+agency+":matrix:supplier:"+copy,currency:"INR",costMinor:0,startAt:"",endAt:"",confirmationStatus:index===26?"Draft":"Confirmed",confirmationReference:index===26?"":"TEST-CONFIRMED",details:"Sample arranged stay"});
    add("readinessItems",id+":ready",{bookingId,key:"travellers",label:"Traveller details reviewed",status:index===24?"Done":"Pending",note:"Sample readiness"});
   }
   if(refundCase || cancelled) {
    add("bookingChanges",id+":adjustment",{bookingId,kind:cancelled?"Full cancellation":"Amendment",status:"Applied",previousTotalMinor:total,newTotalMinor:agreed,newTotal:String(agreed/100),reason:"Customer agreed to sample adjustment",description:cancelled?"Customer confirmed cancellation":"Customer confirmed lower package total",effectiveDate:date(0),previousStart:content.startDate,previousEnd:content.endDate,newStart:"",newEnd:"",serviceUsage:"No travel used",supplierImpact:"Sample supplier review completed",travellerIds:[],arrangementIds:[],segmentIds:[],submittedById:sales._id,submittedByName:sales.name,reviewedById:owner._id,reviewedAt:timestamp,customerReference:"Fictional customer confirmation",customerConfirmedAt:timestamp});
    const booking=records.find(item=>item.row._id===bookingId)!.row;
    booking.latestChangeId=id+":adjustment";
    add("ledgerEvents","adjustment:"+id+":adjustment",{bookingId,type:"Customer adjustment",changeId:booking.latestChangeId,amountMinor:agreed-total,currency:"INR",actorId:owner._id});
    if(cancelled){
     const adjustment=records.find(item=>item.row._id===booking.latestChangeId)!.row;
     adjustment.restoreState={requiredAdvanceMinor:booking.requiredAdvanceMinor,travellers:booking.travellers.map((traveller:Row)=>({id:traveller.id,cancelled:false,lead:traveller.lead}))};
     booking.travellers=booking.travellers.map((traveller:Row)=>({...traveller,lead:false,cancelled:true}));
    }
   }
   if(index>=28&&index<=31){
    const changeStatus=index===28?"Pending review":index===29?"Awaiting customer":index===30?"Rejected":"Applied";
    add("bookingChanges",id+":change",{bookingId,kind:"Amendment",status:changeStatus,previousTotalMinor:agreed,newTotalMinor:agreed,newTotal:String(agreed/100),reason:"Change sample pickup instructions",description:"Use the updated hotel pickup point",effectiveDate:date(1),previousStart:content.startDate,previousEnd:content.endDate,newStart:"",newEnd:"",serviceUsage:"No travel used",supplierImpact:"Confirm pickup with provider",travellerIds:[],arrangementIds:[],segmentIds:[],submittedById:sales._id,submittedByName:sales.name,...(index!==28?{reviewedById:owner._id,reviewedAt:timestamp}:{}),...(index===31?{customerReference:"Sample confirmed",customerConfirmedAt:timestamp}:{})});
   }
   if([34,35].includes(index))add("payments",id+":past-payment",{bookingId,invoiceId,amountMinor:100000,currency:"INR",status:index===34?"Rejected":"Reversed",reference:"PAST-"+id,referenceKey:"past:"+id,payerName:name,method:"UPI",receivedAt:timestamp,submittedById:sales._id,verificationReason:"Sample correction",verifiedById:owner._id});
   if([39,40].includes(index))add("settlementEntries",id+":refund-request",{bookingId,kind:"Refund approved",status:index===39?"Pending review":"Rejected",amountMinor:credit,baseMinor:credit,currency:"INR",reference:id+":request",referenceKey:id+":request",submittedById:sales._id,reason:"Sample customer refund request",occurredAt:timestamp});
   if([36,37,38].includes(index)){
    const driver=drivers[(index+(copy==="A"?0:1))%Math.max(1,drivers.length)];
    const vehicleId=id+":vehicle";
    add("vehicles",vehicleId,{label:"Sample car "+String(index)+copy,registration:"TEST-"+String(index)+copy,ownership:"Agency",supplierId:"",seats:4,luggage:3,vehicleType:"Sedan",status:"Available",notes:"Fictional test vehicle"});
    records.find(item=>item.row._id===bookingId)!.row.operationsAssigneeIds=driver?[driver._id]:[];
    add("tripSegments",id+":trip",{bookingId,mode:"Car",carHandling:driver?"internal":"external",title:"Sample hotel transfer",from:"Airport",to:"Hotel",startAt:new Date(Date.now()+(index===37?-1:15+index)*86400000).toISOString(),endAt:new Date(Date.now()+(index===37?1:16+index)*86400000).toISOString(),passengerCount:2,luggageCount:2,driverId:driver?driver._id:"",vehicleId:driver?vehicleId:"",arrangementId:driver?"":id+":external-car",status:index===37?"Started":"Scheduled",timeZone:"Asia/Kolkata",externalProvider:driver?"":"Sample transfer company",notes:"Fictional driving assignment"});
    if(!driver)add("arrangements",id+":external-car",{bookingId,type:"Car",title:"External transfer",responsibility:"Third party",supplierId:"",currency:"INR",costMinor:0,startAt:"",endAt:"",confirmationStatus:"Draft",details:"Sample transfer company"});
    if(index===38)add("incidents",id+":incident",{bookingId,segmentId:id+":trip",type:"Delay",severity:"Medium",description:"Sample pickup delay. Coordinator should follow up.",status:"Open",reportedById:driver?driver._id:sales._id,reportedByName:driver?driver.name:sales.name});
   }
   if(index===41)add("invoices",id+":void-invoice",{bookingId,invoiceVersion:1,status:"Void",invoiceNumber:"EBV-VOID-"+String(index)+copy,voidReason:"Sample corrected description",currency:"INR",lines:totals.lines,totals,totalMinor:totals.grandTotalMinor});
   if(index===42){
    records.find(item=>item.row._id===bookingId)!.row.travellers=[{id:"lead",name:name+" guest 1",type:"Adult",cancelled:true,lead:false},{id:"remaining",name:name+" guest 2",type:"Adult",lead:true,phone:payer.phone}];
    add("bookingChanges",id+":partial",{bookingId,kind:"Partial cancellation",status:"Applied",previousTotalMinor:total,newTotalMinor:agreed,newTotal:String(agreed/100),reason:"One guest cannot travel",description:"Keep the trip for the remaining guest",effectiveDate:date(0),previousStart:content.startDate,previousEnd:content.endDate,newStart:"",newEnd:"",serviceUsage:"No services used",supplierImpact:"Hotel adjusted for one guest",travellerIds:["lead"],arrangementIds:[],segmentIds:[],submittedById:sales._id,reviewedById:owner._id,customerReference:"Fictional confirmation",customerConfirmedAt:timestamp});
   }
   if([13,28,29,36,37,38,39].includes(index)){
    const recipient=[13,28,39].includes(index)?owner._id:[36,37,38].includes(index)&&drivers.length?drivers[(index+(copy==="A"?0:1))%drivers.length]._id:sales._id;
    add("tasks",id+":task",{bookingId,customerId,enquiryId,assigneeId:recipient,title:label,dueAt:due,status:"To do"});
    add("notifications",id+":notification",{bookingId,recipient,title:"Test action: "+label,recordId:bookingId,read:false});
   }
   if(index===43){
    const current=records.find(item=>item.row._id===quoteId)!.row;
    current.quoteVersion=2;current.snapshot.quoteVersion=2;current.acceptedSnapshot.quoteVersion=2;
    records.find(item=>item.row._id===quoteId+":pdf")!.row.quoteVersion=2;
    const booking=records.find(item=>item.row._id===bookingId)!.row;
    booking.quoteVersion=2;booking.agreementSnapshot.quoteVersion=2;
    add("quotes",id+":older",{quoteNumber,quoteVersion:1,groupId:quoteId,customerId,enquiryId,assigneeId:sales._id,requesterId:sales._id,status:"Superseded",pdfStatus:"Ready",content:structuredClone(frozen),snapshot:{...snapshot,quoteVersion:1},pdfDocumentId:id+":older:pdf",approvedAt:timestamp});
    add("documents",id+":older:pdf",{quoteId:id+":older",quoteVersion:1,kind:"Quotation",storage:"snapshot",layoutVersion:3,mimeType:"application/pdf"});
   }
   if(index===32){
    const revision=structuredClone(content);revision.summary="Customer requested revised sightseeing";
    add("quotes",id+":revision",{quoteNumber,quoteVersion:2,groupId:quoteId,customerId,enquiryId,assigneeId:sales._id,requesterId:sales._id,status:"Draft",pdfStatus:"Not started",content:revision,createdFromId:quoteId,revisionReason:"Customer requested sightseeing changes"});
    records.find(item=>item.row._id===quoteId)!.row.amendmentRequested=true;
    records.find(item=>item.row._id===bookingId)!.row.packageChangePending=true;
   }
  }
 }
 for (const copy of ["A","B"]) add("suppliers","demo:"+agency+":matrix:supplier:"+copy,{name:"Sample hotel supplier "+copy,type:"Hotel",location:"Chennai",contactName:"Sample contact",phone:"+919800000000",email:"supplier"+copy.toLowerCase()+"@example.test",status:"Active",notes:"Fictional supplier"});
 progress?.("Prepared demo packages and financial document snapshots. Replacing demo records in one transaction...");
 return transact(async session=>{
  const demoFilter={org:agency,$or:[{demoSeed:true},{_id:{$regex:"^demo:"}}]};
  const enquiries=await (await collection("enquiries")).find(demoFilter,{session,projection:{_id:1}}).toArray();
  const enquiryIds=enquiries.map(row=>row._id);
  const quotes=await (await collection("quotes")).find({org:agency,$or:[{demoSeed:true},{_id:{$regex:"^demo:"}},{enquiryId:{$in:enquiryIds}}]},{session,projection:{_id:1,groupId:1}}).toArray();
  const quoteIds=quotes.map(row=>row._id);
  const bookings=await (await collection("bookings")).find({org:agency,$or:[{demoSeed:true},{_id:{$regex:"^demo:"}},{quoteId:{$in:quoteIds}},{enquiryId:{$in:enquiryIds}}]},{session,projection:{_id:1}}).toArray();
  const bookingIds=bookings.map(row=>row._id);
  for(const name of ["arrangements","bookingAgreementHistory","bookingChanges","collectionReports","incidents","ledgerEvents","operationsDocuments","operationsRequests","readinessItems","settlementEntries","travelDocuments","tripSegments","invoices","payments","paymentEvidence","financeDocuments","serviceVouchers","serviceVoucherDrafts","serviceVoucherNumbers"]){
   await (await collection(name)).deleteMany({org:agency,bookingId:{$in:bookingIds}},{session});
  }
  for(const name of ["documents","documentJobs","quoteCovers"])await (await collection(name)).deleteMany({org:agency,quoteId:{$in:quoteIds}},{session});
  for(const name of ["tasks","notifications","activity"])await (await collection(name)).deleteMany({org:agency,$or:[{demoSeed:true},{bookingId:{$in:bookingIds}},{quoteId:{$in:quoteIds}},{enquiryId:{$in:enquiryIds}},{recordId:{$in:[...bookingIds,...quoteIds,...enquiryIds]}}]},{session});
  await (await collection("bookings")).deleteMany({org:agency,_id:{$in:bookingIds}},{session});
  await (await collection("quotes")).deleteMany({org:agency,_id:{$in:quoteIds}},{session});
  await (await collection("enquiries")).deleteMany({org:agency,_id:{$in:enquiryIds}},{session});
  const customers=await (await collection("customers")).find(demoFilter,{session,projection:{_id:1}}).toArray();
  const customerIds=customers.map(row=>row._id);
  const usedInEnquiries=await(await collection("enquiries")).distinct("customerId",{org:agency,customerId:{$in:customerIds}},{session});
  const usedInBookings=await(await collection("bookings")).distinct("customerId",{org:agency,customerId:{$in:customerIds}},{session});
  const usedCustomers=new Set([...usedInEnquiries,...usedInBookings]);
  await(await collection("customers")).deleteMany({org:agency,_id:{$in:customerIds.filter(id=>!usedCustomers.has(id))}},{session});
  for(const name of ["suppliers","vehicles"]) await (await collection(name)).deleteMany({org:agency,demoMatrix:true},{session});
  for(const name of new Set(records.map(item=>item.name)))await (await collection(name)).insertMany(records.filter(item=>item.name===name).map(item=>item.row),{session});
  await (await collection("demoBatches")).updateOne({_id:"scenario-matrix:"+agency,org:agency},{$set:{version:1,updatedAt:timestamp,scenarios:demoScenarioNames.length,copies:2}},{upsert:true,session});
  return {scenarios:demoScenarioNames.length,copies:2,customers:records.filter(item=>item.name==="customers").length,bookings:records.filter(item=>item.name==="bookings").length,replacedBookings:bookingIds.length};
 });
}
