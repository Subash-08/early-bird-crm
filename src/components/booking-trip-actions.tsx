"use client";
import { useState } from "react";
import Link from "next/link";
import { shortIndiaTime } from "@/lib/workspace-time";

export function BookingTripActions({ booking, actor, busy, run, pendingMinor = 0, openPayments }: any) {
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState(booking.serviceStart || "");
  const [end, setEnd] = useState(booking.serviceEnd || "");
  const [finishing, setFinishing] = useState(false);
  const [note, setNote] = useState("");
  const [confirmOutstanding, setConfirmOutstanding] = useState(false);
  const balance = Math.max(0,Number(booking.outstandingMinor || 0));
  const awaitingVerification = Math.max(Number(pendingMinor || 0),Number(booking.pendingPaymentMinor || 0));
  const paymentAttention = booking.paymentTracking !== false && (balance > 0 || awaitingVerification > 0);
  const money = (amount:number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:booking.currency || "INR"}).format(amount/100);
  const [error, setError] = useState("");
  const terminal = ["Cancelled", "Trip completed"].includes(booking.status) || booking.financialClosed;
  return <section className="booking-trip-actions" id="booking-dates">
    <h3>Travel dates</h3>
    <p>{booking.serviceStart ? `${booking.serviceStart} to ${booking.serviceEnd || "To confirm"}` : "Add the dates here when the customer confirms them. Quotation dates can stay undecided."}</p>
    {!terminal && <button type="button" className="button secondary" onClick={() => { setEditing(!editing); setError(""); }}>
      {editing ? "Cancel date edits" : booking.serviceStart ? "Change dates" : "Add confirmed dates"}
    </button>}
    {editing && !terminal && <div className="trip-date-fields">
      <label>Departure date<input type="date" value={start} onChange={e => setStart(e.target.value)}/></label>
      <label>Return date<input type="date" min={start || undefined} value={end} onChange={e => setEnd(e.target.value)}/></label>
      {booking.serviceStart ? <p>Existing confirmed dates are changed through <Link href={`/settlements/${encodeURIComponent(booking._id)}`}>Booking changes</Link>.</p>
        : <button type="button" className="button primary" disabled={busy || !start || !end || end < start} onClick={async () => {
          setError("");
          if (await run("booking-dates", { bookingId: booking._id, version: booking.version, startDate: start, endDate: end }, false)) setEditing(false);
        }}>Save confirmed dates</button>}
    </div>}
    {booking.status === "Trip completed" && <p role="status"><b>Trip completed</b> · {shortIndiaTime(booking.tripCompletedAt)}{booking.tripCompletionNote && <><br/>{booking.tripCompletionNote}</>}</p>}
    {actor.role === "owner" && !terminal && <div className="simple-complete-trip">
      <h3>Has the trip finished?</h3>
      <p>Confirm when the trip has finished. Any unpaid balance or refund work stays open.</p>
      <button type="button" className="button primary" disabled={busy} onClick={() => setFinishing(!finishing)}>{finishing ? "Cancel completion" : "Mark trip completed"}</button>
      {finishing && <div>
        {paymentAttention && <section className="warning-box"><b>Customer payments need attention</b>
          <p>Balance due: {money(balance)}. Awaiting verification: {money(awaitingVerification)}.</p>
          {openPayments ? <button type="button" className="button secondary" onClick={openPayments}>Open payments</button> : <Link className="button secondary" href={`/bookings/${encodeURIComponent(booking._id)}`}>Open booking payments</Link>}
          <label className="completion-payment-check"><input type="checkbox" checked={confirmOutstanding} onChange={event=>setConfirmOutstanding(event.target.checked)}/>The trip has finished. Keep the remaining payment work open.</label>
        </section>}
        <label>Completion note<textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Confirm the trip finished and mention any details handled outside the CRM."/></label>
        <button type="button" className="button primary" disabled={busy || note.trim().length < 3 || (paymentAttention && !confirmOutstanding)} onClick={async () => {
          setError("");
          if (!window.confirm("Confirm that this trip has finished?")) return;
          if (!await run("trip-complete", {bookingId:booking._id,version:booking.version,manual:true,note,confirmOutstanding},false)) setError("Could not mark the trip complete. Check the message above.");
        }}>Confirm trip completed</button>
      </div>}
    </div>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
