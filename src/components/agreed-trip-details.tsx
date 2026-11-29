"use client";
import Link from "next/link";
import { travelDateRange } from "@/lib/workspace-time";
export function AgreedTripDetails({ booking }: any) {
  const agreement = booking.agreementSnapshot || {};
  const content = agreement.content || booking.tripPlan || {};
  return <section className="agreed-trip-details">
    <h3>Trip from the accepted quotation</h3>
    <p>{content.title || booking.destination} · {content.adults || 0} adults{content.childrenAges ? ` · Children: ${content.childrenAges}` : ""}</p>
    {content.summary&&<p>{content.summary}</p>}
    <p><b>Booking travel dates</b> · {booking.serviceStart || booking.serviceEnd
      ? travelDateRange(booking.serviceStart, booking.serviceEnd) : content.dateLabel || "Dates to confirm"}</p>
    {booking.quoteId && <Link className="button secondary" href={`/quotations/${encodeURIComponent(booking.quoteId)}`}>Open agreed quotation</Link>}
    {!!content.stays?.length && <details><summary>Stays ({content.stays.length})</summary>{content.stays.map((stay: any, index: number) => <p key={stay.id || index}><b>{stay.property || "Hotel to confirm"}</b> · {stay.city} · {stay.rooms || "?"} room(s) · {stay.roomType} · {stay.mealPlan}{stay.checkIn&&<> · {stay.checkIn} to {stay.checkOut||"To confirm"}</>}</p>)}</details>}
    {!!content.transport?.length && <details><summary>Travel ({content.transport.length})</summary>{content.transport.map((leg: any,index: number) => <p key={leg.id || index}><b>{leg.mode}</b> · {leg.from} → {leg.to} · {leg.responsibility}<br/>{leg.details}{leg.vehicle&&<> · {leg.vehicle}</>}{leg.date&&<> · {leg.date} {leg.time}</>}</p>)}</details>}
    {!!content.itinerary?.length && <details><summary>Day-by-day plan ({content.itinerary.length} days)</summary>{content.itinerary.map((day: any,index: number) => <div key={day.id || index}><b>Day {day.day} · {day.title}</b><p>{day.city} · {day.pickupWindow}</p><p>{day.activities}</p>{day.duration&&<p>Duration: {day.duration}</p>}<p>{day.stay} {day.meals}</p>{day.transfers&&<p>{day.transfers}</p>}{day.notes&&<p>{day.notes}</p>}</div>)}</details>}
    {booking.latestChangeId && <p>The booking has an agreed change. <Link href={`/settlements/${encodeURIComponent(booking._id)}`}>View changes</Link> alongside the original quotation.</p>}
  </section>;
}
