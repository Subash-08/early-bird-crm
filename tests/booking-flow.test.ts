import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { Actor } from "../src/lib/domain";

let repl: MongoMemoryReplSet;
let dbmod: any;
let bookingApi: any;
let crm: any;
const owner: Actor = {
  id: "owner-1",
  authId: "auth-owner",
  org: "phase3-agency",
  name: "Owner",
  role: "owner",
};
const sales: Actor = {
  id: "sales-1",
  authId: "auth-sales",
  org: "phase3-agency",
  name: "Sales",
  role: "sales",
};
const operations: Actor = {
  id: "ops-1",
  authId: "auth-ops",
  org: "phase3-agency",
  name: "Driver One",
  role: "operations",
};

beforeAll(async () => {
  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = repl.getUri();
  process.env.MONGODB_DB_NAME = "booking_flow";
  process.env.APP_ORG_ID = owner.org;
  dbmod = await import("../src/server/db");
  bookingApi = await import("../src/server/bookings");
  crm = await import("../src/server/crm");
  await dbmod.indexes();
  await (
    await dbmod.collection("staff")
  ).insertMany([
    {
      _id: owner.id,
      org: owner.org,
      version: 1,
      name: owner.name,
      email: "owner@test.local",
      role: "owner",
      status: "active",
    },
    {
      _id: sales.id,
      org: sales.org,
      version: 1,
      name: sales.name,
      email: "sales@test.local",
      role: "sales",
      status: "active",
    },
    {
      _id: operations.id,
      org: operations.org,
      version: 1,
      name: operations.name,
      email: "ops@test.local",
      role: "operations",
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
    address: "Kochi",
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
    stage: "Won",
  });
  const option = {
    id: "comfort",
    name: "Comfort",
    description: "Hotel and private car",
    internalCost: "private cost",
    quantity: 1,
    unitPriceMinor: 5000000,
    discountMinor: 0,
    taxAmountMinor: 0,
    subtotalMinor: 5000000,
    totalMinor: 5000000,
  };
  await (
    await dbmod.collection("quotes")
  ).insertOne({
    _id: "quote-1",
    org: owner.org,
    version: 5,
    groupId: "group-1",
    quoteNumber: "EB-Q-2027-0001",
    quoteVersion: 1,
    status: "Accepted",
    assigneeId: sales.id,
    approvedById: owner.id,
    enquiryId: "enquiry-1",
    customerId: "customer-1",
    selectedOptionId: "comfort",
    decisionAt: "2027-01-01T10:00:00.000Z",
    acceptedSnapshot: {
      approvedAt: "2027-01-01T09:00:00.000Z",
      content: {
        title: "Munnar escape",
        destinations: "Munnar",
        startDate: "2027-02-10",
        endDate: "2027-02-13",
        adults: 2,
        childrenAges: "",
        infants: 0,
        currency: "INR",
        advanceAmountMinor: 1000000,
        balanceTerms: "Balance before travel",
        services: ["Accommodation", "Car / transfer"],
        inclusions: ["Breakfast"],
        exclusions: ["Personal expenses"],
        internalNotes: "never expose this note",
        options: [option],
        stays: [{ id: "stay-1", optionId: "comfort", property: "Hill Hotel" }],
        transport: [
          {
            id: "leg-1",
            optionId: "comfort",
            mode: "Car",
            responsibility: "Agency arranged",
          },
        ],
      },
    },
  });
}, 120000);

afterAll(async () => {
  if (dbmod) await (await dbmod.client()).close();
  if (repl) await repl.stop();
}, 30000);

describe("Phase 3 booking and verified advance", () => {
  it("converts once, blocks partial release, verifies remaining advance and releases one checklist", async () => {
    const bookingId = await bookingApi.convertAcceptedQuote(sales, {
      quoteId: "quote-1",
    });
    expect(
      await bookingApi.convertAcceptedQuote(sales, { quoteId: "quote-1" }),
    ).toBe(bookingId);
    expect(
      await (
        await dbmod.collection("bookings")
      ).countDocuments({ quoteId: "quote-1" }),
    ).toBe(1);
    let booking = await (
      await dbmod.collection("bookings")
    ).findOne({ _id: bookingId });
    await (await dbmod.collection("invoiceTemplates")).insertOne({
      _id: "invoice-template-1",
      org: owner.org,
      version: 1,
      versionNumber: 1,
      active: true,
      includeTravelSummary: true,
    });
    await expect(bookingApi.previewBookingInvoice(sales, bookingId)).rejects.toThrow("Owner access");
    const proof = await bookingApi.previewBookingInvoice(owner, bookingId);
    expect(Buffer.from(proof.subarray(0, 5)).toString()).toEqual("%PDF-");
    const draft = await (await dbmod.collection("invoices")).findOne({ bookingId });
    expect(draft).toMatchObject({ status: "Draft" });
    expect(draft.invoiceNumber).toBeUndefined();
    const { saveInvoiceDraft } = await import("../src/server/invoices");
    const draftUpdate = {
      invoiceId: draft._id, bookingId, version: draft.version, taxMode: "No GST",
      copyLabels: ["Customer copy"],
      payer: { name: "Updated invoice buyer", billingAddress: "Invoice billing address", phone: "+919876543210", taxId: "", deliveryAddress: "" },
      lines: [{ id: "inline-charge", kind: "Charge", description: "Edited package particulars", quantity: "1", unitPrice: String(booking.totalMinor / 100), gstRate: 0 }],
    };
    await expect(saveInvoiceDraft(sales, draftUpdate)).rejects.toThrow("Owner access");
    await saveInvoiceDraft(owner, draftUpdate);
    expect(await (await dbmod.collection("bookings")).findOne({ _id: bookingId }))
      .toMatchObject({ payer: { name: "Updated invoice buyer", billingAddress: "Invoice billing address" } });
    await expect(saveInvoiceDraft(owner, draftUpdate)).rejects.toThrow("Invoice changed");
    booking = await (await dbmod.collection("bookings")).findOne({ _id: bookingId });
    const latestDraft = await (await dbmod.collection("invoices")).findOne({ _id: draft._id });
    await saveInvoiceDraft(owner, { ...draftUpdate, version: latestDraft.version,
      lines: [{ ...draftUpdate.lines[0], unitPrice: "1" }] });
    await expect(bookingApi.issueInvoice(owner, { bookingId, bookingVersion: booking.version })).rejects.toThrow("match");
    const mismatched = await (await dbmod.collection("invoices")).findOne({ _id: draft._id });
    await saveInvoiceDraft(owner, { ...draftUpdate, version: mismatched.version });
    booking = await (await dbmod.collection("bookings")).findOne({ _id: bookingId });
    await bookingApi.issueInvoice(owner, {
      bookingId,
      bookingVersion: booking.version,
    });
    booking = await (
      await dbmod.collection("bookings")
    ).findOne({ _id: bookingId });
    expect(booking.invoiceStatus).toBe("Issued");
    const salesSnapshot = await bookingApi.phase3Snapshot(sales);
    expect(JSON.stringify(salesSnapshot.invoices)).not.toContain("never expose this note");
    expect(JSON.stringify(salesSnapshot.invoices)).not.toContain("private cost");
    expect(salesSnapshot.invoices[0].snapshot.travelSummary.selectedOptionName).toBe("Comfort");

    const first = await bookingApi.submitPayment(sales, {
      bookingId,
      amount: "4000",
      currency: "INR",
      receivedAt: new Date().toISOString(),
      method: "UPI",
      reference: "UPI-PART-1",
      payerName: "Test Couple",
      note: "",
      evidenceName: "",
      evidenceType: "",
      evidenceBase64: "",
    });
    let payment = await (
      await dbmod.collection("payments")
    ).findOne({ _id: first });
    await bookingApi.decidePayment(owner, {
      paymentId: first,
      version: payment.version,
      decision: "Verified",
      reason: "Bank statement matched",
    });
    booking = await (
      await dbmod.collection("bookings")
    ).findOne({ _id: bookingId });
    expect(booking.status).toBe("Awaiting advance");
    await expect(
      bookingApi.releaseOperations(owner, {
        bookingId,
        version: booking.version,
        operationsAssigneeIds: [operations.id],
        overrideReason: "",
      }),
    ).rejects.toThrow("release reason");

    const second = await bookingApi.submitPayment(sales, {
      bookingId,
      amount: "6000",
      currency: "INR",
      receivedAt: new Date().toISOString(),
      method: "Bank transfer",
      reference: "BANK-PART-2",
      payerName: "Test Couple",
      note: "",
      evidenceName: "",
      evidenceType: "",
      evidenceBase64: "",
    });
    payment = await (
      await dbmod.collection("payments")
    ).findOne({ _id: second });
    await bookingApi.decidePayment(owner, {
      paymentId: second,
      version: payment.version,
      decision: "Verified",
      reason: "Reference matched",
    });
    booking = await (
      await dbmod.collection("bookings")
    ).findOne({ _id: bookingId });
    expect(booking.status).toBe("Ready for operations release");
    expect(booking.verifiedPaidMinor).toBe(1000000);
    await expect(
      bookingApi.submitPayment(sales, {
        bookingId,
        amount: "100",
        currency: "INR",
        receivedAt: new Date().toISOString(),
        method: "UPI",
        reference: "BANK-PART-2",
        payerName: "Test Couple",
        note: "",
        evidenceName: "",
        evidenceType: "",
        evidenceBase64: "",
      }),
    ).rejects.toThrow("already recorded");

    await bookingApi.releaseOperations(owner, {
      bookingId,
      version: booking.version,
      operationsAssigneeIds: [operations.id],
      overrideReason: "",
    });
    const taskCount = await (
      await dbmod.collection("tasks")
    ).countDocuments({ bookingId, assigneeId: operations.id });
    booking = await (
      await dbmod.collection("bookings")
    ).findOne({ _id: bookingId });
    await bookingApi.releaseOperations(owner, {
      bookingId,
      version: booking.version,
      operationsAssigneeIds: [operations.id],
      overrideReason: "",
    });
    expect(
      await (
        await dbmod.collection("tasks")
      ).countDocuments({ bookingId, assigneeId: operations.id }),
    ).toBe(taskCount);
    expect(taskCount).toBeGreaterThan(0);

    const opsSnapshot = await crm.snapshot(operations);
    expect(opsSnapshot.bookings).toHaveLength(1);
    expect(opsSnapshot.bookings[0].totalMinor).toBeUndefined();
    expect(opsSnapshot.payments).toEqual([]);
    expect(opsSnapshot.invoices).toEqual([]);

    const dashboardSnapshot = await crm.snapshot(owner, "dashboard");
    expect(dashboardSnapshot.scope).toBe("dashboard");
    expect(dashboardSnapshot.bookings).toEqual([]);
    expect(dashboardSnapshot.payments).toEqual([]);
    expect(dashboardSnapshot.invoices).toEqual([]);

    const bookingSnapshot = await crm.snapshot(owner, "bookings");
    expect(bookingSnapshot.scope).toBe("bookings");
    expect(bookingSnapshot.bookings).toHaveLength(1);
    expect(bookingSnapshot.pagination.total).toBe(1);
    expect(bookingSnapshot.pagination.pageSize).toBe(20);
    expect(bookingSnapshot.arrangements).toEqual([]);
    expect(bookingSnapshot.tripSegments).toEqual([]);

    const filteredBookingSnapshot = await crm.snapshot(owner, "bookings", {
      page: 1,
      pageSize: 10,
      status: "Cancelled",
    });
    expect(filteredBookingSnapshot.bookings).toEqual([]);
    expect(filteredBookingSnapshot.pagination.total).toBe(0);

    const customer = await crm.customerDetail(sales, "customer-1");
    expect(customer.customer.name).toBe("Test Couple");
    expect(customer.bookings).toHaveLength(1);
    expect(customer.invoices).toHaveLength(1);
    await expect(crm.customerDetail(operations, "customer-1")).rejects.toThrow("403");

    payment = await (
      await dbmod.collection("payments")
    ).findOne({ _id: second });
    await bookingApi.reversePayment(owner, {
      paymentId: second,
      version: payment.version,
      reason: "Bank reversed the transfer",
    });
    booking = await (
      await dbmod.collection("bookings")
    ).findOne({ _id: bookingId });
    expect(booking.operationsReleased).toBe(true);
    expect(booking.financialException).toBe(true);
    await (await dbmod.collection("bookings")).updateOne({ _id: bookingId }, {
      $set: { verifiedPaidMinor: 999999, outstandingMinor: 0, unappliedCreditMinor: 999999 },
    });
    const focused = await crm.snapshot(owner, "bookings", { recordId: bookingId });
    expect(focused.payments.find((row: { _id: string }) => row._id === second)?.status).toBe("Reversed");
    expect(focused.bookings[0]).toMatchObject({
      verifiedPaidMinor: booking.verifiedPaidMinor, outstandingMinor: booking.outstandingMinor,
      unappliedCreditMinor: booking.unappliedCreditMinor,
    });
    await (await dbmod.collection("bookings")).updateOne({ _id: bookingId }, {
      $set: { verifiedPaidMinor: booking.verifiedPaidMinor, outstandingMinor: booking.outstandingMinor, unappliedCreditMinor: booking.unappliedCreditMinor },
    });
    expect(
      await (
        await dbmod.collection("tasks")
      ).countDocuments({ bookingId, title: /Resolve payment reversal/ }),
    ).toBe(1);
    expect(
      await (
        await dbmod.collection("financeDocuments")
      ).countDocuments({ bookingId }),
    ).toBe(3);
  }, 120000);

  it("coordinates customer transport without a driver and preserves access and completion gates", async () => {
    const bookingId = "booking-direct";
    const bookings = await dbmod.collection("bookings");
    await bookings.insertOne({
      _id: bookingId, org: owner.org, version: 1, bookingNumber: "EB-B-DIRECT", quoteId: "quote-direct",
      salesAssigneeId: sales.id, status: "Ready for operations release", operationsReleased: false,
      requiredAdvanceMinor: 10000, verifiedPaidMinor: 10000,
      agreementSnapshot: { content: { services: [] } },
    });
    const release = { bookingId, version: 1, coordinationMode: "direct", operationsAssigneeIds: [] };
    await expect(bookingApi.releaseOperations(sales, release)).rejects.toThrow("Owner");
    await expect(bookingApi.releaseOperations(owner, release)).rejects.toThrow("Issue the customer invoice");
    await (await dbmod.collection("invoices")).insertOne({
      _id: "invoice-direct", org: owner.org, bookingId, invoiceVersion: 1, status: "Issued",
    });
    await bookingApi.releaseOperations(owner, release);
    await bookingApi.releaseOperations(owner, release);
    const booked = await bookings.findOne({ _id: bookingId });
    expect(booked.operationsAssigneeIds).toEqual([]);
    expect(booked.operationsCoordinationMode).toBe("direct");
    expect(await (await dbmod.collection("tasks")).countDocuments({ bookingId, assigneeId: sales.id })).toBe(1);
    expect((await crm.snapshot(operations, "operations")).bookings.map((b: any) => b._id)).not.toContain(bookingId);

    const operationsApi = await import("../src/server/operations");
    const transport = {
      bookingId, mode: "Car", carHandling: "external", title: "Customer airport pickup",
      startAt: "2027-02-10T04:00:00.000Z", endAt: "2027-02-10T06:00:00.000Z",
    };
    await expect(operationsApi.saveTripSegment(sales, { data: transport })).rejects.toThrow("Link a car service");
    const arrangements = await dbmod.collection("arrangements");
    await arrangements.insertOne({
      _id: "customer-car", org: owner.org, bookingId, type: "Car",
      responsibility: "Customer booked", confirmationStatus: "Unavailable",
    });
    const tripInput = { data: { ...transport, arrangementId: "customer-car" } };
    await expect(operationsApi.saveTripSegment(sales, tripInput)).rejects.toThrow("Link an available car service");
    await arrangements.updateOne({ _id: "customer-car" }, { $set: { confirmationStatus: "Confirmed" } });
    const segmentId = await operationsApi.saveTripSegment(sales, tripInput);
    await expect(operationsApi.completeTrip(owner, { bookingId, version: booked.version })).rejects.toThrow("Complete every active trip segment");
    await expect(operationsApi.updateTripProgress(operations, { segmentId, version: 1, status: "Completed" })).rejects.toThrow("403");
    await operationsApi.updateTripProgress(sales, { segmentId, version: 1, status: "Completed" });
    await operationsApi.completeTrip(owner, { bookingId, version: booked.version });
    expect((await bookings.findOne({ _id: bookingId })).status).toBe("Trip completed");
  }, 30000);
});

it("prefills GST on new bookings and preserves one final customer total",async()=>{
 const quotes=await dbmod.collection("quotes");
 const source=await quotes.findOne({_id:"quote-1"});
 for(const [key,mode] of [["included","Included"],["extra","Extra"]]){
  const option={id:"tax",name:"Package",gstMode:mode,gstRate:5,totalMinor:5775000,unitPrice:"55000"};
  const quoteId="quote-gst-"+key;
  await quotes.insertOne({...source,_id:quoteId,quoteNumber:"EB-Q-GST-"+key,groupId:quoteId,status:"Accepted",amendmentRequested:false,selectedOptionId:"tax",acceptedSnapshot:{...source.acceptedSnapshot,pricedPackage:true,content:{...source.acceptedSnapshot.content,options:[option]}}});
  const bookingId=await bookingApi.convertAcceptedQuote(owner,{quoteId});
  expect(await bookingApi.convertAcceptedQuote(owner,{quoteId})).toBe(bookingId);
  const invoice=await(await dbmod.collection("invoices")).findOne({bookingId});
  expect(invoice.taxMode).toBe("CGST + SGST");expect(invoice.totals.grandTotalMinor).toBe(5775000);expect(invoice.totals.taxableMinor).toBe(5500000);
 }
});

it("starts simple staff coordination with a trip-plan task and no supplier or vehicle setup",async()=>{
 const source=await(await dbmod.collection("bookings")).findOne({});
 const bookingId="simple-coordination-booking";
 await(await dbmod.collection("bookings")).insertOne({...source,_id:bookingId,quoteId:"simple-coordination-quote",bookingNumber:"EB-BK-SIMPLE-TEST",version:1,operationsReleased:false,status:"Ready for coordination",paymentTracking:false});
 await bookingApi.releaseOperations(owner,{bookingId,version:1,simpleCoordination:true,coordinationMode:"internal",operationsAssigneeIds:[operations.id],overrideReason:""});
 const booking=await(await dbmod.collection("bookings")).findOne({_id:bookingId});
 expect(booking.operationsChecklist).toHaveLength(1);expect(booking.operationsChecklist[0].label).toBe("Review the accepted trip plan");
 expect(await(await dbmod.collection("tasks")).findOne({bookingId,assigneeId:operations.id})).not.toBeNull();
 expect(await(await dbmod.collection("arrangements")).countDocuments({bookingId})).toBe(0);
 const view=await crm.snapshot(operations,"operations",{recordId:bookingId});
 expect(view.bookings).toHaveLength(1);expect(view.suppliers).toEqual([]);expect(view.vehicles).toEqual([]);expect(view.incidents).toEqual([]);
});
