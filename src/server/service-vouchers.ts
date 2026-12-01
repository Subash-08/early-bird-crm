import { z } from "zod";
import { type ClientSession } from "mongodb";
import { type Actor } from "@/lib/domain";
import { voucherContent, voucherMatchesBooking, voucherPax, type VoucherContent } from "@/lib/service-voucher";
import { indiaInput, shortIndiaTime } from "@/lib/workspace-time";
import { audit, transact } from "./crm";
import { collection, type Row } from "./db";
import { buildServiceVoucher } from "./service-voucher-pdf";

async function access(actor: Actor, bookingId: string, session?: ClientSession) {
  if (actor.role !== "owner" && actor.role !== "sales") throw new Error("403: Service vouchers are for Owner and assigned Sales.");
  const booking = await (await collection("bookings")).findOne({ _id: bookingId, org: actor.org }, { session });
  if (!booking) throw new Error("404: Booking not found.");
  if (actor.role === "sales" && booking.salesAssigneeId !== actor.id) throw new Error("403: Booking is not assigned to you.");
  return booking;
}

function closed(booking: Row) {
  return booking.financialClosed || ["Cancelled", "Cancellation pending refund", "Trip completed"].includes(booking.status);
}

function prefill(booking: Row, arrangements: Row[]): { content: VoucherContent; warning: string } {
  const packageData = booking.agreementSnapshot?.content || {};
  const option = booking.agreementSnapshot?.selectedOptionId;
  const belongs = (row: { optionId?: string }) => !row.optionId || row.optionId === option;
  const roster: Row[] = booking.travellers || [];
  const travellers = roster.filter(row => !row.cancelled);
  const lead = travellers.find(row => row.lead) || travellers[0];
  const count = (type: string) => travellers.filter(row => row.type === type).length;
  const expected = booking.expectedTravellers || packageData;
  const useAcceptedAdults = roster.length === travellers.length &&
    (travellers.length === 0 || (travellers.length === 1 && lead?.lead && lead.type === "Adult")) &&
    Number.isInteger(expected.adults) && expected.adults > count("Adult") && expected.adults <= 999;
  const value = (part: unknown) => part == null || part === 0 ? "" : String(part);
  const dates = (first: unknown, second: unknown) => [value(first), value(second)].filter(Boolean).join(" ");
  const content = voucherContent.parse({
    number: "", guest: lead?.name || booking.payer?.name || "", destination: booking.destination || "",
    start: booking.serviceStart || "", end: booking.serviceEnd || "",
    phone: lead?.phone || booking.payer?.phone || "", email: z.email().safeParse(booking.payer?.email).data || "",
    adults: useAcceptedAdults ? expected.adults : count("Adult"), children: count("Child"), infants: count("Infant"),
    flights: (packageData.transport || []).filter(belongs).filter((leg: Row) => leg.mode === "Flight" && leg.responsibility !== "Not required")
      .map((leg: Row) => [dates(leg.from, leg.to), "", value(leg.provider), "", value(leg.date), value(leg.time), "", ""]),
    hotels: (packageData.stays || []).filter(belongs).map((stay: Row) => [
      value(stay.city), value(stay.property), value(stay.nights), value(stay.rooms), dates(stay.roomType, stay.mealPlan),
      value(stay.checkIn), value(stay.checkOut), "", "",
    ]),
    itinerary: (packageData.itinerary || []).slice(0, 120).map((day: Row) => [
      value(day.day), value(day.date), value(day.pickupWindow), [day.title, day.activities].filter(Boolean).join("\n"), value(day.transfers),
    ]),
    meeting: [], requirements: "", emergency: "", office: "", operations: "", notes: "",
  });
  for (const hotel of arrangements) {
    const name = value(hotel.title);
    const city = value(hotel.location);
    const matched = content.hotels.find(row => row[1].toLowerCase() === name.toLowerCase() &&
      (!city || !row[0] || row[0].toLowerCase() === city.toLowerCase()));
    const row = matched || [city, name, "", "", "", "", "", "", ""];
    row[5] = hotel.startAt ? shortIndiaTime(hotel.startAt) : row[5];
    row[6] = hotel.endAt ? shortIndiaTime(hotel.endAt) : row[6];
    row[7] = value(hotel.confirmationReference);
    if (!matched && content.hotels.length < 120) content.hotels.push(row);
  }
  const rosterMismatch = (Number.isFinite(expected.adults) && expected.adults !== count("Adult")) ||
    (Number.isFinite(expected.infants) && expected.infants !== content.infants) ||
    (expected.childrenAges && !content.children);
  const warning = useAcceptedAdults
    ? "The accepted package lists " + expected.adults + " adults. The booking traveller list has " +
      count("Adult") + " adult(s) saved, so the suggested adult count uses the accepted package. Confirm the actual group before issuing."
    : rosterMismatch ? "The accepted package and active traveller list differ. The voucher uses the active booking travellers. Confirm the actual group before issuing." : "";
  return { content, warning };
}

const draftKey = (org: string, bookingId: string) => org + ":" + bookingId;
async function currentIssueBlock(booking: Row, session?: ClientSession) {
  if (closed(booking)) return "This booking is closed. Issued vouchers remain available in history.";
  if (booking.packageChangePending || await (await collection("bookingChanges")).findOne(
    { org: booking.org, bookingId: booking._id, status: { $in: ["Pending review", "Awaiting customer"] } },
    { session, projection: { _id: 1 } },
  )) return "Resolve the pending booking or quotation change before issuing.";
  if (!booking.serviceStart || !booking.serviceEnd) return "Confirm the travel dates in the booking before issuing.";
  return "";
}

function needsRevision(booking: Row, latest: Row) {
  return !voucherMatchesBooking(booking, latest);
}

export async function serviceVoucherChangeSummary(booking: Row) {
  const issued = await collection("serviceVouchers");
  const [versions, draft] = await Promise.all([
    issued.find({ org: booking.org, bookingId: booking._id }, {
      projection: { number: 1, revision: 1, issuedAt: 1, quoteId: 1, bookingChangeId: 1, "content.start": 1, "content.end": 1 },
    }).sort({ revision: -1 }).limit(10).toArray(),
    (await collection("serviceVoucherDrafts")).findOne({ org: booking.org, _id: draftKey(booking.org, booking._id) }, { projection: { _id: 1 } }),
  ]);
  return {
    versions: versions.map(row => ({ id: row._id, number: row.number, revision: row.revision, issuedAt: row.issuedAt })),
    hasDraft: Boolean(draft),
    needsRevision: Boolean(versions[0] && !closed(booking) && needsRevision(booking, versions[0])),
    readOnly: Boolean(closed(booking)),
  };
}

export async function serviceVoucherWorkspace(actor: Actor, bookingId: string) {
  const booking = await access(actor, bookingId);
  const [drafts, issued] = await Promise.all([collection("serviceVoucherDrafts"), collection("serviceVouchers")]);
  const [draft, history, issueBlock, hotels] = await Promise.all([
    drafts.findOne({ _id: draftKey(actor.org, bookingId), org: actor.org }),
    issued.find({ org: actor.org, bookingId })
      .project<{ _id: string; number: string; revision: number; issuedAt: string; issuedBy: string }>({
        number: 1, revision: 1, issuedAt: 1, issuedBy: 1,
      }).sort({ revision: -1 }).toArray(),
    currentIssueBlock(booking),
    (await collection("arrangements")).find({ org: actor.org, bookingId, type: "Hotel", confirmationStatus: "Confirmed" },
      { projection: { title: 1, location: 1, startAt: 1, endAt: 1, confirmationReference: 1 } }).limit(120).toArray(),
  ]);
  const latest = history[0] ? await issued.findOne({ _id: history[0]._id, org: actor.org }) : null;
  const defaults = prefill(booking, hotels);
  return {
    bookingVersion: booking.version,
    bookingDefaults: defaults.content,
    draft: draft ? { version: draft.version, token: draft.token, content: draft.content as VoucherContent } : null,
    initial: latest ? { ...latest.content, start: defaults.content.start, end: defaults.content.end } as VoucherContent : defaults.content,
    history, issueBlock, warning: latest && needsRevision(booking, latest) ? "Trip details changed after the last voucher was issued. Review and issue a revision before sharing." : defaults.warning,
    readOnly: Boolean(closed(booking)),
  };
}

const target = z.object({ bookingId: z.string().min(1).max(160), bookingVersion: z.number().int().positive(), draftVersion: z.number().int().nonnegative(), draftToken: z.string().max(36) });
const saveSchema = target.extend({ content: voucherContent }).strict();
const issueSchema = target.extend({ confirmed: z.literal(true, "Confirm that the services and voucher details have been checked.") }).strict();

export async function saveServiceVoucher(actor: Actor, input: unknown) {
  const p = saveSchema.parse(input);
  return transact(async session => {
    const booking = await access(actor, p.bookingId, session);
    if (closed(booking)) throw new Error("This booking is closed.");
    if (booking.version !== p.bookingVersion) throw new Error("409: Booking details changed. Reload and review them before saving.");
    const drafts = await collection("serviceVoucherDrafts");
    const key = draftKey(actor.org, p.bookingId);
    const existing = await drafts.findOne({ _id: key, org: actor.org }, { session });
    if ((existing?.version || 0) !== p.draftVersion || (existing?.token || "") !== p.draftToken) throw new Error("409: The voucher draft changed. Reload before saving.");
    const token = crypto.randomUUID();
    const fields = { token, bookingId: p.bookingId, org: actor.org, content: p.content, bookingChangeId: booking.latestChangeId || "", updatedAt: new Date().toISOString() };
    if (existing) {
      await drafts.updateOne({ _id: key, org: actor.org, version: p.draftVersion },
        { $set: fields, $inc: { version: 1 } }, { session });
    } else {
      await drafts.insertOne({ _id: key, version: 1, ...fields }, { session });
    }
    return { version: p.draftVersion + 1, token };
  });
}

function validateIssue(content: VoucherContent, booking: Row) {
  if (!content.guest || !content.destination || voucherPax(content) < 1)
    throw new Error("Add the guest name, destination and at least one passenger.");
  if (!content.start || !content.end || content.start !== booking.serviceStart || content.end !== booking.serviceEnd)
    throw new Error("Use the confirmed booking travel dates on the voucher.");
  if (!content.itinerary.some(row => row[3]) && !content.hotels.some(row => row[1]) && !content.flights.some(row => row.some(Boolean)))
    throw new Error("Add at least one flight, hotel or itinerary program before issuing.");
  if (content.hotels.some(row => row.some(Boolean) && !row[1])) throw new Error("Enter the hotel name for every hotel row.");
}

export async function issueServiceVoucher(actor: Actor, input: unknown) {
  const p = issueSchema.parse(input);
  const booking = await access(actor, p.bookingId);
  const key = draftKey(actor.org, p.bookingId);
  const draft = await (await collection("serviceVoucherDrafts")).findOne({ _id: key, org: actor.org });
  if (!draft || draft.version !== p.draftVersion || draft.token !== p.draftToken) throw new Error("409: Save the latest voucher draft before issuing.");
  if (booking.restoredAt && draft.bookingChangeId !== booking.latestChangeId)
    throw new Error("Review and save the voucher draft again after the trip was restored.");
  const checked = voucherContent.parse(draft.content);
  validateIssue(checked, booking);
  // Preflight the same renderer before recording an issued version.
  await buildServiceVoucher(checked, 1, true);
  return transact(async session => {
    const current = await access(actor, p.bookingId, session);
    if (current.version !== p.bookingVersion) throw new Error("409: Booking details changed. Reload before issuing.");
    const blocker = await currentIssueBlock(current, session);
    if (blocker) throw new Error(blocker);
    // Serialize issuance against changes/cancellation that write the booking.
    await (await collection("bookings")).updateOne(
      { _id: current._id, org: actor.org, version: p.bookingVersion },
      { $inc: { financialRevision: 1 } }, { session },
    );
    const drafts = await collection("serviceVoucherDrafts");
    const deleted = await drafts.deleteOne({ _id: key, org: actor.org, version: p.draftVersion, token: p.draftToken }, { session });
    if (!deleted.deletedCount) throw new Error("409: The voucher draft changed. Save it again before issuing.");
    const issued = await collection("serviceVouchers");
    const previous = await issued.find({ org: actor.org, bookingId: p.bookingId }, { session })
      .sort({ revision: -1 }).limit(1).next();
    const timestamp = new Date().toISOString();
    const year = indiaInput(timestamp).slice(0, 4);
    let number = previous?.number || checked.number;
    if (!previous) {
      const reserved = await collection("serviceVoucherNumbers");
      if (!number) {
        do {
          const counter = await (await collection("counters")).findOneAndUpdate(
            { _id: "voucher:" + actor.org + ":" + year },
            { $inc: { value: 1 }, $setOnInsert: { org: actor.org, version: 1 } },
            { session, upsert: true, returnDocument: "after" },
          );
          number = "EB-SV-" + year + "-" + String(counter!.value).padStart(4, "0");
        } while (await reserved.findOne({ _id: actor.org + ":" + number }, { session }));
      }
      if (await reserved.findOne({ _id: actor.org + ":" + number }, { session }))
        throw new Error("That voucher number is already in use.");
      await reserved.insertOne({ _id: actor.org + ":" + number, org: actor.org, version: 1, bookingId: p.bookingId }, { session });
    }
    const revision = (previous?.revision || 0) + 1;
    const id = crypto.randomUUID();
    await issued.insertOne({
      _id: id, org: actor.org, version: 1, bookingId: p.bookingId, number, revision,
      content: { ...checked, number }, issuedAt: timestamp, issuedBy: actor.name,
      issuedById: actor.id, quoteId: current.quoteId || "", bookingChangeId: current.latestChangeId || "",
      layoutVersion: 1,
    }, { session });
    await audit(actor, p.bookingId, "Service voucher " + number + " revision " + revision + " issued", session);
    return id;
  });
}

export async function serviceVoucherPdf(actor: Actor, bookingId: string, id: string) {
  await access(actor, bookingId);
  const isDraft = id === "draft";
  const row = isDraft
    ? await (await collection("serviceVoucherDrafts")).findOne({ _id: draftKey(actor.org, bookingId), org: actor.org })
    : await (await collection("serviceVouchers")).findOne({ _id: id, org: actor.org, bookingId });
  if (!row) throw new Error("404: Voucher not found.");
  const content = voucherContent.parse(row.content);
  return {
    bytes: await buildServiceVoucher(content, row.revision || 1, isDraft, row.issuedAt || row.updatedAt),
    filename: (isDraft ? "service-voucher-draft" : content.number.replaceAll("/", "-") + "-v" + row.revision) + ".pdf",
  };
}
