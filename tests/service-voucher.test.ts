import { beforeAll, afterAll, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { PDFDocument } from "pdf-lib";
import type { Actor } from "../src/lib/domain";

let replica: MongoMemoryReplSet;
let database: typeof import("../src/server/db");
const owner: Actor = { id: "owner", authId: "owner", org: "voucher-test", role: "owner", name: "Owner" };
const sales: Actor = { id: "sales", authId: "sales", org: owner.org, role: "sales", name: "Sales" };
const bookingId = "voucher-test-booking";

beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = replica.getUri();
  process.env.MONGODB_DB_NAME = "service_voucher_test";
  database = await import("../src/server/db");
  await database.indexes();
}, 60000);

afterAll(async () => {
  if (database) await (await database.client()).close();
  if (replica) await replica.stop();
});

it("issues and revises customer vouchers after partial payment while keeping previous copies", async () => {
  const bookings = await database.collection("bookings");
  await bookings.insertOne({
    _id: bookingId, org: owner.org, version: 1, quoteId: "accepted", salesAssigneeId: sales.id,
    destination: "Kerala", status: "Ready for coordination", invoiceStatus: "Issued",
    totalMinor: 5000000, verifiedPaidMinor: 2000000, outstandingMinor: 3000000,
    serviceStart: "2027-01-01", serviceEnd: "2027-01-04",
    payer: { name: "Guest", email: "guest@example.test", pan: "PRIVATE" },
    travellers: [{ name: "Guest", type: "Adult", lead: true, passportNumber: "PRIVATE" }],
    expectedTravellers: { adults: 2, infants: 0 },
    agreementSnapshot: { content: { itinerary: [{ day: 1, title: "Arrival", activities: "Long program text. ".repeat(120) }], internalNotes: "PRIVATE" } },
  });
  const { serviceVoucherWorkspace, saveServiceVoucher, issueServiceVoucher, serviceVoucherPdf } = await import("../src/server/service-vouchers");
  await expect(serviceVoucherWorkspace({ ...sales, id: "stranger" }, bookingId)).rejects.toThrow("403");
  await expect(serviceVoucherWorkspace({ ...sales, role: "operations" }, bookingId)).rejects.toThrow("403");
  const initial = await serviceVoucherWorkspace(sales, bookingId);
  expect(JSON.stringify(initial)).not.toContain("PRIVATE");
  expect(initial.initial.guest).toBe("Guest");
  expect(initial.initial.itinerary[0][3].length).toBeGreaterThan(1500);
  expect(initial.warning).toContain("traveller list");
  expect(initial.initial.adults).toBe(2);
  const originalTravellers = (await bookings.findOne({ _id: bookingId }))!.travellers;
  await bookings.updateOne({ _id: bookingId }, { $set: { travellers: [...originalTravellers, { name: "Cancelled demo guest", type: "Adult", cancelled: true }] } });
  expect((await serviceVoucherWorkspace(sales, bookingId)).initial.adults).toBe(1);
  await bookings.updateOne({ _id: bookingId }, { $set: { travellers: originalTravellers } });
  expect(initial.issueBlock).toBe("");
  const base = { bookingId, bookingVersion: 1, draftVersion: 0, draftToken: "" };
  const draft = await saveServiceVoucher(sales, { ...base, content: initial.initial });
  const issue = { ...base, draftVersion: draft.version, draftToken: draft.token, confirmed: true };
  await expect(issueServiceVoucher(sales, { ...issue, confirmed: false })).rejects.toThrow("services");
  await bookings.updateOne({ _id: bookingId }, { $set: { packageChangePending: true } });
  await expect(issueServiceVoucher(sales, issue)).rejects.toThrow("pending");
  await bookings.updateOne({ _id: bookingId }, { $set: { packageChangePending: false } });
  const id = await issueServiceVoucher(sales, issue);
  await expect(issueServiceVoucher(sales, issue)).rejects.toThrow("draft");
  const { settlementView } = await import("../src/server/settlements");
  const { snapshot } = await import("../src/server/crm");
  await (await database.collection("quotes")).insertOne({
    _id: "accepted", org: owner.org, version: 1, assigneeId: "previous-sales",
    status: "Superseded", quoteNumber: "EB-Q-VOUCHER", quoteVersion: 2, pdfStatus: "Ready", pdfDocumentId: "quote-pdf",
  });
  await (await database.collection("documents")).insertOne({ _id: "quote-pdf", org: owner.org, quoteId: "accepted", version: 1 });
  const focused = () => snapshot(sales, "bookings", { recordId: bookingId });
  expect((await focused()).bookings[0].customerDocuments).toMatchObject({
    quote: { id: "accepted", number: "EB-Q-VOUCHER", version: 2, ready: true },
    voucher: { id, version: 1, needsRevision: false },
  });
  expect((await snapshot({ ...sales, id: "stranger" }, "bookings", { recordId: bookingId })).bookings).toEqual([]);

  expect((await settlementView(sales, bookingId)).voucher).toMatchObject({
    versions: [{ id, revision: 1 }], hasDraft: false, needsRevision: false,
  });
  const first = await serviceVoucherPdf(owner, bookingId, id);
  const pages = (await PDFDocument.load(first.bytes)).getPages();
  expect(pages).toHaveLength(3);
  expect(pages[0].getWidth()).toBeCloseTo(595.276);
  await bookings.updateOne({ _id: bookingId }, { $set: { serviceEnd: "2027-01-07" }, $inc: { version: 1 } });
  const revision = await serviceVoucherWorkspace(owner, bookingId);
  expect(revision.warning).toContain("changed after");
  expect((await focused()).bookings[0].customerDocuments.voucher.needsRevision).toBe(true);
  expect((await settlementView(sales, bookingId)).voucher.needsRevision).toBe(true);
  expect(revision.initial.end).toBe("2027-01-07");
  const secondDraft = await saveServiceVoucher(owner, { ...base, bookingVersion: 2, content: {
    ...revision.initial, itinerary: Array.from({ length: 24 }, (_, i) => [String(i + 1), "", "", "Day plan ".repeat(40), "Car"]),
  } });
  const second = await issueServiceVoucher(owner, { ...issue, bookingVersion: 2, draftVersion: secondDraft.version, draftToken: secondDraft.token });
  const updated = await serviceVoucherWorkspace(sales, bookingId);
  expect(updated.history.map(row => row.revision)).toEqual([2, 1]);
  expect((await focused()).bookings[0].customerDocuments.voucher).toMatchObject({ id: second, version: 2, needsRevision: false });
  const voucherHistory = (await settlementView(sales, bookingId)).voucher;
  expect(voucherHistory.versions.map(row => row.revision)).toEqual([2, 1]);
  expect(voucherHistory.needsRevision).toBe(false);
  expect(voucherHistory.versions[0]).not.toHaveProperty("content");
  expect(updated.history[0].number).toBe(updated.history[1].number);
  expect((await PDFDocument.load((await serviceVoucherPdf(sales, bookingId, second)).bytes)).getPageCount()).toBeGreaterThan(3);
  expect((await serviceVoucherPdf(owner, bookingId, id)).bytes).toEqual(first.bytes);
  expect(await bookings.findOne({ _id: bookingId })).toMatchObject({ invoiceStatus: "Issued", outstandingMinor: 3000000 });
  await bookings.updateOne({ _id: bookingId }, { $set: { status: "Cancelled" } });
  expect((await serviceVoucherWorkspace(sales, bookingId)).readOnly).toBe(true);
  await expect(saveServiceVoucher(sales, { ...base, bookingVersion: 2, content: initial.initial })).rejects.toThrow("closed");
  expect((await serviceVoucherPdf(owner, bookingId, id)).bytes).toEqual(first.bytes);
}, 60000);
