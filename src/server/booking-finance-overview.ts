import type { Document } from "mongodb";
import { effectiveEntries } from "@/lib/settlement-domain";

export function bookingFinanceLookups(org: string, bookingField: string): Document[] {
  return [
    { $lookup: { from: "payments", localField: bookingField, foreignField: "bookingId", as: "bookingPayments", pipeline: [
      { $match: { org, bookingId: { $type: "string" }, status: { $in: ["Verified", "Pending verification", "Rejected", "Reversed"] } } },
      { $group: { _id: null,
        hasVerifiedHistory: { $max: { $in: ["$status", ["Verified", "Reversed"]] } },
        verifiedMinor: { $sum: { $cond: [{ $eq: ["$status", "Verified"] }, "$amountMinor", 0] } },
        pendingMinor: { $sum: { $cond: [{ $eq: ["$status", "Pending verification"] }, "$amountMinor", 0] } },
      } },
    ] } },
    { $lookup: { from: "settlementEntries", localField: bookingField, foreignField: "bookingId", as: "bookingRefunds", pipeline: [
      { $match: { org, bookingId: { $type: "string" }, status: "Posted", kind: { $in: ["Refund approved", "Refund paid", "Refund released", "Reversal"] } } },
      { $project: { kind: 1, status: 1, targetId: 1, baseMinor: 1 } },
    ] } },
  ];
}

export function bookingFinanceOverview(booking: Document) {
  const currency = typeof booking.currency === "string" && /^[A-Z]{3}$/.test(booking.currency) ? booking.currency : "INR";
  const agreedMinor = Number(booking.totalMinor ?? 0);
  if (booking.paymentTracking === false) return { currency, agreedMinor, tracking: false as const };
  const payments = booking.bookingPayments?.[0];
  const verifiedMinor = Number(payments?.hasVerifiedHistory ? payments.verifiedMinor : (booking.verifiedPaidMinor ?? 0));
  const pendingMinor = Number(payments?.pendingMinor ?? 0);
  const refunds = effectiveEntries(booking.bookingRefunds || []);
  const sumRefunds = (kind: string) => refunds.filter(row => row.kind === kind).reduce((total, row) => total + Number(row.baseMinor || 0), 0);
  const hasRefundHistory = booking.bookingRefunds?.some((entry: Document) => entry.kind !== "Reversal");
  const refundedMinor = hasRefundHistory ? sumRefunds("Refund paid") : Number(booking.refundedMinor ?? 0);
  const refundPendingMinor = hasRefundHistory
    ? Math.max(0, sumRefunds("Refund approved") - sumRefunds("Refund released") - refundedMinor) : Number(booking.refundPendingMinor ?? 0);
  const netReceived = verifiedMinor - refundedMinor;
  const balanceMinor = payments?.hasVerifiedHistory || booking.verifiedPaidMinor != null
    ? Math.max(0, agreedMinor - netReceived) : Number(booking.outstandingMinor ?? agreedMinor);
  const creditMinor = payments?.hasVerifiedHistory || booking.verifiedPaidMinor != null
    ? Math.max(0, netReceived - agreedMinor) : Number(booking.unappliedCreditMinor ?? 0);
  return { currency, agreedMinor, tracking: true as const, verifiedMinor, pendingMinor, balanceMinor, creditMinor, refundPendingMinor, refundedMinor };
}
