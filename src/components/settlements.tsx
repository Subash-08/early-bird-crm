"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RecordTitle } from "./record-title";
import { shortIndiaTime, travelDateRange } from "@/lib/workspace-time";
import { bookingStatusLabel } from "@/lib/booking-status-label";
import { ArrowLeft, CheckCircle2, CircleDollarSign, Download, RefreshCw, ShieldCheck, Wallet, X } from "lucide-react";
import { amountSchema, balanceOf, cents, currencySchema, effectiveEntries, entryKinds } from "@/lib/settlement-domain";

type Row = Record<string, any>;
const money = (n = 0, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(n / 100);
const iso = (v: string) => v ? new Date(v).toISOString() : "";
const localNow = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const parents: Record<string, string> = { "Supplier payment": "Supplier bill", "Supplier credit": "Supplier bill", "Recovery received": "Recovery expected", "Recovery credit": "Recovery expected", "Refund paid": "Refund approved", "Expense paid": "Expense" };
const help: Record<string, string> = {
  "Supplier bill": "Record the supplier's final invoice, including any cancellation penalty. Add separate invoices only for separate charges.",
  "Supplier payment": "Record money actually paid against an approved supplier bill. Partial payments are welcome.",
  "Supplier credit": "Reduce an unpaid supplier bill using an agreed supplier credit note. This does not record incoming cash.",
  "Recovery expected": "Record money a supplier has agreed to return after being paid. Customer refunds are handled separately.",
  "Recovery received": "Record actual money received against an expected supplier recovery.",
  "Recovery credit": "Record recovery accepted as supplier credit. The credit reference stays in the history; it is not cash received.",
  "Refund approved": "Reserve customer credit for a refund. First apply the agreed cancellation or price adjustment.",
  "Refund paid": "Record an actual refund payment against an approved refund. You can record several instalments.",
  Expense: "Bring an approved driver expense into the financial settlement once.",
  "Expense paid": "Record reimbursement of an approved expense.",
  Reversal: "Correct a posted mistake without deleting history. Linked payments must be reversed before their original balance.",
};
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="settlement-field"><span>{label}</span>{children}</label>; }
async function fileData(file: File | undefined) {
  if (!file) return {};
  if (file.size > 1500000) throw new Error("Choose a file of 1.5 MB or less.");
  const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1]); reader.onerror = () => reject(new Error("Could not read attachment.")); reader.readAsDataURL(file); });
  return { evidenceBase64: base64, evidenceName: file.name, evidenceType: file.type };
}

export function Settlements({ s, q, reload, fail, bookingId = "" }: { s: Row; bookingId?: string; q: string; reload: () => Promise<void>; fail: (message: string) => void }) {
  const [selectedId, setSelectedId] = useState(bookingId), [data, setData] = useState<Row | null>(null), [busy, setBusy] = useState(false), [loading, setLoading] = useState(false), [notice, setNotice] = useState("");
  const requestedTab = useSearchParams().get("tab");
  const deepLinkTab = requestedTab === "refunds" ? "Refunds" : requestedTab === "transactions" ? "Transactions" : requestedTab === "balances" ? "Overview" : "Booking changes";
  const [tab, setPanelTab] = useState(deepLinkTab);
  useEffect(() => setPanelTab(deepLinkTab), [deepLinkTab]);
  const setTab = (next: string) => {
    setPanelTab(next);
    if (!bookingId) return;
    const url = new URL(window.location.href);
    const key = next === "Refunds" ? "refunds" : next === "Transactions" ? "transactions" : next === "Overview" ? "balances" : "";
    if (key) url.searchParams.set("tab", key);
    else url.searchParams.delete("tab");
    url.searchParams.delete("change");
    window.history.replaceState(null, "", url);
  };
  const [form, setForm] = useState<"money" | "change" | "dates" | "cancel" | "restore" | "">(() => {
    const change = bookingId && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("change") : null;
    return change === "dates" || change === "cancel" ? change : "";
  });
  const [reason, setReason] = useState("");
  const [refundKind, setRefundKind] = useState<"Refund approved" | "Refund paid">("Refund approved");
  const [loadError, setLoadError] = useState("");
  const load = useCallback(async () => {
    if (!selectedId) return;
    setLoading(true); setLoadError("");
    try { const r = await fetch(`/api/settlements/${encodeURIComponent(selectedId)}`, { cache: "no-store" }); const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j); return j; }
    catch (e) { setData(null); setLoadError((e as Error).message.replace(/^\d{3}:\s*/, "")); } finally { setLoading(false); }
  }, [selectedId]);
  useEffect(() => { void load(); }, [load]);
  const run = async (action: string, payload: Row) => {
    setBusy(true); setNotice("");
    try { const r = await fetch("/api/crm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, data: payload }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); const [, updated] = await Promise.all([reload(), load()]);
      const refundNext = action === "owner-cancel-trip" && updated?.booking?.status === "Cancellation pending refund";
      if (refundNext) setTab("Refunds");
      setNotice(refundNext ? "Cancellation recorded. The refund is ready to pay." : "Saved successfully.");
      setForm(""); return true; }
    catch (e) { fail((e as Error).message); return false; } finally { setBusy(false); }
  };
  const owner = s.actor.role === "owner";
  const canSubmit = !owner || s.staff.some((p: Row) => p.role === "owner" && p.status === "active" && p._id !== s.actor.id);
  if (!selectedId) return <section>
    <div className="operations-hero settlement-hero"><div><h2>Trip changes and cancellations</h2><p>This list uses the same bookings and access as Bookings. Open a booking to request, review or track its changes.</p></div><Wallet size={38}/></div>
    <div className="settlement-bookings">{s.bookings.filter((b: Row) => s.scope === "settlements" || [b.bookingNumber, b.customerName, b.destination].join(" ").toLowerCase().includes(q.toLowerCase())).map((b: Row) => <button className="panel settlement-booking" key={b._id} onClick={() => { setData(null); setTab("Booking changes"); setSelectedId(b._id); }}><div><strong><RecordTitle reference={b.bookingNumber} name={b.customerName} /></strong><p>{b.destination}</p><small>{b.changeSummary?.total ? b.changeSummary.total + " change request(s) · " + b.changeSummary.pending + " awaiting action" : "No change requests · Open to request a change"}</small></div><span className="badge">{b.financialClosed ? "Financially closed" : bookingStatusLabel(b.status)}</span></button>)}</div>
    {!s.bookings.length && <div className="empty-state"><Wallet/><h3>No bookings yet</h3><p>Accept a quotation and create its booking first.</p></div>}
  </section>;
  const b = data?.booking, t = data?.totals;
  const customerName = b?.customerName || s.bookings.find((booking: Row) => booking._id === b?._id)?.customerName || b?.payer?.name;
  const voucher = data?.voucher;
  const cancellationPending = b?.status === "Cancellation pending refund";
  const refundStillToPay = cancellationPending ? t?.customerCreditMinor : t?.refundPendingMinor;
  const voucherUrl = b ? "/bookings/" + encodeURIComponent(b._id) + "?tab=trip#service-voucher" : "";
  const pendingChange = data?.changes?.find((change: Row) => ["Pending review", "Awaiting customer"].includes(change.status));
  const lead = s.staff.find((person: Row) => person._id === b?.salesAssigneeId);
  const canRequestChange = Boolean(b && !b.financialClosed && !["Cancelled", "Cancellation pending refund"].includes(b.status) && canSubmit && !pendingChange);
  const isStopped = Boolean(b && ["Cancelled", "Cancellation pending refund"].includes(b.status));
  const canCancel = Boolean(owner && b && !b.financialClosed && !isStopped && b.status !== "Trip completed" && !pendingChange);
  const restorableCancellation = data?.changes?.find((change: Row) => change._id === b?.latestChangeId && change.kind === "Full cancellation" && change.restoreState);
  const canRestore = Boolean(owner && isStopped && restorableCancellation && !b.financialClosed);
  const changeFormOpen = canRequestChange && (form === "change" || form === "dates" || (form === "cancel" && !owner && b?.status !== "Trip completed"));
  return <section>
    {!bookingId && <button className="button secondary" onClick={() => { setSelectedId(""); setForm(""); }}><ArrowLeft size={16}/> All bookings</button>}
    {!data || !b ? <div className="panel changes-loading">
      {loadError ? <><p role="alert">{loadError}</p><button type="button" className="button secondary" onClick={load} disabled={loading}>Try again</button></>
        : <p role="status"><RefreshCw className="spin" size={18}/> Loading booking changes…</p>}
    </div> : <>
      <div className="section-title changes-page-head"><div><p className="eyebrow"><RecordTitle reference={b.bookingNumber} name={customerName} /></p><h2>{b.destination || "Booking changes"}</h2><p>{bookingStatusLabel(b.status)}</p></div><button className="button secondary" onClick={load} disabled={busy || loading}><RefreshCw size={16}/> Refresh</button></div>
      <p>Request a trip change or cancellation, track the customer’s decision, and review refunds for this booking.</p>
      <p><b>Current travel dates</b> · {travelDateRange(b.serviceStart, b.serviceEnd)}</p>
      {loading && <p role="status">Updating booking changes…</p>}
      <div className="booking-record-links"><Link className="button secondary" href={`/bookings/${encodeURIComponent(b._id)}`}>Open booking</Link>
        {b.quoteId && <Link className="button secondary" href={`/quotations/${encodeURIComponent(b.quoteId)}`}>View agreed quotation</Link>}</div>
      {notice && <p className="settlement-notice" role="status"><CheckCircle2 size={18}/>{notice}</p>}
      <>
        <nav className="settlement-tabs changes-main-tabs" aria-label="Booking changes sections">{["Booking changes", "Refunds"].map(name => <button type="button" key={name} aria-pressed={tab === name} className="changes-tab" onClick={() => { setTab(name); setForm(""); }}>{name === "Booking changes" ? "Trip changes & cancellation" : name}</button>)}
          {b.paymentTracking !== false && <details><summary>More options</summary><div className="booking-record-links">
            <button type="button" className="button secondary" onClick={() => { setTab("Overview"); setForm(""); }}>Balance review</button>
            <button type="button" className="button secondary" onClick={() => { setTab("Transactions"); setForm(""); }}>Financial history</button>
          </div></details>}
        </nav>
        {b.paymentTracking !== false && tab !== "Booking changes" && <div className="settlement-metrics">{[["Customer paid", t.receivedMinor], ["Still to collect", t.outstandingMinor], ["Refund still to pay", refundStillToPay], [cancellationPending ? "Refund awaiting approval" : "Available customer credit", t.refundableMinor]].map(([label, value]) => <article className="panel" key={String(label)}><small>{label}</small><strong>{money(Number(value), b.currency)}</strong></article>)}</div>}
      </>
      {tab === "Booking changes" && <section className="quote-next-step">
        <div><b>{b.status === "Cancellation pending refund" ? "Cancellation pending refund" : b.status === "Cancelled" ? "Trip cancelled" : b.financialClosed ? "Booking closed" : pendingChange?.status === "Pending review" ? "Waiting for Owner review" : pendingChange ? "Waiting for the customer" : canSubmit ? "Need to change this trip?" : canCancel ? "Manage this trip" : "Review requests from Sales"}</b>
          <p>{b.status === "Cancellation pending refund" ? "Trip work has stopped. Record the remaining refund to complete cancellation." : b.status === "Cancelled" ? "Open Refunds to review customer credit and any approved refund." :
            b.financialClosed ? "Open Balance review under More options if an authorised Owner needs to reopen the booking." :
            pendingChange?.status === "Pending review" ? "The Owner reviews this request before the customer confirms." :
            pendingChange ? "Record whether the customer accepts the proposed change." :
            canCancel ? "You can cancel this trip directly after the customer confirms." :
            canSubmit ? "Request a price or date change, partial cancellation or full cancellation below." :
            `Ask ${lead?.name || "the assigned Sales person"} to submit the request. You can then approve or decline it here.`}</p>
        </div>
      </section>}
      {tab === "Overview" && <>
        <div className="panel settlement-section"><h3>What needs attention</h3>{data.blockers.length ? <ul>{data.blockers.map((item: string) => <li key={item}>{item}</li>)}</ul> : <p>All balances and required checks are resolved.</p>}
          {owner && <div className="settlement-actions"><Field label={b.financialClosed ? "Reason to reopen" : "Closing note"}><input value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain the final review"/></Field><button className="button primary" disabled={busy || reason.trim().length < 3 || (!b.financialClosed && !!data.blockers.length)} onClick={() => run("settlement-close", { bookingId: b._id, version: b.version, reopen: !!b.financialClosed, reason })}>{b.financialClosed ? "Reopen settlement" : "Close financial settlement"}</button></div>}
        </div>
        <div className="panel settlement-section"><h3>Supplier, refund and expense balances</h3><p>Amounts below keep their original currency. Different currencies are never added together.</p>{t.obligations.length ? t.obligations.map((r: Row) => <div className="settlement-row" key={r._id}><div><strong>{r.kind}</strong><p>{r.reference}</p><small>{r.dueAt ? `Due ${new Date(r.dueAt).toLocaleDateString()}` : "No due date"}{r.dueAt && r.dueAt < new Date().toISOString() && r.remainingMinor > 0 ? " · Overdue" : ""}</small></div><span>{money(r.remainingMinor, r.currency)} remaining</span></div>) : <p>No approved balances yet.</p>}</div>
        {owner && <div className="panel settlement-section"><h3>{b.financialClosed ? "Final result" : "Estimated result — settlement still open"}</h3><p>Estimated margin: {money(t.estimatedMarginMinor, b.currency)}</p><p>Recorded net cost: {money(t.actualCostMinor, b.currency)}</p><p>Rate / settlement difference: {money(t.exchangeDifferenceMinor, b.currency)}</p>{b.financialClosed && <strong>Final profit: {money(t.finalProfitMinor, b.currency)}</strong>}<p className="muted">Accepted supplier recovery credits reduce cost but are not cash receipts. Credits remain traceable in Transactions.</p></div>}
      </>}
      {tab === "Refunds" && b.paymentTracking === false && <div className="panel settlement-section">
        <h3>Customer refunds</h3><p>Payment tracking is off for this booking. The Owner can start tracking payments from the booking overview if you need to record a refund.</p>
        <Link className="button secondary" href={"/bookings/" + encodeURIComponent(b._id)}>Open booking</Link>
      </div>}
      {tab === "Refunds" && b.paymentTracking !== false && <>
        <div className="panel settlement-section">
          <h3>Customer refunds</h3>
          <p>{cancellationPending
            ? "Record each payout after sending it to the customer. You can pay the refund in instalments."
            : "Request approval against available customer credit, then record each payout after sending it to the customer."}</p>
          {b.status === "Cancellation pending refund" && <p><strong>Cancellation pending refund.</strong> The booking will show Cancelled after the remaining payout is posted.</p>}
          <p>{cancellationPending ? "Refund awaiting approval: " : "Credit available to approve: "}<strong>{money(t.refundableMinor, b.currency)}</strong> · Approved and unpaid: <strong>{money(t.refundPendingMinor, b.currency)}</strong> · Refunded: <strong>{money(t.refundPaidMinor, b.currency)}</strong></p>
          {b.financialClosed && <p>This settlement is closed. The Owner can reopen it from Balance review if a correction is needed.</p>}
          {t.refundableMinor <= 0 && t.refundPendingMinor <= 0 && <p>
            {t.outstandingMinor > 0
              ? "The customer still owes a balance and has no credit to refund. If the customer agrees to a lower amount or cancels, apply the change first."
              : "There is no available credit or approved refund to pay."}
          </p>}
          {!b.financialClosed && (owner || canSubmit) && <div className="booking-record-links">
            {t.refundableMinor > 0 && <button type="button" className="button primary" onClick={() => { setRefundKind("Refund approved"); setForm("money"); }}>{owner ? cancellationPending ? "Set up cancellation refund" : "Approve refund" : "Request refund approval"}</button>}
            {(t.refundPendingMinor > 0 || (owner && t.refundableMinor > 0)) && <button type="button" className="button secondary" onClick={() => { setRefundKind("Refund paid"); setForm("money"); }}>Record refund payment</button>}
          </div>}
          {form === "money" && <MoneyForm key={refundKind} b={b} s={s} entries={data.entries} busy={busy} run={run} fail={fail} close={() => setForm("")} refundOnly directRefund={owner} availableCredit={t.refundableMinor} cancellationPending={cancellationPending} defaultRefund={refundKind} />}
        </div>
        {data.entries.filter((entry: Row) => ["Refund approved", "Refund paid", "Refund released"].includes(entry.kind)).map((entry: Row) => (
          <article className="panel settlement-section" key={entry._id}>
            <h3>{entry.kind === "Refund released" ? "Unpaid refund withdrawn" : entry.kind} · {money(entry.amountMinor, entry.currency)}</h3>
            <p>{entry.reference} · {entry.status}</p>
            <p>{entry.reason}</p>
            {entry.kind === "Refund approved" && entry.dueAt && <p>Refund due · {shortIndiaTime(entry.dueAt)}</p>}
            {entry.kind === "Refund approved" && entry.status === "Posted" && (() => {
              const open = t.obligations.find((row: Row) => row._id === entry._id);
              return open && <p><strong>{money(open.remainingMinor, entry.currency)}</strong> remaining
                {open.remainingMinor > 0 && entry.dueAt && entry.dueAt < new Date().toISOString() && " · Overdue"}</p>;
            })()}
            {owner && entry.status === "Pending review" && entry.submittedById !== s.actor.id &&
              <Review busy={busy} approve="Approve & record" submit={(yes, reason) => run("settlement-decide", { id: entry._id, version: entry.version, decision: yes ? "Posted" : "Rejected", reason })}/>}
          </article>
        ))}
      </>}
      {tab === "Transactions" && <>
        {!b.financialClosed && canSubmit && <button className="button primary" onClick={() => setForm("money")}><CircleDollarSign size={16}/> Record a financial entry</button>}
        {form === "money" && <MoneyForm key={b._id} b={b} s={s} entries={data.entries} busy={busy} run={run} fail={fail} close={() => setForm("")}/>}
        {!data.entries.length && <div className="empty-state"><Wallet/><h3>No financial entries yet</h3><p>Start with a supplier bill or an approved driver expense.</p></div>}
        {data.entries.map((e: Row) => <article className="panel settlement-section" key={e._id}><div className="section-title"><div><h3>{e.kind} · {money(e.amountMinor, e.currency)}</h3><p>{e.reference} · {new Date(e.occurredAt).toLocaleDateString()} · {e.status}</p></div>{e.evidenceName && <a className="button secondary" href={`/api/documents/settlement/${encodeURIComponent(e._id)}`} target="_blank" rel="noreferrer"><Download size={16}/> Evidence</a>}</div><p>{e.reason}</p><small>Submitted by {e.submittedByName}{e.reviewedByName ? ` · Reviewed by ${e.reviewedByName}` : ""}</small>{e.decisionReason && <p>{e.decisionReason}</p>}{owner && e.status === "Pending review" && e.submittedById !== s.actor.id && <Review busy={busy} approve="Approve & record" submit={(decision, reason) => run("settlement-decide", { id: e._id, version: e.version, decision: decision ? "Posted" : "Rejected", reason })}/>}</article>)}
      </>}
      {tab === "Booking changes" && <>
        {owner && !pendingChange && !b.financialClosed && !["Cancelled", "Cancellation pending refund", "Trip completed"].includes(b.status) && (b.serviceStart || b.serviceEnd) &&
          <Link className="button secondary" href={"/bookings/" + encodeURIComponent(b._id) + "#booking-dates"}>Update confirmed dates in booking</Link>}
        {canCancel && form !== "cancel" && <button className="button secondary" onClick={() => setForm("cancel")}>Cancel trip</button>}
        {canCancel && form === "cancel" && <OwnerTripForm booking={b} totals={t} busy={busy} run={run} close={() => setForm("")}/>}
        {canRestore && form !== "restore" && <button className="button secondary" onClick={() => setForm("restore")}>Undo cancellation</button>}
        {canRestore && form === "restore" && <OwnerTripForm booking={b} busy={busy} run={run} close={() => setForm("")} restore/>}
        {owner && isStopped && b.financialClosed && <p>Reopen the financial settlement in Balance review before restoring this booking.</p>}
        {owner && isStopped && !restorableCancellation && <p>Undo is available for cancellations that recorded the original booking details.</p>}
        {canRequestChange && !changeFormOpen && form !== "cancel" && <button className="button primary" onClick={() => setForm("change")}>Request a change or cancellation</button>}
        {changeFormOpen && <ChangeForm b={b} s={s} busy={busy} run={run} datesFirst={form === "dates"} cancelFirst={form === "cancel"} close={() => setForm("")}/>}
        {!data.changes.length && !(canCancel && form === "cancel") && !changeFormOpen && <div className="empty-state"><ShieldCheck/><h3>No changes yet</h3><p>{canSubmit ? "Choose Request a change or cancellation when the customer wants to update this trip." : "Requests from the assigned Sales staff will appear here for your review."}</p></div>}
        {data.changes.map((c: Row) => <article className="panel settlement-section" key={c._id}><h3>{c.directDateUpdate ? "Dates updated by Owner" : c.directOwnerCancellation ? "Trip cancelled by Owner" : c.kind} · {c.status}</h3><p>{c.description}</p>
          {c.newStart && <dl className="detail-trip-fields">
            <div><dt>Previous travel dates</dt><dd>{travelDateRange(c.previousStart, c.previousEnd)}</dd></div>
            <div><dt>{c.status === "Applied" ? "Confirmed travel dates" : "Proposed travel dates"}</dt><dd>{travelDateRange(c.newStart, c.newEnd)}</dd></div>
          </dl>}
          {c.directDateUpdate ? <p>Recorded by {c.submittedByName} · Customer confirmation: {c.customerReference}</p> : <>
            <p>{money(c.previousTotalMinor, b.currency)} → {money(c.newTotalMinor, b.currency)}</p>
            <p>Used services / deductions: {c.serviceUsage}</p><p>Supplier impact: {c.supplierImpact}</p>
          </>}
          <p>Reason: {c.reason}</p>{c.decisionReason && <p>Owner review: {c.decisionReason}</p>}
          {owner && c.status === "Pending review" && c.submittedById !== s.actor.id && <Review busy={busy} approve="Approve change" submit={(yes, reason) => run("change-decide", { id: c._id, version: c.version, decision: yes ? "Approved" : "Rejected", reason })}/>}
          {c.status === "Awaiting customer" && <Review busy={busy} approve="Customer accepted" reject="Customer declined" placeholder="Customer message or call reference" submit={(yes, reference) => run("change-confirm", { id: c._id, version: c.version, accepted: yes, reference, confirmedAt: new Date().toISOString() })}/>}
          {c.status === "Applied" && <a className="button secondary" href={`/api/documents/adjustment/${encodeURIComponent(c._id)}`} target="_blank" rel="noreferrer"><Download size={16}/> Open printable adjustment</a>}
        </article>)}
        {voucher && <section className="panel settlement-section" aria-label="Service voucher history">
          <div className="section-title"><div><h3>Service voucher</h3>
            <p>{voucher.readOnly ? "Issued versions are kept in booking history."
              : voucher.needsRevision ? "The trip changed after the latest voucher was issued. Review it and issue a revision before sharing."
              : voucher.hasDraft ? "A voucher draft is ready to continue."
              : voucher.versions.length ? "Issued vouchers and their revisions appear here."
              : "Create a voucher once the services are confirmed."}</p>
          </div><Link className="button secondary" href={voucherUrl}>{voucher.needsRevision ? "Review voucher in Trip" : "Open voucher in Trip"}</Link></div>
          {voucher.versions.map((version: Row, index: number) => <div className="settlement-row" key={version.id}>
            <div><b>{version.number} · Version {version.revision}</b><p>{shortIndiaTime(version.issuedAt)} · {index ? "Previous version" : "Latest issued"}</p></div>
            <a className="button secondary" href={"/api/service-vouchers/" + encodeURIComponent(b._id) + "?download=1&pdf=" + encodeURIComponent(version.id)}><Download size={16}/> Download PDF</a>
          </div>)}
        </section>}
      </>}
    </>}
  </section>;
}

function Review({ busy, approve, reject = "Reject", placeholder = "Reason for this decision", submit }: { busy: boolean; approve: string; reject?: string; placeholder?: string; submit: (yes: boolean, reason: string) => Promise<boolean> }) {
  const [reason, setReason] = useState("");
  return <div className="settlement-actions"><Field label={placeholder}><input value={reason} onChange={e => setReason(e.target.value)}/></Field><button className="button secondary" disabled={busy || reason.trim().length < 3} onClick={() => submit(false, reason)}>{reject}</button><button className="button primary" disabled={busy || reason.trim().length < 3} onClick={() => submit(true, reason)}>{approve}</button></div>;
}
function MoneyForm({ b, s, entries, busy, run, close, fail, refundOnly = false, directRefund = false, availableCredit = 0, cancellationPending = false, defaultRefund = "Refund approved" }: { b: Row; s: Row; entries: Row[]; busy: boolean; run: (action: string, data: Row) => Promise<boolean>; close: () => void; fail: (message: string) => void; refundOnly?: boolean; directRefund?: boolean; availableCredit?: number; cancellationPending?: boolean; defaultRefund?: "Refund approved" | "Refund paid" }) {
  const [p, setP] = useState<Row>({ bookingId: b._id, commandId: crypto.randomUUID(), kind: refundOnly ? defaultRefund : "Supplier bill", amount: directRefund && cancellationPending && defaultRefund === "Refund approved" ? String(availableCredit / 100) : "", currency: b.currency, targetId: "", arrangementId: "", expenseRequestId: "", reference: "", reason: "", occurredAt: localNow(), dueAt: "", method: "Bank transfer", rate: "1", rateSource: "", rateDate: "" });
  const [file, setFile] = useState<File>();
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const allowUnallocated = directRefund && p.kind === "Refund paid" && availableCredit > 0;
  const change = (key: string, value: any) => setP(v => ({ ...v, [key]: value }));
  const live = effectiveEntries(entries);
  const targets = live.filter(e => (p.kind === "Reversal" ? e.kind !== "Refund released" : e.kind === parents[p.kind]) &&
    (p.kind !== "Refund paid" || balanceOf(e, live) > 0));
  const expenses = s.operationsRequests.filter((e: Row) => e.bookingId === b._id && e.type === "Expense" && e.status === "Approved");
  return <form className="panel settlement-section" onSubmit={async event => { event.preventDefault(); try { await run(directRefund ? "owner-refund" : "settlement-submit", { ...p, ...(directRefund ? { confirmed: refundConfirmed } : {}), occurredAt: iso(p.occurredAt), dueAt: iso(p.dueAt), ...await fileData(file) }); } catch (e) { fail((e as Error).message); } }}>
    <div className="section-title"><h3>{refundOnly ? (defaultRefund === "Refund paid" ? "Record refund payment" : directRefund ? "Approve refund" : "Request refund approval") : "Record a financial entry"}</h3><button type="button" className="icon-button" aria-label="Close form" onClick={close}><X/></button></div>
    {!refundOnly && <Field label="What would you like to record?"><select value={p.kind} onChange={e => setP(v => ({ ...v, kind: e.target.value, targetId: "", arrangementId: "", expenseRequestId: "", amount: "" }))}>{entryKinds.filter(k => !refundOnly || k === "Refund approved" || k === "Refund paid").map(k => <option key={k}>{k}</option>)}</select></Field>}<p className="settlement-help">{help[p.kind]}</p>
    <div className="settlement-form-grid">
      {(parents[p.kind] || p.kind === "Reversal") && <Field label="Original approved entry"><select required={!allowUnallocated} value={p.targetId} onChange={event => { const target = targets.find(e => e._id === event.target.value); setP(v => ({ ...v, targetId: event.target.value, currency: target?.currency || b.currency, rate: target?.rate || "1", rateDate: target?.rateDate || "", rateSource: target?.rateSource || "", ...(p.kind === "Reversal" ? { amount: String((target?.amountMinor || 0) / 100) } : {}) })); }}><option value="">{allowUnallocated ? "Use available customer credit" : "Choose an entry"}</option>{targets.map(e => <option value={e._id} key={e._id}>{e.kind}: {e.reference} · {p.kind === "Refund paid" ? money(balanceOf(e, live), e.currency) + " remaining" : money(e.amountMinor, e.currency)}</option>)}</select></Field>}
      {["Supplier bill", "Recovery expected"].includes(p.kind) && <Field label="Supplier service"><select required value={p.arrangementId} onChange={e => change("arrangementId", e.target.value)}><option value="">Choose a service</option>{s.arrangements.filter((a: Row) => a.bookingId === b._id && a.responsibility === "Agency arranged" && a.supplierId).map((a: Row) => <option key={a._id} value={a._id}>{a.title || a.type || a.serviceType} · {a.currency}</option>)}</select></Field>}
      {p.kind === "Expense" && <Field label="Approved driver expense"><select required value={p.expenseRequestId} onChange={event => { const e = expenses.find((x: Row) => x._id === event.target.value); setP(v => ({ ...v, expenseRequestId: event.target.value, amount: String((e?.amountMinor || 0) / 100), currency: e?.currency || b.currency })); }}><option value="">Choose an expense</option>{expenses.map((e: Row) => <option key={e._id} value={e._id}>{e.description} · {money(e.amountMinor, e.currency)}</option>)}</select></Field>}
      <Field label="Amount"><input required inputMode="decimal" value={p.amount} onChange={e => change("amount", e.target.value)} placeholder="0.00"/></Field>
      <Field label="Currency"><select disabled={refundOnly} value={p.currency} onChange={e => change("currency", e.target.value)}>{currencySchema.options.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Invoice / transaction / credit reference"><input required value={p.reference} onChange={e => change("reference", e.target.value)}/></Field>
      <Field label="Recorded transaction date"><input required type="datetime-local" value={p.occurredAt} onChange={e => change("occurredAt", e.target.value)}/></Field>
      <Field label={refundOnly && defaultRefund === "Refund approved" ? "Refund due date (optional)" : "Follow-up due date (optional)"}><input type="datetime-local" value={p.dueAt} onChange={e => change("dueAt", e.target.value)}/></Field>
      <Field label="Payment method"><select value={p.method} onChange={e => change("method", e.target.value)}>{["Bank transfer", "UPI", "Cash", "Card", "Cheque", "Supplier credit", "Other"].map(m => <option key={m}>{m}</option>)}</select></Field>
      {p.currency !== b.currency && <><Field label={`1 ${p.currency} equals how many ${b.currency}?`}><input required inputMode="decimal" value={p.rate} onChange={e => change("rate", e.target.value)}/></Field><Field label="Rate source"><input required value={p.rateSource} onChange={e => change("rateSource", e.target.value)} placeholder="Bank statement / agreed rate"/></Field><Field label="Rate date"><input required type="date" value={p.rateDate} onChange={e => change("rateDate", e.target.value)}/></Field></>}
      <Field label="Private evidence (optional, JPG / PNG / PDF, max 1.5 MB)"><input type="file" accept="image/jpeg,image/png,application/pdf" onChange={e => setFile(e.target.files?.[0])}/></Field>
    </div>
    <Field label="Reason or notes"><textarea required minLength={3} value={p.reason} onChange={e => change("reason", e.target.value)}/></Field>{directRefund && <label className="settlement-checks"><input type="checkbox" required checked={refundConfirmed} onChange={e => setRefundConfirmed(e.target.checked)}/> <span>{p.kind === "Refund paid" ? "I’ve already sent this amount to the customer." : "I approve this amount for a customer refund."}</span></label>}<button className="button primary" disabled={busy || (directRefund && !refundConfirmed)}>{busy ? "Saving…" : directRefund ? p.kind === "Refund paid" ? "Record refund payment" : "Approve refund" : "Send to Owner for review"}</button>
  </form>;
}
function OwnerTripForm({ booking, totals, busy, run, close, restore = false }: {
  booking: Row; totals?: Row; busy: boolean; run: (action: string, data: Row) => Promise<boolean>; close: () => void; restore?: boolean;
}) {
  const [commandId] = useState(() => crypto.randomUUID());
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [fee, setFee] = useState("0");
  const [confirmed, setConfirmed] = useState(false);
  const parsedFee = amountSchema.safeParse(fee);
  const feeMinor = parsedFee.success ? cents(parsedFee.data) : null;
  const validFee = feeMinor !== null && feeMinor <= booking.totalMinor;
  const alreadyRefunded = Number(totals?.refundPaidMinor || 0);
  const verifiedPayments = Number(totals?.receivedMinor || 0);
  const refundDueMinor = validFee && booking.paymentTracking !== false ? Math.max(0, verifiedPayments - alreadyRefunded - feeMinor) : 0;
  return <form className="panel settlement-section" onSubmit={event => {
    event.preventDefault();
    void run(restore ? "owner-restore-trip" : "owner-cancel-trip", {
      bookingId: booking._id, version: booking.version, commandId, reason, reference, confirmed, ...(!restore ? { fee, refundDueMinor } : {}),
    });
  }}>
    <div className="section-title">
      <h3>{restore ? "Restore trip" : "Cancel trip"}</h3>
      <button type="button" className="icon-button" aria-label="Close form" onClick={close}><X/></button>
    </div>
    <p>{restore ? "Restore the agreed total and traveller list. Recorded payouts stay in history and count towards the new balance. Any unpaid refund approval is withdrawn. Reconfirm suppliers, reschedule transfers and review the voucher before sharing." :
      "This stops trip work. If money is owed to the customer, the booking will show Cancellation pending refund until the last refund is recorded."}</p>
    {!restore && <Field label={"Agreed cancellation fee (" + booking.currency + ")"}><input required inputMode="decimal" value={fee} onChange={e => { setFee(e.target.value); setConfirmed(false); }}/></Field>}
    {!restore && validFee && booking.paymentTracking !== false && <p className="settlement-help cancellation-refund-summary" aria-live="polite">
      Verified payments: <strong>{money(verifiedPayments, booking.currency)}</strong>
      {alreadyRefunded > 0 && <> · Already refunded: <strong>{money(alreadyRefunded, booking.currency)}</strong></>}
      {" · "}Refund due: <strong>{money(refundDueMinor, booking.currency)}</strong>
      {refundDueMinor > 0 && <><br/>The CRM will set up this refund and open Refunds. Record the payout there after sending it.</>}
    </p>}
    {!restore && fee.trim() && !validFee && <p className="form-help">Enter a valid fee up to {money(booking.totalMinor, booking.currency)}.</p>}
    <Field label={restore ? "Reason for restoring the trip" : "Reason for cancellation"}><textarea required minLength={3} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)}/></Field>
    <Field label="Customer confirmation reference"><input required minLength={3} maxLength={500} value={reference} onChange={e => setReference(e.target.value)} placeholder="Message or call reference"/></Field>
    <label className="settlement-checks"><input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/> <span>{restore ? "The customer agreed to resume the trip." : "The customer confirmed the cancellation, fee and any refund shown."}</span></label>
    <button className="button primary" disabled={busy || !confirmed || (!restore && !validFee)}>{busy ? "Saving…" : restore ? "Restore booking" : refundDueMinor > 0 ? "Confirm cancellation & set up refund" : "Confirm cancellation"}</button>
  </form>;
}

function ChangeForm({ b, s, busy, run, close, datesFirst, cancelFirst }: { datesFirst: boolean; cancelFirst: boolean; b: Row; s: Row; busy: boolean; run: (action: string, data: Row) => Promise<boolean>; close: () => void }) {
  const [p, setP] = useState<Row>({ bookingId: b._id, commandId: crypto.randomUUID(), kind: cancelFirst ? "Full cancellation" : "Amendment", reason: "", description: "", newTotal: cancelFirst ? "0" : String(b.totalMinor / 100), effectiveDate: localNow().slice(0,10), arrangementIds: [], segmentIds: [], travellerIds: [], serviceUsage: "", supplierImpact: "", newStart: datesFirst ? b.serviceStart || "" : "", newEnd: datesFirst ? b.serviceEnd || "" : "" });
  const change = (key: string, value: any) => setP(v => ({ ...v, [key]: value }));
  const hasProposedDates = Boolean(p.newStart || p.newEnd);
  const incompleteDates = (datesFirst || hasProposedDates) && p.kind === "Amendment" && (!p.newStart || !p.newEnd || p.newEnd < p.newStart);
  const unchangedDates = datesFirst && p.kind === "Amendment" && p.newStart === b.serviceStart && p.newEnd === b.serviceEnd;
  return <form className="panel settlement-section" onSubmit={e => { e.preventDefault(); if (incompleteDates || unchangedDates) return; void run("change-submit", { ...p, serviceUsage: p.serviceUsage.trim() || "No service usage recorded", supplierImpact: p.supplierImpact.trim() || "Supplier impact to be reviewed" }); }}><div className="section-title"><h3>{datesFirst ? "Request new travel dates" : cancelFirst ? "Request trip cancellation" : "Request a booking change"}</h3><button type="button" className="icon-button" aria-label="Close form" onClick={close}><X/></button></div><p>Owner approval comes first, then customer confirmation. The original quotation and invoice stay in history.</p>
  {datesFirst && <p className="settlement-help">Enter the proposed departure and return dates. Keep the booking total as shown if the price stays the same.</p>}
  <div className="settlement-form-grid">
    <Field label="Change type"><select value={p.kind} onChange={e => { const kind = e.target.value; setP(prev => ({ ...prev, kind, newTotal: kind === "Full cancellation" ? "0" : String(b.totalMinor / 100), arrangementIds: [], segmentIds: [], travellerIds: [], newStart: "", newEnd: "" })); }}>{["Amendment", "Partial cancellation", "Full cancellation"].map(k => <option key={k} value={k}>{k === "Amendment" ? "Change trip details" : k === "Full cancellation" ? "Cancel entire trip" : "Cancel part of trip"}</option>)}</select></Field>
    <Field label={p.kind === "Full cancellation" ? `Total cancellation fee (${b.currency})` : `Revised booking total (${b.currency})`}><input required inputMode="decimal" value={p.newTotal} onChange={e => change("newTotal", e.target.value)}/></Field>
    <Field label="Effective date"><input required type="date" value={p.effectiveDate} onChange={e => change("effectiveDate", e.target.value)}/></Field>
    {p.kind === "Amendment" && <><Field label={datesFirst ? "New departure date" : "New departure date (optional)"}><input type="date" required={datesFirst || hasProposedDates} value={p.newStart} onChange={e => change("newStart", e.target.value)}/></Field>
      <Field label={datesFirst ? "New return date" : "New return date (optional)"}><input type="date" required={datesFirst || hasProposedDates} min={p.newStart || undefined} value={p.newEnd} onChange={e => change("newEnd", e.target.value)}/></Field></>}
  </div>
  {b.paymentTracking !== false && /^\d{1,9}(\.\d{1,2})?$/.test(p.newTotal) && (() => {
    const netReceived = Number(b.verifiedPaidMinor || 0) - Number(b.refundedMinor || 0);
    const difference = Math.round(Number(p.newTotal) * 100) - netReceived;
    return <p className="settlement-help">{difference < 0 ? `Estimated customer credit: ${money(-difference, b.currency)}. Record any refund separately.` :
      difference > 0 ? `Estimated balance due: ${money(difference, b.currency)}.` : "No balance due based on verified payments."}</p>;
  })()}
  {p.kind !== "Full cancellation" && [["arrangementIds", "Affected supplier services", s.arrangements.filter((r: Row) => r.bookingId === b._id).map((r: Row) => ({ id: r._id, label: r.title || r.type || r.serviceType }))], ["segmentIds", "Affected trip legs", s.tripSegments.filter((r: Row) => r.bookingId === b._id).map((r: Row) => ({ id: r._id, label: r.title || `${r.from} to ${r.to}` }))], ["travellerIds", "Affected travellers", (b.travellers || []).filter((r: Row) => !r.cancelled).map((r: Row) => ({ id: r.id, label: r.name }))]].map(([key, label, rows]) => <fieldset key={String(key)} className="settlement-checks"><legend>{String(label)}</legend>{(rows as Row[]).length ? (rows as Row[]).map(r => <label key={r.id}><input type="checkbox" checked={p[String(key)].includes(r.id)} onChange={e => change(String(key), e.target.checked ? [...p[String(key)], r.id] : p[String(key)].filter((id: string) => id !== r.id))}/>{r.label}</label>) : <small>No items recorded.</small>}</fieldset>)}
  {[ ["description", "What changes? (customer-facing)"], ["reason", "Why is this change needed?"], ["serviceUsage", "Services already used (optional)"], ["supplierImpact", "Supplier notes (optional)"] ].map(([key, label]) => <Field key={key} label={label}><textarea required={key === "description" || key === "reason"} minLength={p[key] ? 3 : undefined} value={p[key]} onChange={e => change(key, e.target.value)}/></Field>)}
  {unchangedDates && <p className="form-help">Change at least one date to send this request.</p>}
  <button className="button primary" disabled={busy || incompleteDates || unchangedDates}>{busy ? "Saving…" : "Send change to Owner"}</button></form>;
}
