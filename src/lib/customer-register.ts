import { indiaInput } from "./workspace-time";
import { bookingStatusLabel } from "./booking-status-label";
import { quoteStatusLabel } from "./quote-status-label";

export const registerStages = ["New", "Contacting", "Gathering details", "Quote requested", "Quote sent", "Won", "On hold", "Lost", "Needs review", "No enquiry"];
const storedStatuses = ["No quote or booking", "Requested", "Needs information", "Draft", "Approved", "Sent", "Accepted", "Rejected", "On hold", "Changes requested", "Expired", "Superseded", "Ready for coordination", "Awaiting advance", "Ready for operations release", "Pending confirmation", "Confirmed", "Operations released", "Coordination started", "In progress", "Trip completed", "Cancellation pending refund", "Cancelled"];
export const registerStatusLabel = (status: string) => bookingStatusLabel(quoteStatusLabel(status));
export const registerStatuses = [...new Set(storedStatuses.map(registerStatusLabel))];
/** Accept old saved filter URLs while grouping legacy statuses under one visible label. */
export function registerStatusValues(status: string) {
  const label = registerStatusLabel(status);
  return storedStatuses.filter(value => registerStatusLabel(value) === label);
}
export const registerSources = ["WhatsApp", "Phone", "Website", "Instagram", "Referral", "Walk-in", "Other"];

export function registerDates(days: number, now = new Date()) {
  return {
    from: indiaInput(new Date(now.getTime() - (days - 1) * 86_400_000).toISOString()).slice(0, 10),
    to: indiaInput(now.toISOString()).slice(0, 10),
  };
}
