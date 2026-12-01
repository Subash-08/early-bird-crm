import { z } from "zod";

export const voucherTables = {
  flights: ["Movement", "Airport", "Airline", "Flight No.", "Date", "Time", "Terminal", "Gate No."],
  hotels: ["City", "Hotel", "Nights", "Rooms", "Room Type / Meal Plan", "Check-in Date / Time", "Check-out Date / Time", "Confirmation No.", "Booked By"],
  itinerary: ["Day", "Date", "Time", "Program", "Transfer Type"],
  meeting: ["Airport", "Airport Rep", "Contact Number", "Gate / Meeting Point"],
} as const;

const short = z.string().trim().max(500);
const rows = (count: number, cellLimit = 1500) => z.array(z.array(z.string().trim().max(cellLimit)).length(count)).max(120);
const quantity = z.number().int().min(0).max(999);
const day = z.union([z.literal(""), z.iso.date()]);
export const voucherContent = z.object({
  number: z.string().trim().toUpperCase().regex(/^[A-Z0-9/-]{0,40}$/, "Use letters, numbers, slashes or hyphens for the voucher number."),
  guest: short, destination: short, start: day, end: day, phone: short,
  email: z.union([z.literal(""), z.email()]),
  adults: quantity, children: quantity, infants: quantity,
  flights: rows(8), hotels: rows(9), itinerary: rows(5, 10500), meeting: rows(4),
  requirements: z.string().trim().max(2000),
  emergency: short, office: short, operations: short,
  notes: z.string().trim().max(3000),
}).strict();
export type VoucherContent = z.infer<typeof voucherContent>;
export type VoucherTable = keyof typeof voucherTables;

export function voucherPax(content: VoucherContent) {
  return content.adults + content.children + content.infants;
}

export function voucherMatchesBooking(
  booking: { [key: string]: unknown; serviceStart?: string; serviceEnd?: string; quoteId?: string; latestChangeId?: string },
  voucher: { [key: string]: unknown; content?: { start?: string; end?: string }; quoteId?: string; bookingChangeId?: string },
) {
  return voucher.content?.start === booking.serviceStart && voucher.content?.end === booking.serviceEnd &&
    (voucher.quoteId || "") === (booking.quoteId || "") &&
    (voucher.bookingChangeId || "") === (booking.latestChangeId || "");
}
