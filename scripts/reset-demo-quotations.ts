import type { Filter } from "mongodb";
import { collection, type Row } from "../src/server/db";
import { audit, transact } from "../src/server/crm";
import { buildQuotePdf } from "../src/server/quote-pdf";
import { optionAmounts, publicQuoteForRole } from "../src/lib/quote-domain";
import type { Actor } from "../src/lib/domain";
import { demoPackages } from "./demo-packages";
import { seedBookedPackage } from "./demo-booked-package";

const scenarios = [
  { key: "request", customer: "neha", packageKey: "kashmir", status: "Requested", stage: "Quote requested", action: "Prepare quotation" },
  { key: "draft", customer: "sneha", packageKey: "andaman", status: "Draft", stage: "Quote requested", action: "Review draft quotation" },
  { key: "approved", customer: "dev", packageKey: "himachal", status: "Approved", stage: "Quote requested", action: "Send approved package" },
  { key: "sent", customer: "aditi", packageKey: "bali", status: "Sent", stage: "Quote sent", action: "Follow up on Bali package" },
  { key: "changes", customer: "tanya", packageKey: "sikkim", status: "Changes requested", stage: "Quote sent", action: "Review hotel change request" },
  { key: "accepted", customer: "divya", packageKey: "kerala", status: "Accepted", stage: "Won", action: "Create booking" },
  { key: "rejected", customer: "vikram", packageKey: "kerala", status: "Rejected", stage: "Lost", action: "" },
  { key: "expired", customer: "sanjay", packageKey: "sikkim", status: "Expired", stage: "Quote sent", action: "Confirm dates and revise expired quote" },
  { key: "information", customer: "lakshmi", packageKey: "himachal", status: "Needs information", stage: "Quote requested", action: "Confirm pickup and hotel details" },
] as const;

export async function resetDemoQuotations(agency: string, sales: Row, owner: Row) {
  if (process.env.APP_ENV !== "development") throw new Error("The quotation reset requires APP_ENV=development.");
  const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const stamp = new Date().toISOString();
  const dueAt = new Date(Date.now() + 86400000).toISOString();
  const actor: Actor = { id: owner._id, org: agency, role: "owner", name: owner.name, authId: owner.authId || "" };
  async function prepareScenario(scenario: typeof scenarios[number]) {
    const source = demoPackages.find(item => item.key === scenario.packageKey);
    const enquiryId = "demo:enquiry:" + scenario.customer;
    const customerId = "demo:customer:" + scenario.customer;
    const customer = await (await collection("customers")).findOne({ _id: customerId, org: agency, demoSeed: true });
    if (!source || !customer) throw new Error("Run the development demo seed before refreshing quotations. Missing " + scenario.key);
    if (!await (await collection("enquiries")).findOne({ _id: enquiryId, org: agency, demoSeed: true })) {
      throw new Error("Missing demo enquiry " + enquiryId);
    }
    const content = structuredClone(source.content);
    content.adults = 2;
    content.validUntil = scenario.status === "Expired" ? day(-1) : day(14);
    if (scenario.key === "approved") content.showPrices = false;
    if (scenario.key === "request" || scenario.key === "information") {
      content.itinerary = [];
      content.stays = [];
      content.transport = [];
      content.options = [];
    }
    const id = `demo:${agency}:quotation:${scenario.key}:v1`;
    const quoteNumber = `EB-Q-DEMO-${scenario.key.toUpperCase()}`;
    const hasPdf = !["Requested", "Draft", "Needs information"].includes(scenario.status);
    const frozen = { ...content, options: content.options.map(option => ({ ...option, ...optionAmounts(option) })) };
    const snapshot = hasPdf ? {
      quoteNumber, quoteVersion: 1, approvedAt: stamp, approvedBy: owner.name, pricedPackage: true, paymentHandledInBooking: true,
      content: publicQuoteForRole({ content: frozen }, "sales").content, customer: { name: customer.name },
      company: { legalName: "Early Bird Vacations" },
    } : undefined;
    if (snapshot) await buildQuotePdf(snapshot);
    return { scenario, enquiryId, customerId, content, frozen, snapshot, quoteNumber, id };
  }
  const prepared: Awaited<ReturnType<typeof prepareScenario>>[] = [];
  for (const scenario of scenarios) prepared.push(await prepareScenario(scenario));

  return transact(async session => {
    const scoped = { org: agency };
    const quotes = await collection("quotes");
    const old = await quotes.find(scoped, { session, projection: { enquiryId: 1, groupId: 1, pdfDocumentId: 1 } }).toArray();
    const quoteIds = old.map(row => row._id);
    const groupIds = [...new Set(old.map(row => row.groupId).filter(Boolean))];
    const enquiryIds = [...new Set([...old.map(row => row.enquiryId).filter(Boolean), ...prepared.map(item => item.enquiryId)])];
    const bookings = await collection("bookings");
    const linked = await bookings.find({ ...scoped, $or: [{ quoteId: { $in: quoteIds } }, { quoteGroupId: { $in: groupIds } }] },
      { session, projection: { enquiryId: 1 } }).toArray();
    const bookingIds = linked.map(row => row._id);
    const invoices = await (await collection("invoices")).find({ ...scoped, bookingId: { $in: bookingIds } },
      { session, projection: { documentId: 1 } }).toArray();
    const payments = await (await collection("payments")).find({ ...scoped, bookingId: { $in: bookingIds } },
      { session, projection: { evidenceId: 1, receiptDocumentId: 1 } }).toArray();
    const linkedRecordIds = [...quoteIds, ...bookingIds, ...invoices.map(row => row._id), ...payments.map(row => row._id)];
    const returnEnquiry = `demo:${agency}:priced-package:enquiry`;
    const affectedRecords = [{ enquiryId: returnEnquiry }, { quoteId: { $in: quoteIds } }, { bookingId: { $in: bookingIds } }, { recordId: { $in: linkedRecordIds } }];
    async function remove(name: string, filter: Filter<Row>) {
      return (await collection(name)).deleteMany({ ...scoped, ...filter }, { session });
    }
    for (const name of ["arrangements", "bookingAgreementHistory", "bookingChanges", "collectionReports", "incidents",
      "ledgerEvents", "operationsDocuments", "operationsRequests", "readinessItems", "settlementEntries", "travelDocuments", "tripSegments",
      "invoices", "payments"]) {
      await remove(name, { bookingId: { $in: bookingIds } });
    }
    await remove("paymentEvidence", { $or: [{ bookingId: { $in: bookingIds } }, { _id: { $in: payments.map(row => row.evidenceId).filter(Boolean) } }] });
    await remove("financeDocuments", { $or: [{ bookingId: { $in: bookingIds } },
      { _id: { $in: [...invoices.map(row => row.documentId), ...payments.map(row => row.receiptDocumentId)].filter(Boolean) } }] });
    await remove("documents", { $or: [{ quoteId: { $in: quoteIds } }, { _id: { $in: old.map(row => row.pdfDocumentId).filter(Boolean) } }] });
    await remove("documentJobs", { quoteId: { $in: quoteIds } });
    for (const name of ["activity", "notifications", "tasks"]) await remove(name, { $or: affectedRecords });
    await remove("bookings", { _id: { $in: bookingIds } });
    await remove("quotes", { _id: { $in: quoteIds } });

    await remove("enquiries", { _id: returnEnquiry, demoSeed: true });
    const enquiries = await collection("enquiries");
    await enquiries.updateMany({ ...scoped, _id: { $in: enquiryIds }, stage: { $in: ["Quote requested", "Quote sent", "Won"] } },
      { $set: { stage: "Gathering details", nextAction: "Review trip details", nextFollowUp: "", updatedAt: stamp }, $inc: { version: 1 } }, { session });

    async function put(name: string, id: string, fields: Record<string, unknown>) {
      await (await collection(name)).insertOne({ ...fields, _id: id, ...scoped, version: 1, demoSeed: true, createdAt: stamp, updatedAt: stamp }, { session });
    }
    for (const item of prepared) {
      const { scenario, enquiryId, customerId, id, quoteNumber, snapshot, content, frozen } = item;
      const destination = content.destinations;
      const decision = ["Accepted", "Rejected", "Changes requested"].includes(scenario.status) ? scenario.status : "";
      const wasSent = ["Sent", "Accepted", "Rejected", "Changes requested", "Expired"].includes(scenario.status);
      const taskId = `follow:${enquiryId}`;
      await remove("tasks", { _id: { $in: [taskId, `demo:task:${scenario.customer}`] } });
      const result = await enquiries.updateOne({ ...scoped, _id: enquiryId, customerId, demoSeed: true }, {
        $set: { assigneeId: sales._id, stage: scenario.stage, destination, dateMode: "Unknown", departure: "", returnDate: "",
          travelPreference: "", adults: 2, childrenAges: "", infants: 0,
          services: "Hotels, transfers and sightseeing", pickup: "Confirm pickup with traveller", dropoff: "Confirm drop-off with traveller", rooms: "1 room",
          reason: scenario.status === "Rejected" ? "Customer chose another package." : "", nextAction: scenario.action,
          firstContactCompletedAt: stamp, nextFollowUp: scenario.stage === "Quote sent" ? dueAt : "", updatedAt: stamp },
        $inc: { version: 1 },
      }, { session });
      if (!result.matchedCount) throw new Error("Demo enquiry no longer matches its sample customer.");
      const reviewRecipient = ["Requested", "Draft"].includes(scenario.status) ? owner._id : sales._id;
      await put("quotes", id, {
        groupId: id, quoteNumber, quoteVersion: 1, enquiryId, customerId, assigneeId: sales._id, requesterId: sales._id,
        requestedDueAt: dueAt, status: scenario.status, pdfStatus: snapshot ? "Ready" : "Not queued",
        content: snapshot ? frozen : content,
        ...(scenario.status === "Needs information" ? { missingInformation: "Confirm the pickup point and preferred hotel." } : {}),
        ...(snapshot ? { snapshot, approvedById: owner._id, approvedAt: stamp, pdfDocumentId: id + ":pdf" } : {}),
        ...(wasSent ? { lastSharedAt: stamp, shares: [{ id: id + ":share", sharedAt: stamp, channel: "Printed", byId: sales._id, byName: sales.name, reference: "Demo only" }] } : {}),
        ...(decision ? { customerDecision: decision, decisionAt: stamp, decisionChannel: "Phone", decisionReference: "Fictional customer call",
          decisionReason: scenario.status === "Changes requested" ? "Customer asked for a different hotel." : scenario.status === "Rejected" ? "Customer chose another package." : "" } : {}),
        ...(scenario.status === "Accepted" ? { acceptedSnapshot: snapshot, selectedOptionId: frozen.options[0].id } : {}),
      });
      if (snapshot) await put("documents", id + ":pdf", { type: "quote-pdf", quoteId: id, quoteVersion: 1, layoutVersion: 2,
        storage: "snapshot", mime: "application/pdf", filename: quoteNumber + "-v1.pdf" });
      if (scenario.action) {
        await put("tasks", scenario.stage === "Quote sent" ? taskId : id + ":next", {
          title: scenario.action, quoteId: id, enquiryId, customerId, assigneeId: reviewRecipient, dueAt, status: "To do",
        });
        await put("notifications", id + ":alert", { title: scenario.action, recipient: reviewRecipient, recordId: id, read: false });
      }
      await audit(actor, id, `Demo quotation prepared in ${scenario.status} status`, session);
    }
    await seedBookedPackage(agency, sales, owner, session);
    const statuses = await quotes.aggregate<{ _id: string; count: number }>([
      { $match: scoped }, { $group: { _id: "$status", count: { $sum: 1 } } },
    ], { session }).toArray();
    if (statuses.reduce((sum, row) => sum + row.count, 0) !== prepared.length + 2) {
      throw new Error("The refreshed quotation count was unexpected. Reset rolled back.");
    }
    return { removedQuotes: old.length, removedBookings: linked.length, createdQuotes: prepared.length + 2,
      statuses: Object.fromEntries(statuses.map(row => [row._id, row.count])) };

  });
}
