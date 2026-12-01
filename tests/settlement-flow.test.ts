import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { Actor } from "../src/lib/domain";
let replica: MongoMemoryReplSet;
let db: typeof import("../src/server/db");
let api: typeof import("../src/server/settlements");
const owner: Actor = { id: "owner", authId: "owner", name: "Demo Owner", org: "phase5-test", role: "owner" };
const sales: Actor = { ...owner, id: "sales", authId: "sales", name: "Demo Sales", role: "sales" };
const driver: Actor = { ...owner, id: "driver", authId: "driver", name: "Demo Driver", role: "operations" };
const stamp = "2026-01-01T10:00:00.000Z";
const command = () => crypto.randomUUID();
async function fixture() {
  const id = command();
  await (await db.collection("bookings")).insertOne({ _id: id, org: owner.org, version: 1, bookingNumber: id, quoteId: id, ownerId: owner.id, salesAssigneeId: sales.id, operationsAssigneeIds: [driver.id], operationsReleased: true, status: "Trip completed", totalMinor: 100000, requiredAdvanceMinor: 10000, currency: "INR", serviceStart: "2026-01-01", serviceEnd: "2026-01-03", travellers: [{ id: "t1", name: "Demo One", lead: true }, { id: "t2", name: "Demo Two", lead: false }], agreementSnapshot: { content: { internalNotes: "PRIVATE" } } });
  await (await db.collection("payments")).insertOne({ _id: `pay-${id}`, org: owner.org, version: 1, bookingId: id, status: "Verified", amountMinor: 100000, currency: "INR", referenceKey: id });
  await (await db.collection("arrangements")).insertOne({ _id: `service-${id}`, org: owner.org, version: 1, bookingId: id, supplierId: "supplier", responsibility: "Agency arranged", currency: "INR", costMinor: 60000, confirmationStatus: "Confirmed" });
  return id;
}
async function request(bookingId: string, kind: string, amount: string, more: Record<string, any> = {}) {
  return api.submitSettlement(sales, { bookingId, commandId: command(), kind, amount, currency: "INR", reference: command(), reason: "Demo transaction for automated testing", occurredAt: stamp, arrangementId: `service-${bookingId}`, ...more });
}
async function approve(id: string) { await api.decideSettlement(owner, { id, version: 1, decision: "Posted", reason: "Checked supporting records" }); }
async function post(bookingId: string, kind: string, amount: string, more: Record<string, any> = {}) { const id = (await request(bookingId, kind, amount, more))!; await approve(id); return id; }
beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = replica.getUri(); process.env.MONGODB_DB_NAME = "settlement_tests"; process.env.APP_ORG_ID = owner.org;
  db = await import("../src/server/db"); api = await import("../src/server/settlements"); await db.indexes();
  await (await db.collection("staff")).insertMany([owner, sales, driver].map(p => ({ _id: p.id, org: p.org, version: 1, name: p.name, role: p.role, status: "active", email: `${p.id}@example.test` })));
}, 60000);
afterAll(async () => { if (db) await (await db.client()).close(); if (replica) await replica.stop(); });

describe("Phase 5 live database workflows", () => {
  it("confirms optional dates and permits only Owner completion without setup", async () => {
    const bookingId = await fixture();
    const bookings = await db.collection("bookings");
    await bookings.updateOne({_id:bookingId},{$set:{status:"Ready for coordination",operationsReleased:false,serviceStart:"",serviceEnd:"",outstandingMinor:2500}});
    const service = await import("../src/server/bookings");
    const ops = await import("../src/server/operations");
    await expect(service.saveConfirmedBookingDates(driver,{bookingId,version:1,startDate:"2026-12-01",endDate:"2026-12-04"})).rejects.toThrow("403");
    await expect(service.saveConfirmedBookingDates(sales,{bookingId,version:1,startDate:"2026-12-04",endDate:"2026-12-01"})).rejects.toThrow("Return date");
    await service.saveConfirmedBookingDates(sales,{bookingId,version:1,startDate:"2026-12-01",endDate:"2026-12-04"});
    const dated = await bookings.findOne({_id:bookingId});
    expect(dated).toMatchObject({serviceStart:"2026-12-01",serviceEnd:"2026-12-04"});
    await expect(service.saveConfirmedBookingDates(sales,{bookingId,version:dated!.version,startDate:"2026-12-02",endDate:"2026-12-05"})).rejects.toThrow("Booking changes");
    await expect(ops.completeTrip(sales,{bookingId,version:dated!.version,manual:true,note:"Trip finished"})).rejects.toThrow("Owner confirmation");
    await expect(ops.completeTrip(owner,{bookingId,version:dated!.version,manual:true,note:""})).rejects.toThrow("completion note");
    await expect(ops.completeTrip(owner,{bookingId,version:dated!.version,manual:true,note:"Trip finished"})).rejects.toThrow("Review pending payments");
    await ops.completeTrip(owner,{bookingId,version:dated!.version,manual:true,confirmOutstanding:true,note:"Owner confirms services were handled outside CRM"});
    expect(await bookings.findOne({_id:bookingId})).toMatchObject({status:"Trip completed",tripCompletionMethod:"Owner confirmation",outstandingMinor:2500});
    expect(await (await db.collection("arrangements")).findOne({bookingId})).toMatchObject({confirmationStatus:"Confirmed"});
    const cancelledId = await fixture();
    await bookings.updateOne({_id:cancelledId},{$set:{status:"Cancelled"}});
    await expect(ops.completeTrip(owner,{bookingId:cancelledId,version:1,manual:true,note:"Trip finished"})).rejects.toThrow("cancelled");
  });

  it("keeps long travel windows separate from the agreed itinerary and applies date changes only on acceptance", async () => {
    const bookingId = await fixture();
    const bookings = await db.collection("bookings");
    const enquiries = await db.collection("enquiries");
    const enquiryId = "enquiry-" + bookingId;
    const itinerary = { tripDays: 4, tripNights: 3 };
    await enquiries.insertOne({ _id: enquiryId, org: owner.org, version: 1, dateMode: "Unknown" });
    await bookings.updateOne({ _id: bookingId }, { $set: {
      enquiryId, status: "Pending confirmation", serviceStart: "", serviceEnd: "",
      agreementSnapshot: { content: itinerary },
    } });
    const { saveConfirmedBookingDates } = await import("../src/server/bookings");
    await saveConfirmedBookingDates(sales, { bookingId, version: 1, startDate: "2026-12-03", endDate: "2026-12-13" });
    const proposal = {
      bookingId, commandId: command(), kind: "Amendment", reason: "Customer extended personal stay",
      description: "Change the return date only", serviceUsage: "No change to services", supplierImpact: "No change to supplier commitments", newTotal: "1000", effectiveDate: "2026-11-29",
      newStart: "2026-12-03", newEnd: "2026-12-15",
    };
    await expect(api.submitBookingChange(sales, { ...proposal, newEnd: "" })).rejects.toThrow("Choose both new dates");
    await expect(api.submitBookingChange(sales, { ...proposal, newEnd: "2026-12-02" })).rejects.toThrow("Choose both new dates");
    await expect(api.submitBookingChange(owner, proposal)).rejects.toThrow("ask Sales");
    const first = (await api.submitBookingChange(sales, proposal))!;
    await api.decideBookingChange(owner, { id: first, version: 1, decision: "Approved", reason: "Dates checked" });
    expect(await bookings.findOne({ _id: bookingId })).toMatchObject({ serviceEnd: "2026-12-13" });
    await api.confirmBookingChange(sales, { id: first, version: 2, accepted: false, reference: "Customer declined by phone", confirmedAt: stamp });
    expect(await enquiries.findOne({ _id: enquiryId })).toMatchObject({ returnDate: "2026-12-13" });
    const second = (await api.submitBookingChange(sales, { ...proposal, commandId: command() }))!;
    await api.decideBookingChange(owner, { id: second, version: 1, decision: "Approved", reason: "Dates checked" });
    await api.confirmBookingChange(sales, { id: second, version: 2, accepted: true, reference: "Customer confirmed by phone", confirmedAt: stamp });
    expect(await bookings.findOne({ _id: bookingId })).toMatchObject({
      serviceStart: "2026-12-03", serviceEnd: "2026-12-15", totalMinor: 100000, agreementSnapshot: { content: itinerary },
    });
    expect(await enquiries.findOne({ _id: enquiryId })).toMatchObject({ dateMode: "Exact", departure: "2026-12-03", returnDate: "2026-12-15" });
    expect((await api.settlementView(owner, bookingId)).changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ status: "Applied", previousEnd: "2026-12-13", newEnd: "2026-12-15" }),
      expect.objectContaining({ status: "Customer declined" }),
    ]));
  });

  it("allows only the Owner to apply confirmed dates directly and records the before and after dates", async () => {
    const bookingId = await fixture();
    const bookings = await db.collection("bookings");
    const enquiries = await db.collection("enquiries");
    const enquiryId = "direct-date-" + bookingId;
    await enquiries.insertOne({ _id: enquiryId, org: owner.org, version: 1 });
    await bookings.updateOne({ _id: bookingId }, { $set: { enquiryId, status: "Pending confirmation", invoiceStatus: "Issued" } });
    const { saveConfirmedBookingDates } = await import("../src/server/bookings");
    const update = {
      bookingId, version: 1, startDate: "2026-01-02", endDate: "2026-01-05",
      reason: "Customer changed travel plans", customerReference: "Customer confirmed by phone",
    };
    await expect(saveConfirmedBookingDates(sales, update)).rejects.toThrow("request new dates");
    await expect(saveConfirmedBookingDates(owner, { ...update, customerReference: "" })).rejects.toThrow("how the customer confirmed");
    await expect(saveConfirmedBookingDates(owner, { ...update, startDate: "2026-01-01", endDate: "2026-01-03" })).rejects.toThrow("at least one");
    const pending = (await api.submitBookingChange(sales, {
      bookingId, commandId: command(), kind: "Amendment", effectiveDate: "2026-01-01",
      reason: update.reason, description: "New date proposal", newTotal: "1000",
      newStart: update.startDate, newEnd: update.endDate, serviceUsage: "No services used", supplierImpact: "No impact",
    }))!;
    const waiting = (await bookings.findOne({ _id: bookingId }))!;
    await expect(saveConfirmedBookingDates(owner, { ...update, version: waiting.version })).rejects.toThrow("pending");
    await api.decideBookingChange(owner, { id: pending, version: 1, decision: "Rejected", reason: "Prefer to record confirmed dates directly" });
    const before = (await bookings.findOne({ _id: bookingId }))!;
    await expect(saveConfirmedBookingDates(owner, update)).rejects.toThrow("409");
    await saveConfirmedBookingDates(owner, { ...update, version: before.version });
    expect(await bookings.findOne({ _id: bookingId })).toMatchObject({
      serviceStart: update.startDate, serviceEnd: update.endDate, invoiceStatus: "Issued", totalMinor: before.totalMinor,
      agreementSnapshot: before.agreementSnapshot, travelDatesConfirmedById: owner.id,
    });
    expect(await enquiries.findOne({ _id: enquiryId })).toMatchObject({ departure: update.startDate, returnDate: update.endDate });
    const history = (await api.settlementView(sales, bookingId)).changes.filter(change => change.directDateUpdate);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      status: "Applied", previousStart: "2026-01-01", previousEnd: "2026-01-03",
      newStart: update.startDate, newEnd: update.endDate, customerReference: update.customerReference,
    });
    expect(await (await db.collection("notifications")).findOne({ org: owner.org, recordId: bookingId, recipient: sales.id,
      title: "Travel dates updated by the Owner. Review trip arrangements." })).not.toBeNull();
    await bookings.updateOne({ _id: bookingId }, { $set: { financialClosed: true } });
    await expect(saveConfirmedBookingDates(owner, update)).rejects.toThrow(/closed/i);
  });

  it("blocks other roles, other assignments, other agencies and self-review", async () => {
    const bookingId = await fixture();
    await expect(api.settlementView(driver, bookingId)).rejects.toThrow("403");
    await expect(api.settlementView({ ...sales, id: "another" }, bookingId)).rejects.toThrow("403");
    await expect(api.settlementView({ ...owner, org: "other" }, bookingId)).rejects.toThrow("404");
    const id = (await request(bookingId, "Supplier bill", "600"))!;
    await expect(api.decideSettlement(sales, { id, version: 1, decision: "Posted", reason: "No rights" })).rejects.toThrow("403");
    await expect(api.decideSettlement({ ...owner, id: sales.id }, { id, version: 1, decision: "Posted", reason: "Self review" })).rejects.toThrow("different Owner");
    const view = await api.settlementView(sales, bookingId); expect(view.totals.estimatedMarginMinor).toBeUndefined(); expect(view.booking.agreementSnapshot.content.internalNotes).toBeUndefined();
  });
  it("requires a second reviewer when the only Owner submits", async () => {
    const b = await fixture();
    await expect(api.submitSettlement(owner, { bookingId: b, commandId: command(), kind: "Supplier bill", amount: "600", currency: "INR", arrangementId: `service-${b}`, reference: command(), reason: "Owner entered bill", occurredAt: stamp })).rejects.toThrow("ask Sales");
  });
  it("deduplicates a retried command and rejects repeated references", async () => {
    const b = await fixture(), p = { bookingId: b, commandId: command(), kind: "Supplier bill", amount: "600", currency: "INR", arrangementId: `service-${b}`, reference: command(), reason: "Demo supplier bill", occurredAt: stamp };
    const a = await api.submitSettlement(sales, p); expect(await api.submitSettlement(sales, p)).toBe(a);
    await expect(api.submitSettlement(sales, { ...p, commandId: command() })).rejects.toThrow("already recorded");
  });
  it("prevents two concurrent allocations from paying a bill twice", async () => {
    const b = await fixture(), bill = await post(b, "Supplier bill", "600");
    const one = (await request(b, "Supplier payment", "400", { targetId: bill }))!, two = (await request(b, "Supplier payment", "400", { targetId: bill }))!;
    const results = await Promise.allSettled([approve(one), approve(two)]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect((await api.settlementView(owner, b)).totals.obligations.find(r => r._id === bill)?.remainingMinor).toBe(20000);
  });
  it("handles cancellation, partial refunds, independent recovery, and safe closure", async () => {
    const b = await fixture(), bill = await post(b, "Supplier bill", "600"), paid = await post(b, "Supplier payment", "600", { targetId: bill });
    await (await db.collection("bookings")).updateOne({ _id: b }, { $set: { status: "Pending confirmation" } });
    const change = (await api.submitBookingChange(sales, { bookingId: b, commandId: command(), kind: "Full cancellation", reason: "Customer cancelled", description: "Cancellation with retained service charge", newTotal: "400", effectiveDate: "2026-01-01", serviceUsage: "No travel used. Retain agreed cancellation charge.", supplierImpact: "Supplier keeps 200 and returns 400." }))!;
    await api.decideBookingChange(owner, { id: change, version: 1, decision: "Approved", reason: "Cancellation terms checked" });
    expect((await api.settlementView(owner, b)).booking.totalMinor).toBe(100000);
    await api.confirmBookingChange(sales, { id: change, version: 2, accepted: true, reference: "Customer written agreement", confirmedAt: stamp });
    expect((await api.settlementView(owner, b)).booking.status).toBe("Cancellation pending refund");
    const refund = await post(b, "Refund approved", "600");
    await post(b, "Refund paid", "200", { targetId: refund });
    const recovery = await post(b, "Recovery expected", "400");
    await post(b, "Recovery received", "400", { targetId: recovery });
    let view = await api.settlementView(owner, b); expect(view.totals.refundPendingMinor).toBe(40000);
    expect(view.booking.status).toBe("Cancellation pending refund");
    await expect(api.closeSettlement(owner, { bookingId: b, version: view.booking.version, reason: "Attempt early closure" })).rejects.toThrow();
    await post(b, "Refund paid", "400", { targetId: refund });
    expect((await api.settlementView(owner, b)).booking.status).toBe("Cancelled");
    await expect(request(b, "Refund paid", "1", { targetId: refund })).rejects.toThrow("exceeds");
    await expect(request(b, "Reversal", "600", { targetId: paid })).rejects.toThrow("recoveries");
    await (await db.collection("tasks")).updateOne({ _id: `change-services:${change}` }, { $set: { status: "Done" } });
    view = await api.settlementView(owner, b); expect(view.blockers).toEqual([]);
    await api.closeSettlement(owner, { bookingId: b, version: view.booking.version, reason: "Every balance reconciled" });
    view = await api.settlementView(owner, b); expect(view.totals.finalProfitMinor).toBe(20000);
    await expect(request(b, "Supplier bill", "1")).rejects.toThrow("closed");
    await api.closeSettlement(owner, { bookingId: b, version: view.booking.version, reopen: true, reason: "Review a correction" });
    expect((await api.settlementView(owner, b)).booking.financialClosed).toBe(false);
  });
  it("lets the Owner cancel, record a partial refund and restore travel without removing the payout", async () => {
    const bookingId = await fixture();
    const bookings = await db.collection("bookings");
    await bookings.updateOne({ _id: bookingId }, {
      $set: { status: "Pending confirmation", requiredAdvanceMinor: 90000 },
    });
    let view = await api.settlementView(owner, bookingId);
    const cancellation = { bookingId, confirmed: true, version: view.booking.version, commandId: command(),
      fee: "400", refundDueMinor: 60000, reason: "Guest changed plans", reference: "Customer call agreement" };
    await expect(api.cancelTripAsOwner(sales, cancellation)).rejects.toThrow("403");
    await expect(api.cancelTripAsOwner(owner, { ...cancellation, refundDueMinor: 50000 })).rejects.toThrow("current refund amount");
    const cancellationId = await api.cancelTripAsOwner(owner, cancellation);
    expect(await api.cancelTripAsOwner(owner, cancellation)).toBe(cancellationId);
    view = await api.settlementView(owner, bookingId);
    expect(view.booking.status).toBe("Cancellation pending refund");
    expect(view.totals).toMatchObject({ refundableMinor: 0, refundPendingMinor: 60000, refundPaidMinor: 0 });

    const refund = { bookingId, confirmed: true, commandId: command(), kind: "Refund approved", amount: "600",
      currency: "INR", reference: command(), reason: "Customer refund confirmed", occurredAt: stamp };
    await expect(api.recordOwnerRefund(sales, refund)).rejects.toThrow("403");
    await expect(api.recordOwnerRefund(owner, refund)).rejects.toThrow("exceeds");
    const targetId = "cancellation-refund:" + cancellationId;
    const payout = { ...refund, kind: "Refund paid", commandId: command(), reference: command(), amount: "200", targetId };
    const payoutId = await api.recordOwnerRefund(owner, payout);
    expect(await api.recordOwnerRefund(owner, payout)).toBe(payoutId);
    view = await api.settlementView(owner, bookingId);
    expect(view.totals).toMatchObject({ refundPaidMinor: 20000, refundPendingMinor: 40000 });

    const restore = { bookingId, confirmed: true, version: view.booking.version, commandId: command(),
      reason: "Guest resumed original trip", reference: "Customer confirmed and withdrew unpaid refund" };
    await expect(api.restoreCancelledTrip(sales, restore)).rejects.toThrow("403");
    const restoreId = await api.restoreCancelledTrip(owner, restore);
    expect(await api.restoreCancelledTrip(owner, restore)).toBe(restoreId);
    view = await api.settlementView(owner, bookingId);
    expect(view.booking).toMatchObject({ totalMinor: 100000, status: "Awaiting advance", operationsReleased: false, requiredAdvanceMinor: 90000 });
    expect(view.booking.travellers).toMatchObject([{ id: "t1", lead: true, cancelled: false }, { id: "t2", lead: false, cancelled: false }]);
    expect(view.totals).toMatchObject({ refundPaidMinor: 20000, refundPendingMinor: 0, outstandingMinor: 20000 });
    expect(view.entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ _id: payoutId, kind: "Refund paid", status: "Posted" }),
      expect.objectContaining({ kind: "Refund released", targetId, amountMinor: 40000 }),
    ]));
    expect(await (await db.collection("arrangements")).findOne({ _id: "service-" + bookingId })).toMatchObject({ confirmationStatus: "Draft" });
  });

  it("sets up the refund during cancellation and restores after its full payout", async () => {
    const bookingId = await fixture();
    const bookings = await db.collection("bookings");
    await bookings.updateOne({ _id: bookingId }, { $set: { status: "Ready for coordination" } });
    let view = await api.settlementView(owner, bookingId);
    const cancellationId = await api.cancelTripAsOwner(owner, { bookingId, confirmed: true, version: view.booking.version, commandId: command(),
      fee: "300", refundDueMinor: 70000, reason: "Customer cancelled", reference: "Confirmed by email" });
    const refund = { bookingId, confirmed: true, commandId: command(), kind: "Refund paid", amount: "800", targetId: "cancellation-refund:" + cancellationId,
      currency: "INR", reference: command(), reason: "Customer refund transferred", occurredAt: stamp };
    await expect(api.recordOwnerRefund(owner, refund)).rejects.toThrow("exceeds");
    const payoutId = await api.recordOwnerRefund(owner, { ...refund, amount: "700" });
    view = await api.settlementView(owner, bookingId);
    expect(view.booking.status).toBe("Cancelled");
    expect(view.totals).toMatchObject({ refundPaidMinor: 70000, refundPendingMinor: 0 });
    await post(bookingId, "Reversal", "700", { targetId: payoutId });
    view = await api.settlementView(owner, bookingId);
    expect(view.booking.status).toBe("Cancellation pending refund");
    expect(view.booking.cancelledAt).toBeUndefined();
    expect(view.totals).toMatchObject({ refundPaidMinor: 0, refundPendingMinor: 70000 });
    await api.recordOwnerRefund(owner, { ...refund, amount: "700", commandId: command(), reference: command() });
    view = await api.settlementView(owner, bookingId);
    expect(view.booking.status).toBe("Cancelled");
    await api.restoreCancelledTrip(owner, { bookingId, confirmed: true, version: view.booking.version, commandId: command(),
      reason: "Customer wants original trip again", reference: "Confirmed by email" });
    view = await api.settlementView(owner, bookingId);
    expect(view.booking.status).toBe("Ready for coordination");
    expect(view.totals).toMatchObject({ outstandingMinor: 70000, refundPaidMinor: 70000, refundPendingMinor: 0 });
  });

  it("resolves pending receipts before cancelling and closes immediately when no refund is owed", async () => {
    const bookingId = await fixture();
    await (await db.collection("bookings")).updateOne({ _id: bookingId }, { $set: { status: "Ready for coordination" } });
    const payments = await db.collection("payments");
    await payments.updateOne({ bookingId }, { $set: { status: "Pending verification" } });
    const id = (await api.submitBookingChange(sales, {
      bookingId, commandId: command(), kind: "Full cancellation", reason: "Customer cancelled",
      description: "Cancel the full trip", newTotal: "0", effectiveDate: "2026-01-01",
      serviceUsage: "No travel used", supplierImpact: "No service fees",
    }))!;
    await api.decideBookingChange(owner, { id, version: 1, decision: "Approved", reason: "Cancellation terms checked" });
    const decision = { id, version: 2, accepted: true, reference: "Confirmed on call", confirmedAt: stamp };
    await expect(api.confirmBookingChange(sales, decision)).rejects.toThrow("pending customer payments");
    await payments.updateOne({ bookingId, status: "Pending verification" }, { $set: { status: "Rejected" } });
    await api.confirmBookingChange(sales, decision);
    expect((await api.settlementView(owner, bookingId)).booking.status).toBe("Cancelled");
  });
  it("preserves unaffected services and selects another lead after partial traveller cancellation", async () => {
    const b = await fixture();
    const id = (await api.submitBookingChange(sales, { bookingId: b, commandId: command(), kind: "Partial cancellation", reason: "One guest cannot travel", description: "Remove first traveller only", newTotal: "700", effectiveDate: "2026-01-01", travellerIds: ["t1"], serviceUsage: "No services used", supplierImpact: "Hotel and car remain for second traveller" }))!;
    await api.decideBookingChange(owner, { id, version: 1, decision: "Approved", reason: "Checked remaining services" });
    await api.confirmBookingChange(sales, { id, version: 2, accepted: true, reference: "Customer confirms", confirmedAt: stamp });
    const view = await api.settlementView(owner, b); expect(view.booking.travellers[0].cancelled).toBe(true); expect(view.booking.travellers[1].lead).toBe(true);
    expect((await (await db.collection("arrangements")).findOne({ _id: `service-${b}` }))?.confirmationStatus).toBe("Confirmed");
  });
  it("reviews late payments on a cancelled booking without reopening the trip or issuing an invoice", async () => {
    const bookingId = await fixture();
    const bookings = await db.collection("bookings");
    await bookings.updateOne({ _id: bookingId }, { $set: {
      operationsReleased: false, status: "Cancelled", outstandingMinor: 20000, totalMinor: 120000,
    } });
    const booking = await import("../src/server/bookings");
    const payment = {
      bookingId, commandId: command(), receivedAt: stamp, currency: "INR", method: "UPI", amount: "50",
      payerName: "Test customer", evidenceName: "transfer.pdf", evidenceType: "application/pdf",
      evidenceBase64: Buffer.from("%PDF-1.4").toString("base64"),
    };
    await expect(booking.submitPayment(sales, payment)).rejects.toThrow("Only the Owner");
    await expect(booking.submitPayment(owner, { ...payment, amount: "201" })).rejects.toThrow("exceeds");
    const first = await booking.submitPayment(owner, payment);
    expect(await booking.submitPayment(owner, payment)).toBe(first);
    const second = await booking.submitPayment(owner, { ...payment, commandId: command() });
    expect(second).not.toBe(first);
    await booking.decidePayment(owner, { paymentId: second, version: 1, decision: "Rejected", reason: "Wrong payment" });
    await booking.decidePayment(owner, { paymentId: first, version: 1, decision: "Verified" });
    const latest = await bookings.findOne({ _id: bookingId });
    expect(latest).toMatchObject({ status: "Cancelled", outstandingMinor: 15000 });
    await expect(booking.issueInvoice(owner, { bookingId, bookingVersion: latest!.version })).rejects.toThrow("cancelled booking");
    const lastTraveller = {
      bookingId, commandId: command(), kind: "Partial cancellation", reason: "Customer changed plans",
      description: "Remove final person", newTotal: "100", effectiveDate: "2026-01-01",
      travellerIds: ["t2"], serviceUsage: "No services used", supplierImpact: "Supplier review required",
    };
    const anotherId = await fixture();
    await bookings.updateOne({ _id: anotherId }, { $set: { "travellers.0.cancelled": true } });
    await expect(api.submitBookingChange(sales, { ...lastTraveller, bookingId: anotherId })).rejects.toThrow("Use full cancellation");
  });

  it("reverses a payment once without deleting its record", async () => {
    const b = await fixture(), bill = await post(b, "Supplier bill", "600"), payment = await post(b, "Supplier payment", "200", { targetId: bill });
    await post(b, "Reversal", "200", { targetId: payment });
    await expect(request(b, "Reversal", "200", { targetId: payment })).rejects.toThrow("already been reversed");
    expect((await (await db.collection("settlementEntries")).findOne({ _id: payment }))?.status).toBe("Posted");
    expect((await api.settlementView(owner, b)).totals.obligations.find(r => r._id === bill)?.remainingMinor).toBe(60000);
  });
  it("rejects false evidence and missing conversion provenance", async () => {
    const b = await fixture();
    await expect(request(b, "Supplier bill", "600", { evidenceBase64: Buffer.from("not a PDF").toString("base64"), evidenceName: "fake.pdf", evidenceType: "application/pdf" })).rejects.toThrow("valid JPG");
    await expect(request(b, "Supplier bill", "600", { currency: "USD", rate: "83" })).rejects.toThrow("rate source");
  });
  it("blocks closure on legacy driver cash records without a method field", async () => {
    const b = await fixture(), bill = await post(b, "Supplier bill", "600"); await post(b, "Supplier payment", "600", { targetId: bill });
    await (await db.collection("collectionReports")).insertOne({ _id: command(), org: owner.org, version: 1, bookingId: b, amountMinor: 1000, status: "Verified", duplicateKey: command(), handovers: [] });
    const view = await api.settlementView(owner, b);
    expect(view.blockers.some(v => v.includes("cash"))).toBe(true);
    await expect(api.closeSettlement(owner, { bookingId: b, version: view.booking.version, reason: "Try closing" })).rejects.toThrow("cash");
  });
  it("allows a generated booking task to be completed using its blank form links", async () => {
    const b = await fixture(), crm = await import("../src/server/crm");
    const taskId = command();
    await (await db.collection("tasks")).insertOne({ _id: taskId, org: owner.org, version: 1, bookingId: b, title: "Review changed services", assigneeId: sales.id, dueAt: stamp, status: "To do" });
    await crm.saveTask(sales, { title: "Review changed services", assigneeId: sales.id, dueAt: stamp, status: "Done", note: "Supplier confirmed", enquiryId: "", customerId: "" }, taskId, 1);
    expect((await (await db.collection("tasks")).findOne({ _id: taskId }))?.status).toBe("Done");
  });
  it("prevents simultaneous vehicle/driver assignments across different bookings", async () => {
    const b1 = await fixture(), b2 = await fixture(), ops = await import("../src/server/operations"), vehicleId = command();
    await (await db.collection("vehicles")).insertOne({ _id: vehicleId, org: owner.org, version: 1, label: "Demo car", registration: command(), status: "Available", seats: 4 });
    const data = { bookingId: b1, mode: "Car", title: "Demo pickup", from: "Kochi", to: "Munnar", startAt: "2027-04-01T04:00:00.000Z", endAt: "2027-04-01T06:00:00.000Z", timeZone: "Asia/Kolkata", driverId: driver.id, vehicleId, bufferMinutes: 60 };
    const results = await Promise.allSettled([ops.saveTripSegment(owner, { data }), ops.saveTripSegment(owner, { data: { ...data, bookingId: b2 } })]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    await expect(ops.saveTripSegment(owner, { data: { ...data, bookingId: b2, startAt: "2027-04-01T06:30:00.000Z", endAt: "2027-04-01T07:30:00.000Z", bufferMinutes: 0 } })).rejects.toThrow("overlap");
  });
});
