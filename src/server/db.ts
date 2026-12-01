import { MongoClient, type Document } from "mongodb";
let connection: Promise<MongoClient> | undefined;
export async function client() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Setup required: add MONGODB_URI to .env.local.");
  if (!connection) {
    const mongo = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 });
    connection = mongo.connect().catch(async error => {
      connection = undefined;
      await mongo.close().catch(() => undefined);
      throw error;
    });
  }
  return connection;
}
export async function db() {
  return (await client()).db(process.env.MONGODB_DB_NAME || "earlybird_dev");
}
export type Row = Document & { _id: string; org: string; version: number };
export async function collection(name: string) {
  return (await db()).collection<Row>(name);
}
export const org = () => process.env.APP_ORG_ID || "earlybird";
async function ensureIssuedInvoiceIndex() {
  const invoices = (await db()).collection("invoices");
  await invoices.createIndex({ invoiceNumber: 1, org: 1 }, {
    name: "issued_invoice_number", unique: true, partialFilterExpression: { invoiceNumber: { $type: "string" } },
  });
  const old = (await invoices.indexes()).find(index => index.name === "org_1_invoiceNumber_1" && index.unique && index.sparse);
  if (old) {
    try { await invoices.dropIndex(old.name!); }
    catch (error) { if ((error as { code?: number }).code !== 27) throw error; }
  }
}
export async function indexes() {
  const d = await db();
  await Promise.all([
    d.collection("tasks").createIndex({ dueAt: 1, _id: 1 }, { name: "task_reminder_due" }),
    d.collection("bookings").createIndex({ advanceDueAt: 1, _id: 1 }, { name: "booking_reminder_advance" }),
    d.collection("bookings").createIndex({ balanceDueAt: 1, _id: 1 }, { name: "booking_reminder_balance" }),
    d.collection("settlementEntries").createIndex({ dueAt: 1, _id: 1 }, { name: "settlement_reminder_due" }),
    d.collection("settlementEntries").createIndex({ org: 1, bookingId: 1, status: 1, createdAt: -1 }),
    d.collection("settlementEntries").createIndex({ org: 1, referenceKey: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["Pending review", "Posted"] } } }),
    d.collection("settlementEntries").createIndex({ status: 1, kind: 1, dueAt: 1 }),
    d.collection("serviceVouchers").createIndex({ org: 1, bookingId: 1, revision: -1 }, { unique: true }),
    d.collection("bookingChanges").createIndex({ org: 1, bookingId: 1, status: 1 }),
    d.collection("staff").createIndex({ org: 1, email: 1 }, { unique: true }),
    d
      .collection("staff")
      .createIndex({ authId: 1 }, { unique: true, sparse: true }),
    d
      .collection("tokens")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    d
      .collection("uploads")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    d
      .collection("tasks")
      .createIndex({ org: 1, assigneeId: 1, status: 1, dueAt: 1 }),
    d.collection("tasks").createIndex({ org: 1, dueAt: 1 }),
    d.collection("tasks").createIndex({ org: 1, assigneeId: 1, dueAt: 1 }),
    d.collection("staffActivityEvents").createIndex({ org: 1, staffId: 1, occurredAt: -1 }),
    d.collection("tasks").createIndex({ org: 1, customerId: 1, dueAt: -1 }),
    d.collection("enquiries").createIndex({ org: 1, assigneeId: 1, stage: 1 }),
    d.collection("enquiries").createIndex({ org: 1, createdById: 1, updatedAt: -1 }),
    d.collection("enquiries").createIndex({ org: 1, collaboratorIds: 1, updatedAt: -1 }),
    d.collection("activity").createIndex({ org: 1, recordId: 1, createdAt: -1, _id: -1 }),
    d.collection("enquiries").createIndex({ org: 1, createdAt: -1, source: 1, stage: 1 }),
    d.collection("enquiries").createIndex({ org: 1, updatedAt: -1 }),
    d.collection("enquiries").createIndex({ org: 1, stage: 1, updatedAt: -1 }),
    d.collection("enquiries").createIndex({ org: 1, customerId: 1, updatedAt: -1 }),
    d.collection("quoteTemplates").createIndex({ org: 1, name: 1, _id: 1 }),
    d.collection("quoteTemplates").createIndex({ org: 1, active: 1, name: 1 }),
    d.collection("customers").createIndex({ org: 1, phone: 1 }),
    d.collection("customers").createIndex({ org: 1, name: 1 }),
    d.collection("customers").createIndex({ org: 1, email: 1 }),
    d.collection("customers").createIndex({ org: 1, assigneeId: 1, updatedAt: -1 }),
    d
      .collection("notifications")
      .createIndex({ org: 1, recipient: 1, createdAt: -1 }),
    d
      .collection("notifications")
      .createIndex({ org: 1, recipient: 1, read: 1, createdAt: -1 }),
    d
      .collection("rateLimits")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    d
      .collection("quotes")
      .createIndex(
        { org: 1, quoteNumber: 1, quoteVersion: 1 },
        { unique: true },
      ),
    d.collection("quotes").createIndex({ org: 1, groupId: 1, status: 1 }),
    d
      .collection("quotes")
      .createIndex({ org: 1, assigneeId: 1, updatedAt: -1 }),
    d.collection("quotes").createIndex({ org: 1, updatedAt: -1 }),
    d.collection("quotes").createIndex({ org: 1, status: 1, updatedAt: -1 }),
    d.collection("quotes").createIndex({ org: 1, customerId: 1, updatedAt: -1 }),
    d
      .collection("documentJobs")
      .createIndex({ org: 1, status: 1, createdAt: 1 }),
    d
      .collection("bookings")
      .createIndex({ org: 1, bookingNumber: 1 }, { unique: true }),
    d
      .collection("bookings")
      .createIndex({ org: 1, quoteId: 1 }, { unique: true }),
    d
      .collection("bookings")
      .createIndex({ org: 1, salesAssigneeId: 1, updatedAt: -1 }),
    d
      .collection("bookings")
      .createIndex({ org: 1, createdAt: -1, serviceStart: 1 }),
    d
      .collection("bookings")
      .createIndex({ org: 1, operationsAssigneeIds: 1, status: 1 }),
    d.collection("bookings").createIndex({ org: 1, updatedAt: -1 }),
    d.collection("bookings").createIndex({ org: 1, createdAt: -1, _id: 1 }),
    d.collection("bookings").createIndex({ org: 1, salesAssigneeId: 1, createdAt: -1, _id: 1 }),
    d.collection("bookings").createIndex({ org: 1, status: 1, serviceStart: 1, updatedAt: -1 }),
    d.collection("bookings").createIndex({ org: 1, customerId: 1, updatedAt: -1 }),
    d.collection("bookings").createIndex({ org: 1, enquiryId: 1, createdAt: -1, _id: -1 }),
    d.collection("bookings").createIndex({ org: 1, quoteGroupId: 1 }),
    d
      .collection("payments")
      .createIndex({ org: 1, bookingId: 1, createdAt: -1 }),
    d
      .collection("payments")
      .createIndex({ org: 1, referenceKey: 1 }, { unique: true, sparse: true }),
    d
      .collection("invoices")
      .createIndex(
        { org: 1, bookingId: 1, invoiceVersion: 1 },
        { unique: true },
      ),
    ensureIssuedInvoiceIndex(),
    d.collection("invoices").createIndex({ org: 1, bookingId: 1, createdAt: -1 }),
    d
      .collection("invoiceTemplates")
      .createIndex(
        { org: 1, active: 1 },
        { unique: true, partialFilterExpression: { active: true } },
      ),
    d
      .collection("financeDocuments")
      .createIndex({ org: 1, bookingId: 1, kind: 1 }),
    d.collection("suppliers").createIndex({ org: 1, name: 1, location: 1 }),
    d
      .collection("vehicles")
      .createIndex({ org: 1, registration: 1 }, { unique: true }),
    d
      .collection("arrangements")
      .createIndex({ org: 1, bookingId: 1, confirmationStatus: 1, startAt: 1 }),
    d
      .collection("arrangements")
      .createIndex({ org: 1, holdUntil: 1, confirmationStatus: 1 }),
    d
      .collection("tripSegments")
      .createIndex({ org: 1, driverId: 1, startAt: 1, endAt: 1 }),
    d
      .collection("tripSegments")
      .createIndex({ org: 1, vehicleId: 1, startAt: 1, endAt: 1 }),
    d
      .collection("tripSegments")
      .createIndex({ org: 1, bookingId: 1, startAt: 1 }),
    d
      .collection("readinessItems")
      .createIndex({ org: 1, bookingId: 1, key: 1 }, { unique: true }),
    d
      .collection("incidents")
      .createIndex({ org: 1, bookingId: 1, status: 1, reportedAt: -1 }),
    d
      .collection("collectionReports")
      .createIndex({ org: 1, duplicateKey: 1 }, { unique: true }),
    d
      .collection("operationsDocuments")
      .createIndex({ org: 1, bookingId: 1, kind: 1, createdAt: -1 }),
    d
      .collection("travelDocuments")
      .createIndex({ org: 1, bookingId: 1, travellerName: 1, category: 1 }),
    d
      .collection("operationsRequests")
      .createIndex({ org: 1, bookingId: 1, status: 1, createdAt: -1 }),
    d
      .collection("attendanceSessions")
      .createIndex({ org: 1, staffId: 1, workDate: 1 }, { unique: true }),
    d
      .collection("attendanceSessions")
      .createIndex({ org: 1, workDate: 1, status: 1 }),
    d
      .collection("attendanceEvents")
      .createIndex({ org: 1, staffId: 1, createdAt: -1 }),
    d
      .collection("attendanceExceptions")
      .createIndex({ org: 1, staffId: 1, workDate: 1, status: 1 }),
    d
      .collection("attendanceExceptions")
      .createIndex({ org: 1, status: 1, createdAt: -1 }),
  ]);
  await d.collection("migrations").bulkWrite([
    { updateOne: { filter: { _id: "phase5-v1" as never }, update: { $setOnInsert: { appliedAt: new Date() } }, upsert: true } },
    {
      updateOne: {
        filter: { _id: "phase1-v1" as never },
        update: { $setOnInsert: { appliedAt: new Date() } },
        upsert: true,
      },
    },
    {
      updateOne: {
        filter: { _id: "phase3-v1" as never },
        update: { $set: { appliedAt: new Date() } },
        upsert: true,
      },
    },
    {
      updateOne: {
        filter: { _id: "phase2-v1" as never },
        update: { $set: { appliedAt: new Date() } },
        upsert: true,
      },
    },
    {
      updateOne: {
        filter: { _id: "phase4-v1" as never },
        update: { $set: { appliedAt: new Date() } },
        upsert: true,
      },
    },
    {
      updateOne: {
        filter: { _id: "attendance-v1" as never },
        update: { $setOnInsert: { appliedAt: new Date() } },
        upsert: true,
      },
    },
  ]);
}
