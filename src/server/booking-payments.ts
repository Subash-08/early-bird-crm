import type { Actor } from "@/lib/domain";
import { collection } from "./db";
import { bookingFinanceLookups, bookingFinanceOverview } from "./booking-finance-overview";
export async function bookingPaymentRegister(actor: Actor, params: URLSearchParams) {
  if (actor.role === "operations") throw new Error("403: Payments are available to Owner and assigned Sales.");
  const requestedPage = Number(params.get("page") || 1);
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) throw new Error("400: Choose a valid page.");
  const page = requestedPage, size = 20;
  const search = (params.get("q") || "").trim().slice(0, 80);
  const from = params.get("from") || "", to = params.get("to") || "";
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const validDate = (value: string) => date.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  if ((from && !validDate(from)) || (to && !validDate(to)) || (from && to && from > to)) throw new Error("400: Choose a valid date range.");
  const staffId = params.get("staff") || "", view = params.get("view") || "";
  const match = { org: actor.org, ...(actor.role === "sales" ? { salesAssigneeId: actor.id } : staffId ? { salesAssigneeId: staffId } : {}),
    ...(from || to ? { createdAt: { ...(from ? { $gte: new Date(from + "T00:00:00+05:30").toISOString() } : {}),
      ...(to ? { $lte: new Date(to + "T23:59:59.999+05:30").toISOString() } : {}) } } : {}) };
  const regex = [...search].map(char => (".*+?^$" + "{}()|[]\\").includes(char) ? "\\" + char : char).join("");
  const stages: any[] = [
    { $match: match },
    { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer",
      pipeline: [{ $match: { org: actor.org } }, { $project: { name: 1 } }] } },
    ...(search ? [{ $match: { $or: [{ bookingNumber: { $regex: regex, $options: "i" } }, { destination: { $regex: regex, $options: "i" } }, { "customer.name": { $regex: regex, $options: "i" } }] } }] : []),
    { $lookup: { from: "invoices", localField: "_id", foreignField: "bookingId", as: "invoice",
      pipeline: [{ $match: { org: actor.org, status: { $in: ["Issued", "Draft"] } } },
        { $set: { rank: { $cond: [{ $eq: ["$status", "Issued"] }, 1, 0] } } },
        { $sort: { rank: -1, createdAt: -1 } }, { $limit: 1 }, { $project: { status: 1 } }] } },
    { $set: { invoiceStatus: { $ifNull: [{ $first: "$invoice.status" }, "$invoiceStatus"] } } },
    { $sort: { createdAt: -1, _id: 1 } },
    { $project: { bookingNumber: 1, destination: 1, status: 1, invoiceStatus: 1, currency: 1, totalMinor: 1,
      paymentTracking: 1, verifiedPaidMinor: 1, refundedMinor: 1, refundPendingMinor: 1, unappliedCreditMinor: 1, outstandingMinor: 1,
      customerName: { $ifNull: [{ $first: "$customer.name" }, "Customer"] } } },
    ...bookingFinanceLookups(actor.org, "_id") ];
  const totals = new Map<string, {currency:string;received:number;pending:number;due:number;refundDue:number;refunded:number;credit:number}>();
  const rows: any[] = []; let count = 0;
  const cursor = (await collection("bookings")).aggregate(stages);
  try {
    for await (const booking of cursor) {
      const finance = bookingFinanceOverview(booking);
      if (view === "pending" && (!finance.tracking || !finance.pendingMinor)) continue;
      if (view === "due" && (!finance.tracking || !finance.balanceMinor)) continue;
      if (view === "refund" && (!finance.tracking || (!finance.creditMinor && !finance.refundPendingMinor))) continue;
      if (finance.tracking) {
        const total = totals.get(finance.currency) || {currency:finance.currency,received:0,pending:0,due:0,refundDue:0,refunded:0,credit:0};
        total.received += finance.verifiedMinor; total.pending += finance.pendingMinor; total.due += finance.balanceMinor;
        total.refundDue += finance.refundPendingMinor; total.refunded += finance.refundedMinor; total.credit += Math.max(0,finance.creditMinor-finance.refundPendingMinor); totals.set(finance.currency,total);
      }
      if (count >= (page-1)*size && rows.length < size) rows.push({id:booking._id,number:booking.bookingNumber,customer:booking.customerName,destination:booking.destination,status:booking.status,invoiceStatus:booking.invoiceStatus || "Draft",finance});
      count++;
    }
  } finally { await cursor.close(); }
  return {rows,totals:[...totals.values()],count,page,pages:Math.max(1,Math.ceil(count/size))};
}
