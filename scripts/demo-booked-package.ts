import { Binary, type ClientSession } from "mongodb";
import { collection, type Row } from "../src/server/db";
import { transact } from "../src/server/crm";
import { buildQuotePdf } from "../src/server/quote-pdf";
import { buildFinancialPdf } from "../src/server/financial-pdf";
import { calculateInvoice, defaultInvoiceTemplate } from "../src/lib/invoice-domain";
import { optionAmounts, publicQuoteForRole } from "../src/lib/quote-domain";
import { demoPackages } from "./demo-packages";

// A second, fictional enquiry for the same customer. Commit the entire example once.
export async function seedBookedPackage(agency: string, sales: Row, owner: Row, transaction?: ClientSession) {
  const prefix = `demo:${agency}:priced-package`;
  const enquiryId = prefix + ":enquiry", bookingId = prefix + ":booking", invoiceId = prefix + ":invoice";
  if (await (await collection("enquiries")).findOne({_id: enquiryId, org: agency}, { session: transaction })) return;
  const now = new Date().toISOString();
  const date = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const customerId = "demo:customer:ananya";
  const customer = await (await collection("customers")).findOne({_id: customerId, org: agency, demoSeed: true}, { session: transaction });
  if (!customer) throw new Error("The sample return trip needs the fictional Ananya customer.");
  const payer = {name: customer.name, phone: customer.phone, email: customer.email, billingAddress: "", deliveryAddress: "", taxId: "", placeOfSupply: "", stateCode: ""};
  const base = structuredClone(demoPackages.find(x => x.key === "kerala")!.content);
  const option = base.options[0];
  base.options = [option];
  base.stays = base.stays.filter(stay => !stay.optionId || stay.optionId === option.id);
  base.title = "Kerala return trip (demo)";
  base.adults = 2;
  base.dateScope = "Exact";
  base.startDate = date(35);
  base.endDate = date(38);
  base.validUntil = date(15);
  base.stays.forEach((stay, i) => { stay.checkIn = date(i ? 37 : 35); stay.checkOut = date(i ? 38 : 37); });
  base.itinerary.forEach(day => { day.date = date(34 + day.day); });
  base.summary = "Fictional four-day itinerary for testing revisions and customer payments.";
  const quoteNumber = "EB-Q-DEMO-KERALA", bookingNumber = "EB-BK-DEMO-KERALA";
  const makeVersion = async (version: number) => {
    const content = structuredClone(base);
    const priced = content.options[0];
    priced.priceBasis = "Total package";
    priced.unitPrice = "0";
    priced.priceItems = [{name:"Hotel and houseboat", amount:"30000"}, {name:"Transfers and sightseeing", amount:version === 1 ? "10000" : "12000"}];
    if (version === 2) content.itinerary[0].activities += " Includes a private evening transfer.";
    const frozen = {...content, options: [{...priced, ...optionAmounts(priced)}]};
    const snapshot = {quoteNumber, quoteVersion:version, approvedAt:now, approvedBy:owner.name, pricedPackage:true, paymentHandledInBooking:true,
      content:publicQuoteForRole({content:frozen}, "sales").content, customer:{name:payer.name,phone:payer.phone,email:payer.email}, company:{legalName:"Early Bird Vacations"}};
    await buildQuotePdf(snapshot);
    const quoteId = prefix + ":v" + version, documentId = quoteId + ":pdf";
    const stamp = {org:agency, version:1, demoSeed:true, createdAt:now, updatedAt:now};
    return { q:{...stamp, _id:quoteId, groupId:prefix, customerId, enquiryId, assigneeId:sales._id, approvedById:owner._id, requesterId:sales._id,
      quoteNumber, quoteVersion:version, status:version === 1 ? "Superseded" : "Accepted", content:frozen, snapshot,
      customerDecision:version === 1 ? "Changes requested" : "Accepted", decisionAt:now, decisionChannel:"Phone", decisionReference:"Fictional customer call",
      decisionReason:version === 1 ? "Add a private evening transfer" : "Customer agreed to the revised itinerary",
      ...(version === 1 ? {supersededBy:prefix + ":v2"} : {createdFromId:prefix + ":v1", revisionReason:"Add a private evening transfer", acceptedSnapshot:snapshot, selectedOptionId:priced.id}),
      shares:[{id:quoteId + ":share", channel:"Printed", sharedAt:now, byId:sales._id, byName:sales.name, reference:"Demo only"}], pdfStatus:"Ready", pdfDocumentId:documentId},
      pdf:{...stamp, _id:documentId, quoteId, quoteVersion:version, type:"quote-pdf", layoutVersion:2, filename:quoteNumber + "-v" + version + ".pdf",
        mime:"application/pdf", storage:"snapshot"} };
  };
  const versions = [await makeVersion(1), await makeVersion(2)];
  const accepted = versions[1].q;
  const content = accepted.snapshot.content;
  const selected = content.options[0];
  const totalMinor = selected.totalMinor;
  const received = 500000, pending = 200000;
  const totals = calculateInvoice([{id:"package",kind:"Charge",description:base.title,quantity:1,unitPrice:totalMinor / 100,gstRate:0,hsnCode:"998552"}],"No GST",0,false);
  const receiptNumber = "EB-RCT-DEMO-KERALA";
  const receipt = await buildFinancialPdf({kind:"Receipt", number:receiptNumber, bookingNumber, payer, amountMinor:received, currency:"INR", receivedAt:now,
    method:"UPI", reference:"DEMO-KERALA-1", payerName:payer.name, allocationLabel:"Demo booking advance", outstandingMinor:totalMinor-received});
  const insert = async (session: ClientSession) => {
    if (await (await collection("enquiries")).findOne({_id:enquiryId,org:agency},{session})) return;
    const put = async (name: string, id: string, fields: Record<string, unknown>) =>
      (await collection(name)).insertOne({...fields, _id:id, org:agency, version:1, demoSeed:true, createdAt:now, updatedAt:now},{session});
    await put("enquiries", enquiryId, {customerId, createdById:sales._id, assigneeId:sales._id, collaboratorIds:[], stage:"Won", source:"Phone", reviewNeeded:false,
      dateMode:"Exact", destination:base.destinations, departure:base.startDate, returnDate:base.endDate, adults:2, infants:0, childrenAges:"",
      services:"Hotel, transfers and sightseeing", rooms:"1 double room", contactOutcome:"Connected", firstContactAt:now, firstContactCompletedAt:now,
      nextAction:"", nextFollowUp:"", notes:"Repeat customer. Fictional package and payments for practice."});
    for (const {q,pdf} of versions) { await put("quotes",q._id,q); await put("documents",pdf._id,pdf); }
    await put("bookings",bookingId,{customerId,enquiryId,quoteId:accepted._id,quoteGroupId:prefix,quoteVersion:2,bookingNumber,ownerId:owner._id,salesAssigneeId:sales._id,
      destination:base.destinations,serviceStart:base.startDate,serviceEnd:base.endDate,pricedPackage:true,paymentTracking:true,status:"Ready for coordination",
      paymentStatus:"Pending verification",currency:"INR",totalMinor,requiredAdvanceMinor:0,verifiedPaidMinor:received,outstandingMinor:totalMinor-received,unappliedCreditMinor:0,
      operationsReleased:false,operationsAssigneeIds:[],operationsChecklist:[],advanceAmendments:[],payer,
      agreementSnapshot:{quoteNumber,quoteVersion:2,selectedOptionId:selected.id,selectedOption:selected,content,approvedAt:now,acceptedAt:now},
      expectedTravellers:{adults:2,childrenAges:"",infants:0},travellers:[{id:"lead",name:payer.name,type:"Adult",lead:true,phone:payer.phone,notes:""}]});
    await put("invoices",invoiceId,{bookingId,status:"Draft",invoiceVersion:1,currency:"INR",lines:totals.lines,totals,totalMinor,taxMode:"No GST",tcsRate:0,copyLabels:defaultInvoiceTemplate.copyLabels});
    for (const [i,amount] of [received,pending].entries()) {
      const paymentId = prefix + ":payment:" + i;
      const reference = "DEMO-KERALA-" + (i+1);
      await put("payments",paymentId,{bookingId,invoiceId:"",amountMinor:amount,currency:"INR",receivedAt:now,method:"UPI",reference,referenceKey:reference.toLowerCase(),payerName:payer.name,
        submittedById:sales._id,submittedByName:sales.name, note:"Fictional payment", status:i ? "Pending verification" : "Verified",
        ...(i ? {} : {verifiedById:owner._id,verifiedByName:owner.name,verifiedAt:now,allocatedMinor:received,unappliedMinor:0,receiptDocumentId:prefix+":receipt",receiptNumber})});
      if (!i) {
        await put("ledgerEvents","payment:"+paymentId,{bookingId,paymentId,type:"Customer payment",amountMinor:received,currency:"INR",occurredAt:now,verifiedAt:now});
        await put("financeDocuments",prefix+":receipt",{bookingId,paymentId,kind:"Receipt",number:receiptNumber,mimeType:"application/pdf",bytes:new Binary(receipt)});
      } else {
        await put("tasks",`payment:verify:${paymentId}:${owner._id}`,{title:"Verify demo customer payment",assigneeId:owner._id,bookingId,status:"To do",dueAt:now});
        await put("notifications",prefix+":alert",{recipient:owner._id,title:"Demo customer payment needs review",recordId:bookingId,read:false});
      }
    }
  };
  if (transaction) await insert(transaction);
  else await transact(insert);
}
