export const bookingStatusLabel = (status: string) => ["Pending confirmation", "Operations released"].includes(status) ? "Coordination started" : status;
