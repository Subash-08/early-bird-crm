import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { Actor } from "../src/lib/domain";

let repl: MongoMemoryReplSet;
let dbmod: any;
let quote: any;
let crm: any;
const owner: Actor = {
  id: "owner-1",
  authId: "auth-owner",
  org: "test-agency",
  name: "Owner",
  role: "owner",
};
const sales: Actor = {
  id: "sales-1",
  authId: "auth-sales",
  org: "test-agency",
  name: "Sales",
  role: "sales",
};
const due = new Date(Date.now() + 86400000).toISOString();

beforeAll(async () => {
  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = repl.getUri();
  process.env.MONGODB_DB_NAME = "quote_flow";
  process.env.APP_ORG_ID = "test-agency";
  dbmod = await import("../src/server/db");
  quote = await import("../src/server/quotes");
  crm = await import("../src/server/crm");
  await dbmod.indexes();
  const staff = await dbmod.collection("staff");
  await staff.insertMany([
    {
      _id: owner.id,
      org: owner.org,
      version: 1,
      authId: owner.authId,
      name: owner.name,
      email: "owner@test.local",
      role: "owner",
      status: "active",
    },
    {
      _id: sales.id,
      org: sales.org,
      version: 1,
      authId: sales.authId,
      name: sales.name,
      email: "sales@test.local",
      role: "sales",
      status: "active",
    },
  ]);
  await (
    await dbmod.collection("customers")
  ).insertOne({
    _id: "customer-1",
    org: owner.org,
    version: 1,
    name: "Test Couple",
    phone: "+919876543210",
    email: "couple@test.local",
    assigneeId: sales.id,
  });
  await (
    await dbmod.collection("enquiries")
  ).insertOne({
    _id: "enquiry-1",
    org: owner.org,
    version: 1,
    customerId: "customer-1",
    assigneeId: sales.id,
    destination: "Munnar",
    source: "Phone",
    stage: "Gathering details",
    firstContactAt: new Date().toISOString(),
    dateMode: "Exact",
    departure: "2027-02-10",
    returnDate: "2027-02-13",
    travelPreference: "",
    adults: 2,
    childrenAges: "",
    infants: 0,
    budget: "50000",
    budgetBasis: "Total",
    services: "Hotel and car",
    serviceResponsibility: "Agency arranged",
    hotelPreference: "Comfort hotel",
    rooms: "1 double",
    pickup: "Kochi Airport",
    dropoff: "Kochi Airport",
    specialRequirements: "",
    notes: "",
    reason: "",
    nextAction: "",
    nextFollowUp: "",
    contactOutcome: "Connected",
    reviewNeeded: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}, 900000);
afterAll(async () => {
  if (dbmod) await (await dbmod.client()).close();
  if (repl) await repl.stop();
}, 30000);

describe("quotation workflow integration", () => {
  it("adds the held-package demo once and preserves later edits", async () => {
    const { seedHeldPackage } = await import("../scripts/demo-held-package");
    const customers = await dbmod.collection("customers");
    await customers.updateOne({ _id: "demo:customer:aditi", org: owner.org }, {
      $setOnInsert: { version: 1, demoSeed: true, name: "Sample Aditi" },
    }, { upsert: true });
    const staff = await dbmod.collection("staff");
    const args = [owner.org, await staff.findOne({_id:sales.id}), await staff.findOne({_id:owner.id})] as const;
    await seedHeldPackage(...args);
    const id = `demo:${owner.org}:simple-hold`;
    const quotes = await dbmod.collection("quotes");
    await quotes.updateOne({ _id: id }, { $set: { decisionReason: "Edited by tester" } });
    await seedHeldPackage(...args);
    expect(await quotes.countDocuments({ _id: id })).toBe(1);
    expect(await quotes.findOne({ _id: id })).toMatchObject({ status: "On hold", decisionReason: "Edited by tester" });
    expect(await (await dbmod.collection("tasks")).countDocuments({quoteId:id})).toBe(1);
    await customers.deleteOne({ _id: "demo:customer:aditi", org: owner.org });
  });

  it("allows a teammate to draft but never overwrite internal fields or approve", async () => {
    const team = { ...sales, id: "sales-team" };
    const stranger = { ...sales, id: "sales-stranger" };
    const e = await (await dbmod.collection("enquiries")).findOne({ _id: "enquiry-1" });
    await (await dbmod.collection("enquiries")).insertOne({ ...e, _id: "team-enquiry", collaboratorIds: [team.id] });
    const id = await quote.requestQuote(team, { enquiryId: "team-enquiry", requestNote: "Private Owner note", requestedDueAt: due });
    const q = await (await dbmod.collection("quotes")).findOne({ _id: id });
    const visible = (await crm.snapshot(team, "quotations")).quotes.find((row: { _id: string }) => row._id === id);
    expect(visible.content.internalNotes).toBe("");
    const content = { ...q.content, title: "Team draft", internalNotes: "Attempted overwrite" };
    await expect(quote.saveQuote(stranger, content, id, 1)).rejects.toThrow("not assigned");
    await quote.saveQuote(team, content, id, 1);
    const saved = await (await dbmod.collection("quotes")).findOne({ _id: id });
    expect(saved).toMatchObject({ assigneeId: sales.id, status: "Draft", content: { title: "Team draft", internalNotes: "Private Owner note" } });
    const templateId = await quote.saveTemplate(owner, { name: "Munnar honeymoon", destination: q.content.destinations, content: {
      ...q.content, internalNotes: "Private template note", customerNotes: "Customer-specific information", validUntil: "2027-01-01",
    } });
    await expect(quote.packageTemplateWorkspace(team, templateId, 1, "")).rejects.toThrow("Owner");
    const page = await quote.packageTemplateWorkspace(owner, "", 1, "honeymoon");
    expect(page.templates).toMatchObject([{ _id: templateId, name: "Munnar honeymoon", active: true }]);
    expect(page.templates?.[0].content).toBeUndefined();
    const { template } = await quote.packageTemplateWorkspace(owner, templateId, 1, "");
    expect(template?.content).toMatchObject({ startDate: "", validUntil: "", internalNotes: "", advanceAmount: "0" });
    await quote.applyTemplate(team, { quoteId: id, version: 2, templateId });
    const applied = await (await dbmod.collection("quotes")).findOne({ _id: id });
    expect(applied.content).toMatchObject({ startDate: q.content.startDate, validUntil: "", internalNotes: "Private Owner note", customerNotes: "" });
    await quote.saveTemplate(owner, { id: templateId, version: template?.version, name: "Munnar honeymoon", destination: q.content.destinations, active: false, content: template?.content });
    await expect(quote.applyTemplate(team, { quoteId: id, version: 3, templateId })).rejects.toThrow("unavailable");
    await expect(quote.approveQuote(team, { quoteId: id, version: 2 })).rejects.toThrow("Owner");
    await (await dbmod.collection("enquiries")).updateOne({ _id: "team-enquiry" }, { $set: { collaboratorIds: [] } });
    await expect(quote.saveQuote(team, content, id, 3)).rejects.toThrow("not assigned");
  });

  it("requires confirmation before applying a different destination template", async () => {
    const enquiries = await dbmod.collection("enquiries");
    const original = await enquiries.findOne({ _id: "enquiry-1" });
    await enquiries.insertOne({ ...original, _id: "destination-override", destination: "Wayanad" });
    const quoteId = await quote.requestQuote(sales, { enquiryId: "destination-override", requestedDueAt: due });
    const quotes = await dbmod.collection("quotes");
    const draft = await quotes.findOne({ _id: quoteId });
    const templateId = await quote.saveTemplate(owner, { name: "Bali test", destination: "Bali",
      content: { ...draft.content, destinations: "Bali", title: "Bali test package" } });
    const apply = { quoteId, version: draft.version, templateId };
    await expect(quote.applyTemplate(sales, apply)).rejects.toThrow("Confirm changing this quotation from Wayanad to Bali");
    await expect(quote.applyTemplate(sales, { ...apply, confirmDestination: "Kashmir" })).rejects.toThrow("Confirm changing");
    await quote.applyTemplate(sales, { ...apply, confirmDestination: "Bali" });
    expect(await quotes.findOne({ _id: quoteId })).toMatchObject({ content: { destinations: "Bali", title: "Bali test package", adults: draft.content.adults } });
    expect((await enquiries.findOne({ _id: "destination-override" })).destination).toBe("Wayanad");
  });

  it("lets assigned Sales create a revision and request Owner review without approving",async()=>{
    const quotes=await dbmod.collection("quotes");
    const base=await quotes.findOne({});
    const enquiry=await(await dbmod.collection("enquiries")).findOne({_id:"enquiry-1"});
    await(await dbmod.collection("enquiries")).insertOne({...enquiry,_id:"sales-revision-enquiry"});
    const source={...base,_id:"sales-revision-source",groupId:"sales-revision-source",quoteNumber:"EB-Q-SALES-REVISION",status:"Changes requested",assigneeId:sales.id,enquiryId:"sales-revision-enquiry",quoteVersion:1,version:1};
    await quotes.insertOne(source);
    await expect(quote.reviseQuote({...sales,id:"outsider"},{quoteId:source._id,reason:"Change hotel"})).rejects.toThrow("not assigned");
    await expect(quote.reviseQuote({...sales,role:"operations"},{quoteId:source._id,reason:"Change hotel"})).rejects.toThrow("Operations");
    const next=await quote.reviseQuote(sales,{quoteId:source._id,reason:"Upgrade hotel and add sightseeing"});
    const draft=await quotes.findOne({_id:next});
    expect(draft).toMatchObject({quoteNumber:source.quoteNumber,quoteVersion:2,status:"Draft"});
    await expect(quote.approveQuote(sales,{quoteId:next,version:1})).rejects.toThrow("Owner");
    await expect(quote.submitQuoteReview({...sales,id:"outsider"},{quoteId:next,version:1})).rejects.toThrow("not assigned");
    await quote.submitQuoteReview(sales,{quoteId:next,version:1});
    const submitted=await quotes.findOne({_id:next});
    expect(submitted.status).toBe("Draft");expect(submitted.reviewRequestedById).toBe(sales.id);
    await quote.submitQuoteReview(sales,{quoteId:next,version:submitted.version});
    expect(await(await dbmod.collection("notifications")).countDocuments({recordId:next,recipient:owner.id})).toBe(1);
    expect(await(await dbmod.collection("tasks")).findOne({quoteId:next,assigneeId:owner.id,title:"Review quotation draft"})).not.toBeNull();
    await expect(quote.reviseQuote(sales,{quoteId:next,reason:"Duplicate version"})).rejects.toThrow("current draft");
  });

  it("keeps a returned quote waiting through edits and template changes until Sales sends it back", async () => {
    const enquiries = await dbmod.collection("enquiries");
    const original = await enquiries.findOne({ _id: "enquiry-1" });
    await enquiries.insertOne({ ...original, _id: "returned-quote-enquiry" });
    const quoteId = await quote.requestQuote(sales, { enquiryId: "returned-quote-enquiry", requestedDueAt: due });
    const quotes = await dbmod.collection("quotes");
    const start = await quotes.findOne({ _id: quoteId });
    await quote.returnQuote(owner, { quoteId, version: start.version, reason: "Confirm room type", dueAt: due });
    const returned = await quotes.findOne({ _id: quoteId });
    await quote.saveQuote(sales, { ...returned.content, title: "Updated room plan" }, quoteId, returned.version);
    const saved = await quotes.findOne({ _id: quoteId });
    expect(saved).toMatchObject({ status: "Needs information", missingInformation: "Confirm room type" });
    const templateId = await quote.saveTemplate(owner, { name: "Room plan", destination: saved.content.destinations, content: saved.content });
    await quote.applyTemplate(sales, { quoteId, version: saved.version, templateId, replace: true });
    const applied = await quotes.findOne({ _id: quoteId });
    expect(applied).toMatchObject({ status: "Needs information" });
    const resubmit = { quoteId, version: applied.version, note: "Room type confirmed", dueAt: due };
    await quote.resubmitQuote(sales, resubmit);
    await expect(quote.resubmitQuote(sales, resubmit)).rejects.toThrow("not waiting for information");
    expect(await quotes.findOne({ _id: quoteId })).toMatchObject({ status: "Requested", missingInformation: "" });
    expect(await (await dbmod.collection("notifications")).findOne({
      _id: `quote-resubmit:${quoteId}:${applied.version}:${owner.id}`,
    })).toMatchObject({ recordId: quoteId, recipient: owner.id });
  });

  it("persists request, approval, PDF, sharing and exact-option acceptance", async () => {
    const quoteId = await quote.requestQuote(sales, {
      enquiryId: "enquiry-1",
      requestNote: "Comfort honeymoon package",
      requestedDueAt: due,
    });
    let q = await (await dbmod.collection("quotes")).findOne({ _id: quoteId });
    expect(q.status).toBe("Requested");
    expect(
      await (
        await dbmod.collection("tasks")
      ).countDocuments({ quoteId, title: "Prepare quotation" }),
    ).toBe(1);
    const content = {
      ...q.content,
      services: ["Accommodation", "Car / transfer"],
      itinerary: [
        {
          id: "day-1",
          day: 1,
          date: "2027-02-10",
          title: "Arrival",
          city: "Munnar",
          activities: "Arrival and sightseeing",
          transfers: "Private car",
          stay: "Comfort Hotel",
          meals: "Dinner",
          notes: "",
        },
      ],
      stays: [
        {
          id: "stay-1",
          optionId: "option-1",
          city: "Munnar",
          property: "Comfort Hotel",
          checkIn: "2027-02-10",
          checkOut: "2027-02-13",
          roomType: "Deluxe",
          rooms: 1,
          occupancy: "Double",
          mealPlan: "Breakfast",
          extraBed: "",
          notes: "",
        },
      ],
      transport: [
        {
          id: "leg-1",
          optionId: "option-1",
          mode: "Car",
          responsibility: "Agency arranged",
          from: "Kochi Airport",
          to: "Munnar",
          date: "2027-02-10",
          time: "09:30",
          timeZone: "Asia/Kolkata",
          provider: "",
          reference: "",
          passengers: "2",
          details: "Private sedan",
          chargeIncluded: true,
        },
      ],
      options: [
        {
          id: "option-1",
          name: "Comfort",
          description: "Hotel and private car",
          hotel: "Comfort Hotel",
          mealPlan: "Breakfast",
          priceBasis: "Total package",
          quantity: 1,
          unitPrice: "48000",
          discount: "0",
          taxLabel: "",
          taxAmount: "0",
          internalCost: "38000",
          notes: "owner only",
        },
      ],
      inclusions: ["Hotel", "Private car"],
      exclusions: ["Customer flights"],
      currency: "INR",
      advanceAmount: "0",
      advanceDue: "",
      balanceTerms: "",
      validUntil: "2027-01-31",
      cancellationTerms: "Actual supplier cancellation charges apply.",
      internalNotes: "supplier cost note",
    };
    content.options.push({ ...content.options[0], id: "option-2", name: "Premium" });
    content.stays.push({ ...content.stays[0], id: "stay-2", optionId: "option-2", property: "Premium Hotel" });
    await quote.saveQuote(owner, content, quoteId, q.version);
    q = await (await dbmod.collection("quotes")).findOne({ _id: quoteId });
    await quote.approveQuote(owner, { quoteId, version: q.version });
    q = await (await dbmod.collection("quotes")).findOne({ _id: quoteId });
    expect(q.status).toBe("Approved");
    expect(q.pdfStatus).toBe("Ready");
    expect(q.snapshot.paymentHandledInBooking).toBe(true);
    expect(q.snapshot.content.options[0].internalCost).toBeUndefined();
    expect(
      await (await dbmod.collection("documents")).countDocuments({ quoteId }),
    ).toBe(1);
    const document = await (await dbmod.collection("documents")).findOne({ quoteId });
    expect(document).toMatchObject({ storage: "snapshot", quoteVersion: q.quoteVersion });
    expect(document.data).toBeUndefined();
    const { buildQuotePdf, brandedQuoteSnapshot } = await import("../src/server/quote-pdf");
    const download = await buildQuotePdf(await brandedQuoteSnapshot(q.snapshot, q.org));
    expect(Buffer.from(download.subarray(0, 5)).toString()).toBe("%PDF-");
    expect(await (await dbmod.collection("quotes")).findOne({ _id: quoteId })).toMatchObject({ status: "Approved" });
    await expect(quote.decideQuote(sales, { quoteId, version: q.version, decision: "Rejected",
      decidedAt: new Date().toISOString(), channel: "Phone", reason: "Customer declined" }))
      .rejects.toThrow("before the customer decision");
    const salesSnap = await crm.snapshot(sales);
    expect(
      salesSnap.quotes[0].content.options[0].internalCostMinor,
    ).toBeUndefined();
    expect(salesSnap.quotes[0].internalCostTotalMinor).toBeUndefined();
    await quote.shareQuote(sales, {
      quoteId,
      version: q.version,
      channel: "WhatsApp",
      sharedAt: new Date().toISOString(),
      reference: "Manual share",
      followUpAt: due,
      note: "Sent by staff",
    });
    q = await (await dbmod.collection("quotes")).findOne({ _id: quoteId });
    expect(q.status).toBe("Sent");
    await expect(quote.decideQuote(sales, {
      quoteId, version: q.version, decision: "Accepted", selectedOptionId: "option-1",
      decidedAt: "2027-02-01T09:00:00.000Z", channel: "WhatsApp", reference: "Expired quote",
    })).rejects.toThrow("expired");
    await quote.decideQuote(sales, {
      quoteId,
      version: q.version,
      decision: "Accepted",
      selectedOptionId: "option-1",
      decidedAt: new Date().toISOString(),
      channel: "WhatsApp",
      reference: "Customer message",
      reason: "Confirmed option 1",
    });
    q = await (await dbmod.collection("quotes")).findOne({ _id: quoteId });
    expect(q.status).toBe("Accepted");
    expect(q.selectedOptionId).toBe("option-1");
    const acceptanceAlert = await (await dbmod.collection("notifications")).findOne({
      _id: `quote-accepted:${quoteId}:${owner.id}`, org: owner.org, recipient: owner.id,
    });
    expect(acceptanceAlert).toMatchObject({ recordId: quoteId, read: false });
    const bookings = await import("../src/server/bookings");
    const bookingId = await bookings.convertAcceptedQuote(sales, { quoteId });
    expect(await bookings.convertAcceptedQuote(sales, { quoteId })).toBe(bookingId);
    const booking = await (await dbmod.collection("bookings")).findOne({ _id: bookingId });
    expect(booking).toMatchObject({ requiredAdvanceMinor: 0, paymentTracking: true, status: "Ready for coordination" });
    const enquiryAfterBooking = await crm.enquiryActivity(sales, "enquiry-1");
    expect(enquiryAfterBooking).toMatchObject({ enquiry: { nextAction: "" }, bookingNextAction: "Start the service checklist" });
    await expect(bookings.releaseOperations(owner, { bookingId, version: booking.version, coordinationMode: "direct", operationsAssigneeIds: [] })).rejects.toThrow("Issue the customer invoice");
    await bookings.issueInvoice(owner, {bookingId, bookingVersion: booking.version});
    const issuedBooking = await (await dbmod.collection("bookings")).findOne({_id: bookingId});
    await bookings.releaseOperations(owner, { bookingId, version: issuedBooking.version, coordinationMode: "direct", operationsAssigneeIds: [] });
    const operations = await import("../src/server/operations");
    expect(await operations.copyPackageServices(sales, { bookingId })).toBe(2);
    expect(await operations.copyPackageServices(sales, { bookingId })).toBe(0);
    const services = await (await dbmod.collection("arrangements")).find({ bookingId }).toArray();
    expect(services).toHaveLength(2);
    expect(services.some((service: { title: string }) => service.title === "Premium Hotel")).toBe(false);
    expect(services).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "Hotel", title: "Comfort Hotel", confirmationStatus: "Draft", supplierId: "" }),
      expect.objectContaining({ type: "Car", confirmationStatus: "Draft", supplierId: "" }),
    ]));
    await (await dbmod.collection("bookings")).updateOne({ _id: bookingId }, { $set: { status: "Trip completed" } });
    expect((await quote.enquiryQuoteWorkspace(sales, quoteId)).booking?.status).toBe("Trip completed");
    expect((await crm.enquiryActivity(sales, "enquiry-1")).booking?.status).toBe("Trip completed");
    const quoteRows = await dbmod.collection("quotes");
    await quoteRows.insertOne({ ...q, _id: "quote-change-demo", groupId: "quote-change-demo", quoteNumber: "EB-Q-CHANGE-DEMO", version: 1, status: "Sent", selectedOptionId: "" });
    await quote.decideQuote(sales, {
      quoteId: "quote-change-demo", version: 1, decision: "Changes requested",
      decidedAt: new Date().toISOString(), channel: "Phone", reference: "Customer call", reason: "Use a different houseboat",
    });
    const changed = await quoteRows.findOne({ _id: "quote-change-demo" });
    expect(changed).toMatchObject({ status: "Changes requested", decisionReason: "Use a different houseboat", selectedOptionId: "" });
    expect(await (await dbmod.collection("tasks")).countDocuments({ quoteId: changed._id, title: "Review quotation change request" })).toBe(1);
    expect(
      (
        await (
          await dbmod.collection("enquiries")
        ).findOne({ _id: "enquiry-1" })
      ).stage,
    ).toBe("Won");
  }, 60000);

  it("seeds one repeat trip, revises the booked package and keeps verified money on the same booking", async () => {
    const { seedBookedPackage } = await import("../scripts/demo-booked-package");
    const bookings = await import("../src/server/bookings");
    const customers = await dbmod.collection("customers");
    await customers.insertOne({_id:"demo:customer:ananya",org:owner.org,version:1,demoSeed:true,name:"Sample customer",phone:"+919000000001"});
    const staff = await dbmod.collection("staff");
    const args = [owner.org, await staff.findOne({_id:sales.id}), await staff.findOne({_id:owner.id})] as const;
    await seedBookedPackage(...args);
    await seedBookedPackage(...args);
    const prefix = "demo:" + owner.org + ":priced-package";
    const bookingId = prefix + ":booking";
    const rows = await dbmod.collection("bookings");
    const invoices = await dbmod.collection("invoices");
    expect(await rows.countDocuments({quoteGroupId:prefix})).toBe(1);
    const original = await rows.findOne({_id:bookingId});
    expect(original).toMatchObject({totalMinor:4200000, verifiedPaidMinor:500000, outstandingMinor:3700000});
    const versionId = await quote.reviseQuote(owner,{quoteId:original.quoteId,reason:"Add a day trip"});
    const changed = await rows.findOne({_id:bookingId});
    await expect(bookings.issueInvoice(owner,{bookingId,bookingVersion:changed.version})).rejects.toThrow("Finish the package change");
    const quotes = await dbmod.collection("quotes");
    let draft = await quotes.findOne({_id:versionId});
    draft.content.options[0].priceItems.push({name:"Day trip",amount:"3000"});
    await quote.saveQuote(owner,draft.content,versionId,draft.version);
    draft = await quotes.findOne({_id:versionId});
    await quote.approveQuote(owner,{quoteId:versionId,version:draft.version});
    draft = await quotes.findOne({_id:versionId});
    const share = {quoteId:versionId,version:draft.version,channel:"Printed",sharedAt:new Date().toISOString(),followUpAt:""};
    await rows.updateOne({_id:bookingId}, {$set:{status:"Cancellation pending refund"}});
    expect((await quote.enquiryQuoteWorkspace(sales, versionId)).quote.revisionPaused).toBe(true);
    await expect(quote.shareQuote(sales, share)).rejects.toThrow("revision is paused");
    await rows.updateOne({_id:bookingId}, {$set:{status:original.status}});
    await quote.shareQuote(sales, share);
    draft = await quotes.findOne({_id:versionId});
    const acceptance = {quoteId:versionId,version:draft.version,decision:"Accepted",decidedAt:new Date().toISOString(),channel:"Phone",reference:"Fictional confirmation"};
    const payments = await dbmod.collection("payments");
    const settlement = await dbmod.collection("settlementEntries");
    await payments.insertOne({_id:"temporary-overpayment",org:owner.org,version:1,bookingId,status:"Verified",amountMinor:3800000});
    await settlement.insertOne({_id:"temporary-refund",org:owner.org,version:1,bookingId,status:"Posted",kind:"Refund approved",baseMinor:100000,amountMinor:100000});
    await expect(quote.decideQuote(sales, acceptance)).rejects.toThrow("existing refund commitments");
    expect(await rows.findOne({_id:bookingId})).toMatchObject({totalMinor:4200000,packageChangePending:true});
    await payments.deleteOne({_id:"temporary-overpayment"});
    await settlement.deleteOne({_id:"temporary-refund"});
    await quote.decideQuote(sales, acceptance);
    const updated = await rows.findOne({_id:bookingId});
    expect(updated).toMatchObject({quoteId:versionId,quoteVersion:3,totalMinor:4500000,verifiedPaidMinor:500000,outstandingMinor:4000000,packageChangePending:false});
    expect(await invoices.findOne({bookingId})).toMatchObject({status:"Draft",totalMinor:4500000});
    expect(await bookings.convertAcceptedQuote(sales,{quoteId:versionId})).toBe(bookingId);
    expect(await (await dbmod.collection("bookingAgreementHistory")).countDocuments({bookingId})).toBe(1);
    await bookings.issueInvoice(owner,{bookingId,bookingVersion:updated.version});
    const issued = await invoices.findOne({ bookingId, status: "Issued" });
    const revisedId = await quote.reviseQuote(owner,{quoteId:versionId,reason:"Clarify the hotel arrival instructions"});
    let revision = await quotes.findOne({ _id: revisedId });
    await quote.saveQuote(owner, { ...revision.content, summary: "Updated arrival instructions" }, revisedId, revision.version);
    revision = await quotes.findOne({ _id: revisedId });
    await quote.approveQuote(owner, { quoteId: revisedId, version: revision.version });
    revision = await quotes.findOne({ _id: revisedId });
    await quote.shareQuote(sales, { quoteId: revisedId, version: revision.version, channel: "Printed", sharedAt: new Date().toISOString(), followUpAt: "" });
    revision = await quotes.findOne({ _id: revisedId });
    await quote.decideQuote(sales, { quoteId: revisedId, version: revision.version, decision: "Accepted", decidedAt: new Date().toISOString(), channel: "Phone", reference: "Customer confirms instructions" });
    expect(await invoices.findOne({ _id: issued._id })).toMatchObject({ status: "Issued", documentId: issued.documentId, invoiceNumber: issued.invoiceNumber });
    expect(await rows.findOne({ _id: bookingId })).toMatchObject({ quoteId: revisedId, verifiedPaidMinor: 500000, totalMinor: 4500000 });
    expect(await bookings.convertAcceptedQuote(sales, { quoteId: revisedId })).toBe(bookingId);
    expect(await (await dbmod.collection("payments")).countDocuments({bookingId,invoiceId:prefix+":invoice"})).toBe(2);
  },60000);

  it("shares a package without dates or prices and requires a priced revision for booking", async () => {
    const enquiries = await dbmod.collection("enquiries");
    const source = await enquiries.findOne({_id:"enquiry-1"});
    await enquiries.insertOne({...source, _id:"enquiry-open-dates", stage:"Gathering details", dateMode:"Unknown",
      departure:null, returnDate:null, travelPreference:null, services:"Sightseeing"});
    const quoteId = await quote.requestQuote(sales,{enquiryId:"enquiry-open-dates",requestedDueAt:due});
    const quotes = await dbmod.collection("quotes");
    let row = await quotes.findOne({_id:quoteId});
    expect(row.content.inclusions).toContain("Services listed in this package, subject to availability.");
    expect(row.content.dateLabel).toBe("");
    await quote.saveQuote(owner,{...row.content, dateLabel: null, services:["Activities"], showPrices:false},quoteId,row.version);
    row = await quotes.findOne({_id:quoteId});
    await quote.approveQuote(owner,{quoteId,version:row.version});
    row = await quotes.findOne({_id:quoteId});
    expect(row).toMatchObject({status:"Approved",pdfStatus:"Ready",snapshot:{content:{validUntil:"",showPrices:false}}});
    await quote.expireQuotes();
    row = await quotes.findOne({_id:quoteId});
    expect(row.status).toBe("Approved");
    await quote.shareQuote(sales,{quoteId,version:row.version,channel:"Printed",sharedAt:new Date().toISOString(),followUpAt:""});
    row = await quotes.findOne({_id:quoteId});
    await quote.decideQuote(sales,{quoteId,version:row.version,decision:"On hold",decidedAt:new Date().toISOString(),channel:"Phone",reason:"Customer needs time"});
    row = await quotes.findOne({_id:quoteId});
    expect(row.status).toBe("On hold");
    expect(await (await dbmod.collection("tasks")).findOne({_id:`quote:hold:${quoteId}`})).toMatchObject({status:"To do"});
    await expect(quote.decideQuote(sales,{quoteId,version:row.version,decision:"Accepted",decidedAt:new Date().toISOString(),channel:"Phone",reference:"Demo"}))
      .rejects.toThrow("Add and share a price");
    await quote.decideQuote(sales,{quoteId,version:row.version,decision:"Changes requested",decidedAt:new Date().toISOString(),channel:"Phone",reason:"Confirm travel dates"});
    expect((await quotes.findOne({_id:quoteId})).status).toBe("Changes requested");
  },60000);

  it("refreshes development quotations twice without duplicating a customer, booking, or payment", async () => {
    const { resetDemoQuotations } = await import("../scripts/reset-demo-quotations");
    const oldEnvironment = process.env.APP_ENV;
    process.env.APP_ENV = "development";
    try {
      const customers = await dbmod.collection("customers");
      const enquiries = await dbmod.collection("enquiries");
      for (const name of ["neha", "sneha", "dev", "aditi", "tanya", "divya", "vikram", "sanjay", "lakshmi"]) {
        const data = { org: owner.org, version: 1, demoSeed: true };
        const customerId = "demo:customer:" + name;
        await customers.insertOne({ ...data, _id: customerId, name });
        await enquiries.insertOne({ ...data, _id: "demo:enquiry:" + name, customerId });
      }
      const staff = await dbmod.collection("staff");
      const salesRow = await staff.findOne({ _id: sales.id });
      const ownerRow = await staff.findOne({ _id: owner.id });
      const count = await customers.countDocuments({ org: owner.org });
      const first = await resetDemoQuotations(owner.org, salesRow, ownerRow);
      const second = await resetDemoQuotations(owner.org, salesRow, ownerRow);
      expect(first.createdQuotes).toBe(11);
      expect(second.statuses).toMatchObject({ Accepted: 2, Sent: 1, Superseded: 1, Expired: 1, "Changes requested": 1 });
      expect(await customers.countDocuments({ org: owner.org })).toBe(count);
      const booking = await (await dbmod.collection("bookings")).findOne({ org: owner.org });
      expect(await (await dbmod.collection("quotes")).findOne({ _id: booking.quoteId })).toMatchObject({ status: "Accepted", quoteVersion: 2 });
      expect(await (await dbmod.collection("invoices")).countDocuments({ org: owner.org })).toBe(1);
      expect(await (await dbmod.collection("payments")).countDocuments({ org: owner.org, bookingId: booking._id })).toBe(2);
      expect(await (await dbmod.collection("documents")).countDocuments({ org: owner.org, data: { $exists: true } })).toBe(0);
    } finally {
      if (oldEnvironment === undefined) delete process.env.APP_ENV;
      else process.env.APP_ENV = oldEnvironment;
    }
  }, 90000);
});
