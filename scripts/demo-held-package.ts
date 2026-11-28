import { collection, type Row } from "../src/server/db";
import { transact } from "../src/server/crm";
import { demoPackages } from "./demo-packages";
import { optionAmounts, publicQuoteForRole } from "../src/lib/quote-domain";

export async function seedHeldPackage(agency: string, sales: Row, owner: Row) {
  const id = `demo:${agency}:simple-hold`;
  const original = await (await collection("customers")).findOne({ _id: "demo:customer:aditi", org: agency, demoSeed: true });
  if (!original) return;
  const content = structuredClone(demoPackages.find(item => item.key === "bali")!.content);
  content.adults = 2;
  content.validUntil = "";
  const stamp = new Date().toISOString();
  const due = new Date(Date.now() + 48 * 3600000).toISOString();
  const frozen = { ...content, options: content.options.map(option => ({ ...option, ...optionAmounts(option) })) };
  const snapshot = {
    quoteNumber: "EB-Q-DEMO-HOLD", quoteVersion: 1, approvedAt: stamp, approvedBy: owner.name,
    pricedPackage: true, paymentHandledInBooking: true,
    company: { legalName: "Early Bird Vacations" }, customer: { name: original.name },
    content: publicQuoteForRole({ content: frozen }, "sales").content,
  };
  await transact(async session => {
    const quotes = await collection("quotes");
    if (await quotes.findOne({ _id: id, org: agency }, { session })) return;
    const base = { org: agency, version: 1, demoSeed: true, createdAt: stamp, updatedAt: stamp };
    await (await collection("enquiries")).updateOne({ _id: id + ":enquiry", org: agency }, { $setOnInsert: {
      ...base, _id: id + ":enquiry", customerId: original._id, assigneeId: sales._id, createdById: owner._id,
      stage: "Quote sent", source: "Phone", destination: "Bali", dateMode: "Unknown", departure: "", returnDate: "",
      adults: 2, childrenAges: "", infants: 0, services: "Hotel, transfers and sightseeing",
      rooms: "One double room", hotelPreference: "Hotels listed in package", pickup: "Arrival airport", dropoff: "Departure airport",
      travelPreference: "Dates to confirm", reviewNeeded: false, nextAction: "Customer needs time to confirm leave",
      nextFollowUp: due, notes: "Fictional testing only. Do not contact.",
    } }, { session, upsert: true });
    await quotes.insertOne({
      ...base, _id: id, groupId: id, quoteNumber: snapshot.quoteNumber, quoteVersion: 1,
      customerId: original._id, enquiryId: id + ":enquiry", assigneeId: sales._id, requesterId: sales._id,
      status: "On hold", customerDecision: "On hold", decisionAt: stamp, decisionChannel: "Phone",
      decisionReason: "Customer needs time to confirm leave", lastSharedAt: stamp, content: frozen, snapshot,
      pdfStatus: "Ready", pdfDocumentId: id + ":pdf", approvedAt: stamp,
      shares: [{ id: id + ":share", sharedAt: stamp, channel: "Printed", byId: sales._id, byName: sales.name }],
    }, { session });
    await (await collection("documents")).insertOne({
      ...base, _id: id + ":pdf", quoteId: id, quoteVersion: 1, kind: "Quotation",
      storage: "snapshot", layoutVersion: 3, mimeType: "application/pdf",
    }, { session });
    await (await collection("tasks")).insertOne({
      ...base, _id: `quote:hold:${id}`, title: "Follow up on held quotation", assigneeId: sales._id,
      quoteId: id, enquiryId: id + ":enquiry", customerId: original._id, dueAt: due, status: "To do",
    }, { session });
    await (await collection("notifications")).insertOne({
      ...base, _id: id + ":notification", recipient: sales._id, recordId: id,
      title: "Sample held quotation is ready for follow-up testing", read: false,
    }, { session });
  });
}
