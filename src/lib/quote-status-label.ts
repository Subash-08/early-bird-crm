export function quoteStatusLabel(status: string) {
  if (status === "Superseded") return "Previous version";
  if (status === "Rejected") return "Declined";
  return status;
}
