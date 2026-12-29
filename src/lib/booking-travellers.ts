type Counts = { adults?: number | null; childrenAges?: string; infants?: number | null };

/** Older bookings may not have the dedicated expectedTravellers field. */
export function expectedBookingTravellers(booking: {
  expectedTravellers?: Counts;
  agreementSnapshot?: { content?: Counts };
  travellers?: { type: string; cancelled?: boolean }[];
}) {
  const source = booking.expectedTravellers || {};
  const agreed = booking.agreementSnapshot?.content || {};
  const active = (booking.travellers || []).filter(person => !person.cancelled);
  const children = active.filter(person => person.type === "Child").length;
  return {
    adults: source.adults ?? agreed.adults ?? active.filter(person => person.type === "Adult").length,
    childrenAges: source.childrenAges ?? agreed.childrenAges ?? (children ? `${children} child(ren)` : ""),
    infants: source.infants ?? agreed.infants ?? active.filter(person => person.type === "Infant").length,
  };
}
