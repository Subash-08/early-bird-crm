"use client";
import { useState } from "react";
import Link from "next/link";
import { shortIndiaTime, travelDateRange } from "@/lib/workspace-time";

export function BookingTripActions({ booking, actor, busy, run, pendingMinor = 0, openPayments }: any) {
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState(booking.serviceStart || "");
  const [end, setEnd] = useState(booking.serviceEnd || "");
  const [dateReason, setDateReason] = useState("");
  const [dateReference, setDateReference] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [note, setNote] = useState("");
  const [confirmOutstanding, setConfirmOutstanding] = useState(false);
  const balance = Math.max(0,Number(booking.outstandingMinor || 0));
  const awaitingVerification = Math.max(Number(pendingMinor || 0),Number(booking.pendingPaymentMinor || 0));
  const paymentAttention = booking.paymentTracking !== false && (balance > 0 || awaitingVerification > 0);
  const money = (amount:number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:booking.currency || "INR"}).format(amount/100);
  const [error, setError] = useState("");
  const terminal = ["Cancelled", "Cancellation pending refund", "Trip completed"].includes(booking.status) || booking.financialClosed;
  const hasDates = Boolean(booking.serviceStart || booking.serviceEnd);
  const directUpdate = hasDates && actor.role === "owner";
  const unchanged = start === booking.serviceStart && end === booking.serviceEnd;
  const dateChangeUrl = "/settlements/" + encodeURIComponent(booking._id) + "?change=dates";
  const packageContent = booking.agreementSnapshot?.content || booking.tripPlan;
  const packageDays = packageContent?.tripDays || packageContent?.itinerary?.length;
  const travelDays = start && end && end >= start ? (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1 : 0;
  return <section className="booking-trip-actions" id="booking-dates">
    <h3>Travel dates</h3>
    <p>{hasDates ? travelDateRange(booking.serviceStart, booking.serviceEnd) : "Add the dates here when the customer confirms them. Quotation dates can stay undecided."}</p>
    {Boolean(packageDays && travelDays > packageDays) && <p className="form-help">These travel dates span {travelDays} days. The agreed itinerary covers {packageDays}. If the agency will arrange additional days, revise the quotation.</p>}
    {!terminal && (hasDates && !directUpdate
      ? <Link className="button secondary" href={dateChangeUrl}>Request a date change</Link>
      : <button type="button" className="button secondary" disabled={busy} aria-expanded={editing} onClick={() => {
        setEditing(!editing);
        setStart(booking.serviceStart || "");
        setEnd(booking.serviceEnd || "");
        setDateReason("");
        setDateReference("");
      }}>{editing ? "Cancel date edits" : directUpdate ? "Update confirmed dates" : "Add confirmed dates"}</button>)}
    {editing && !terminal && (!hasDates || directUpdate) && <form className="trip-date-fields" onSubmit={async event => {
      event.preventDefault();
      setError("");
      const saved = await run("booking-dates", {
        bookingId: booking._id, version: booking.version, startDate: start, endDate: end,
        ...(directUpdate ? { reason: dateReason, customerReference: dateReference } : {}),
      }, false);
      if (saved) setEditing(false);
    }}>
      <label>Departure date<input type="date" required value={start} onChange={e => setStart(e.target.value)}/></label>
      <label>Return date<input type="date" required min={start || undefined} value={end} onChange={e => setEnd(e.target.value)}/></label>
      {directUpdate && <>
        <label>Reason for date change<input required minLength={3} maxLength={1000} value={dateReason} onChange={e => setDateReason(e.target.value)}/></label>
        <label>Customer confirmation reference<input required minLength={3} maxLength={500} value={dateReference} onChange={e => setDateReference(e.target.value)} placeholder="e.g. Customer confirmed by phone"/></label>
      </>}
      <button type="submit" className="button primary" disabled={busy || !start || !end || end < start ||
        (directUpdate && (unchanged || dateReason.trim().length < 3 || dateReference.trim().length < 3))}>
        {busy ? "Saving dates…" : directUpdate ? "Save new dates" : "Save confirmed dates"}
      </button>
    </form>}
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
