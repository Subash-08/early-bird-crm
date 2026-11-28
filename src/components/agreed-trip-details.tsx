"use client";
import Link from "next/link";
export function AgreedTripDetails({ booking }: any) {
  const agreement = booking.agreementSnapshot || {};
  const content = agreement.content || {};
  return <section className="agreed-trip-details">
    <h3>Trip from the accepted quotation</h3>
    <p>{content.title || booking.destination} · {content.adults || 0} adults{content.childrenAges ? ` · Children: ${content.childrenAges}` : ""}</p>
    <p>{booking.serviceStart ? `${booking.serviceStart} to ${booking.serviceEnd || "To confirm"}` : content.dateLabel || "Dates to confirm"}</p>
    {booking.quoteId && <Link className="button secondary" href={`/quotations/${encodeURIComponent(booking.quoteId)}`}>Open agreed quotation</Link>}
    {!!content.stays?.length && <details><summary>Stays ({content.stays.length})</summary>{content.stays.map((stay: any, index: number) => <p key={stay.id || index}><b>{stay.property || "Hotel to confirm"}</b> · {stay.city} · {stay.rooms || "?"} room(s) · {stay.roomType} · {stay.mealPlan}</p>)}</details>}
    {!!content.transport?.length && <details><summary>Travel ({content.transport.length})</summary>{content.transport.map((leg: any,index: number) => <p key={leg.id || index}><b>{leg.mode}</b> · {leg.from} → {leg.to} · {leg.responsibility}<br/>{leg.details}</p>)}</details>}
    {!!content.itinerary?.length && <details><summary>Day-by-day plan ({content.itinerary.length} days)</summary>{content.itinerary.map((day: any,index: number) => <div key={day.id || index}><b>Day {day.day} · {day.title}</b><p>{day.city} · {day.pickupWindow}</p><p>{day.activities}</p><p>{day.stay} {day.meals}</p></div>)}</details>}
    {booking.latestChangeId && <p>The booking has an agreed change. <Link href={`/settlements/${encodeURIComponent(booking._id)}`}>View changes</Link> alongside the original quotation.</p>}
  </section>;
}
