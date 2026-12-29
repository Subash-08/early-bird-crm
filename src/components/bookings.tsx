"use client";

import Link from "next/link";
import { RecordTitle } from "./record-title";
import dynamic from "next/dynamic";
import { bookingStatusLabel } from "@/lib/booking-status-label";
import { useRouter } from "next/navigation";
import { BookingTripActions } from "./booking-trip-actions";
import { AgreedTripDetails } from "./agreed-trip-details";
import { InvoiceDocumentEditor } from "./invoice-document-editor";
import { InvoicePrintCopies } from "./invoice-print-copies";
import { expectedBookingTravellers } from "@/lib/booking-travellers";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  BedDouble,
  Check,
  ClipboardCheck,
  Download,
  FileCheck2,
  FileText,
  Plus,
  ReceiptText,
  ShieldCheck,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { calculateInvoice } from "@/lib/invoice-domain";
import { indiaInput, indiaIso, shortIndiaTime } from "@/lib/workspace-time";

const ServiceVoucher = dynamic(() => import("./service-voucher"), { ssr: false });

type Row = Record<string, any> & { _id: string; version: number };
const api = async (action: string, data: any = {}) => {
  const response = await fetch("/api/crm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, data }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed");
  return result.result;
};
const money = (minor = 0, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    Number(minor) / 100,
  );

export function Bookings({
  s,
  q,
  reload,
  fail,
  recordId = "",
  back,
}: {
  s: any;
  q: string;
  reload: () => Promise<void>;
  fail: (message: string) => void;
  recordId?: string;
  back?: () => void;
}) {
  const router = useRouter();
  const selected = s.bookings.find((booking: Row) => booking._id === recordId);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const converted = new Set(s.bookings.map((booking: Row) => booking.quoteId));
  const accepted =
    s.actor.role === "operations"
      ? []
      : s.quotes.filter(
          (quote: Row) =>
            quote.status === "Accepted" && !converted.has(quote._id),
        );
  const summary=s.listSummary;
  const acceptedCount=Number(s.acceptedBookingCount ?? accepted.length);
  const rows = s.scope === "bookings" ? s.bookings : s.bookings.filter((booking: Row) =>
    [booking.bookingNumber, booking.destination, booking.status]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  async function run(action: string, data: any) {
    setNotice("");
    setBusy(true);
    try {
      const result = await api(action, data);
      if (action === "booking-create" && typeof result === "string") {
        router.push(`/bookings/${encodeURIComponent(result)}`);
      } else await reload();
      if (action === "payment-reverse") setNotice("Payment reversal saved. The original payment stays in history.");
      return true;
    } catch (error) {
      fail((error as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (recordId) {
    if (!selected) return <section className="panel booking-empty"><ClipboardCheck /><b>Booking unavailable</b>
      <p>Check the booking link or ask the Owner for access.</p><Link className="button secondary" href="/bookings">Back to bookings</Link>
    </section>;
    return <BookingDetail key={selected._id} s={s} booking={selected} busy={busy}
      close={back} run={run} refreshBooking={reload} notice={notice} standalone />;
  }
  return (
    <>
      <div className="booking-hero">
        <div>
          <p className="eyebrow">Booking desk</p>
          <h2>Accepted trips</h2>
          <p>
            Open a booking to confirm dates, edit its invoice, record customer payments or manage the trip.
          </p>
        </div>
        <span className="booking-lock">
          <ShieldCheck /> Owner chooses the coordinator
        </span>
      </div>
      {accepted.length > 0 && (
        <section className="panel conversion-panel">
          <div>
            <b>
              {acceptedCount} accepted quotation
              {acceptedCount === 1 ? " is" : "s are"} ready
            </b>
            <p>Create a booking from the accepted package. Repeated clicks will not create another booking.</p>
          </div>
          <div>
            {accepted.map((quote: Row) => (
              <button
                className="button primary"
                disabled={busy}
                key={quote._id}
                onClick={() =>
                  run("booking-create", { quoteId: quote._id })
                }
              >
                <Plus /> Create {quote.quoteNumber} · {quote.customerName || "Customer"}
              </button>
            ))}
          </div>
        </section>
      )}
      {acceptedCount>accepted.length&&<p className="form-help">Showing {accepted.length} ready quotations. Open <Link href="/quotations">Quotations</Link> and filter Accepted to find the others.</p>}
      {summary&&<><p className="form-help">Summary for all matching bookings. Payment review counts bookings with unverified payments.</p><div className="quote-metrics">
        <Metric label="Bookings" value={summary.total}/>
        <Metric label="Coordinator not chosen" value={summary.toCoordinate}/>
        <Metric label="Coordination started" value={summary.coordinating}/>
        <Metric label="Payments to review" value={summary.paymentReview}/>
      </div></>}
      <section className="panel booking-list">
        {rows.map((booking: Row) => (
          <Link className="booking-card" key={booking._id}
            href={`/bookings/${encodeURIComponent(booking._id)}`} prefetch={false}>
            <span className="booking-icon">
              <ClipboardCheck />
            </span>
            <div>
              <b><RecordTitle reference={booking.bookingNumber} name={booking.customerName} /></b>
              <small>
                {booking.destination || "Destination not set"} ·{" "}
                {booking.serviceStart || "Dates pending"}
              </small>
            </div>
            <Status value={booking.status} />
            <ArrowRight />
          </Link>
        ))}
        {!rows.length && (
          <div className="booking-empty">
            <ClipboardCheck />
            <b>No bookings yet</b>
            <p>An accepted quotation can be converted from this page.</p>
          </div>
        )}
      </section>

    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article>
      <span>{label}</span>
      <b>{value}</b>
    </article>
  );
}
function Status({ value }: { value: string }) {
  return (
    <span
      className={`badge ${String(value).toLowerCase().replaceAll(" ", "-")}`}
    >
      {bookingStatusLabel(value)}
    </span>
  );
}

function BookingDetail({ s, booking, busy, close, run, refreshBooking, notice, standalone = false }: any) {
  const [tab, setTab] = useState<"summary" | "people" | "invoice" | "payments" | "operations" | "documents">(() => {
    const requested = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tab") : null;
    if (requested === "trip") return "operations";
    if (requested === "documents" && s.actor.role !== "operations") return "documents";
    return "summary";
  });
  const [invoiceDirty, setInvoiceDirty] = useState(false);
  const changeTab = (next: typeof tab) => {
    if (next === tab) return;
    if (invoiceDirty && !window.confirm("Discard unsaved edits and switch tabs?")) return;
    setInvoiceDirty(false);
    setTab(next);
  };
  const canViewFinance = s.actor.role !== "operations";
  const owner = s.actor.role === "owner";
  const payments = s.payments.filter((payment: Row) => payment.bookingId === booking._id);
  const invoices = s.invoices.filter((invoice: Row) => invoice.bookingId === booking._id);
  const invoice = invoices.find((item: Row) => item._id === booking.invoiceId && ["Draft", "Issued"].includes(item.status))
    || invoices.find((item: Row) => item.status === "Issued")
    || invoices.find((item: Row) => item.status === "Draft");
  const title = `${booking.bookingNumber} · ${booking.destination || "Destination pending"}`;
  const changesUrl = `/settlements/${encodeURIComponent(booking._id)}`;
  const customerName = booking.customerName || s.customers?.find((person: Row) => person._id === booking.customerId)?.name
    || (canViewFinance ? booking.payer?.name : "") || booking.travellers?.find((person: Row) => person.lead)?.name;
  const pendingMinor = Number(booking.pendingPaymentMinor ?? payments
    .filter((payment: Row) => payment.status === "Pending verification")
    .reduce((sum: number, payment: Row) => sum + Number(payment.amountMinor || 0), 0));
  const balanceDue = Number(booking.outstandingMinor || 0);
  const received = Number(booking.verifiedPaidMinor || 0);
  const paymentTitle = booking.paymentTracking === false ? "Not tracked"
    : balanceDue === 0 ? (booking.status === "Cancelled" || received === 0 ? "No balance due" : "Paid")
    : received > 0 ? "Partly paid" : "Unpaid";
  const invoiceTitle = booking.status === "Cancelled" && invoice?.status === "Draft"
    ? "Closed by cancellation" : invoice?.status || "Not available";
  const tabs = [
    { key: "summary", label: "Overview", icon: FileText },
    { key: "people", label: canViewFinance ? "People & billing" : "People", icon: Users },
    ...(canViewFinance ? [{ key: "invoice" as const, label: "Invoice", icon: ReceiptText }] : []),
    ...(canViewFinance && booking.paymentTracking !== false ? [{ key: "payments" as const, label: "Payments", icon: WalletCards }] : []),
    { key: "operations", label: "Trip", icon: ClipboardCheck },
    ...(canViewFinance ? [{ key: "documents" as const, label: "Documents", icon: FileCheck2 }] : []),
  ] as const;
  const cancellationPending = booking.status === "Cancellation pending refund";
  const next = cancellationPending ?
    { label: "Open refunds", detail: "Record the remaining refund to complete cancellation.", href: changesUrl + "?tab=refunds" }
    : booking.status === "Cancelled" ?
    { label: "Review cancellation", detail: "Check the cancellation and any remaining fee or refund.", href: changesUrl }
    : booking.openBookingChange ?
      { label: booking.openBookingChange.kind?.endsWith("cancellation") ? "Review cancellation request" : "Review change request",
        detail: booking.openBookingChange.status === "Awaiting customer" ? "Record the customer's decision on this request." :
          "The Owner must review this request before it goes to the customer.", href: changesUrl }
    : booking.financialClosed ?
      { label: "View booking history", detail: "The booking's financial settlement is closed.", href: changesUrl }
    : booking.packageChangePending ?
      { label: "Review package change", detail: "Finish the customer's package change before issuing the invoice.",
        href: booking.quoteId ? `/quotations/${encodeURIComponent(booking.quoteId)}` : changesUrl }
    : invoice?.status === "Draft" && owner ?
      { label: "Review invoice draft", detail: "Check billing and charges before issuing the invoice.", tab: "invoice" as const }
    : owner && pendingMinor > 0 ?
      { label: "Review payments", detail: "Confirm the customer's reported payments.", tab: "payments" as const }
    : booking.status === "Trip completed" && balanceDue > 0 ?
      { label: "Review balance", detail: "The trip is complete. The booking still has a balance due.", tab: "payments" as const }
    : booking.status === "Trip completed" ?
      { label: "Review trip", detail: "The trip is complete.", tab: "operations" as const }
    : booking.status === "Awaiting advance" && !booking.operationsReleased && booking.paymentTracking !== false ?
      { label: "Open payments", detail: "Review the advance received for this booking.", tab: "payments" as const }
    : booking.operationsReleased ?
      { label: "Open trip details", detail: "Review the accepted package and coordinator.", href: `/operations/${encodeURIComponent(booking._id)}` }
    : owner ?
      { label: "Open trip details", detail: "Choose who will coordinate the trip when it is ready.", tab: "operations" as const }
    : invoice?.status === "Draft" && canViewFinance ?
      { label: "Check billing details", detail: "The Owner can issue the invoice after reviewing the draft.", tab: "people" as const }
    : { label: "Review trip", detail: "The Owner will start coordination when the booking is ready.", tab: "operations" as const };
  const body = <>
    <dl className="booking-status-bar">
      <div><dt>Booking</dt><dd><Status value={booking.status} /></dd></div>
      {canViewFinance && <>
        <div><dt>Invoice</dt><dd><Status value={invoiceTitle} /></dd></div>
        <div><dt>Payment</dt><dd><Status value={paymentTitle} /></dd></div>
      </>}
    </dl>
    <nav className="booking-tabs" aria-label="Booking sections">
      {tabs.map(({ key, label, icon: Icon }) => <button type="button" key={key} className={tab === key ? "active" : ""}
        aria-current={tab === key ? "true" : undefined} onClick={() => changeTab(key)}><Icon /> {label}</button>)}
    </nav>
    {tab === "summary" && <div className="booking-summary">
      <div className="booking-next-action">
        <div><b>Next step</b>
          <p>{canViewFinance ? next.detail : "Check the services assigned for this trip."}</p></div>
        {canViewFinance && next.href ? <Link className="button primary" href={next.href}>{next.label} <ArrowRight /></Link>
          : <button type="button" className="button primary" onClick={() => changeTab(canViewFinance ? next.tab || "operations" : "operations")}>
            {canViewFinance ? next.label : "Open trip tab"} <ArrowRight />
          </button>}
      </div>
      <section className="booking-route">
        <div><span>Customer</span><b>{customerName || "Customer details pending"}</b></div>
        <div><span>Travel dates</span><b>{travelDates(booking.serviceStart, booking.serviceEnd)}</b></div>
        <div><span>{canViewFinance ? "Accepted quote" : "Lead traveller"}</span><b>{canViewFinance
          ? [booking.agreementSnapshot?.quoteNumber, booking.agreementSnapshot?.quoteVersion ? `Version ${booking.agreementSnapshot.quoteVersion}` : ""].filter(Boolean).join(" · ") || "Accepted package"
          : booking.travellers?.find((person: Row) => person.lead)?.name || "Needs details"}</b></div>
      </section>
      {canViewFinance && <>
        <BookingTripActions key={booking.version} booking={booking} actor={s.actor} busy={busy} run={run} pendingMinor={pendingMinor} openPayments={()=>setTab("payments")} />
        {booking.paymentTracking !== false && <BookingMoney booking={booking} pendingMinor={pendingMinor} />}
        {owner && booking.paymentTracking === false && !booking.financialClosed && booking.status !== "Cancelled" &&
          <button type="button" className="button secondary" disabled={busy} onClick={() => {
            if (window.confirm("Start tracking customer payments? Review past receipts and enter any earlier payments separately.")) {
              run("booking-enable-payments", { bookingId: booking._id, version: booking.version }, false);
            }
          }}>Start tracking payments</button>}
        <div className="booking-record-links">
          <button type="button" className="button secondary" onClick={() => changeTab("documents")}><Download /> Customer PDFs</button>
          {booking.quoteId && <Link className="button secondary" href={`/quotations/${encodeURIComponent(booking.quoteId)}`}>View accepted quotation</Link>}
          {next.href !== changesUrl && <Link className="button secondary" href={changesUrl}>Booking changes</Link>}
          {!booking.financialClosed && !["Cancelled", "Cancellation pending refund", "Trip completed"].includes(booking.status) &&
            <Link className="button secondary" href={changesUrl + "?change=cancel"}>Cancel trip</Link>}
          {booking.paymentTracking !== false && next.href !== changesUrl + "?tab=refunds" &&
            <Link className="button secondary" href={changesUrl + "?tab=refunds"}>Open refunds</Link>}
        </div>
      </>}
    </div>}
    {tab === "people" && <People key={booking.version} s={s} booking={booking} busy={busy} run={run} />}
    {tab === "documents" && canViewFinance && <BookingDocuments booking={booking} invoice={invoice} openTrip={() => changeTab("operations")} openInvoice={() => changeTab("invoice")} />}
    {tab === "invoice" && canViewFinance &&
      <InvoiceEditor key={`${booking.version}:${invoice?._id}:${invoice?.version}`} s={s} booking={booking} invoice={invoice}
        busy={busy} run={run} onDirtyChange={setInvoiceDirty} openPeople={() => changeTab("people")} />}
    {tab === "payments" && canViewFinance && booking.paymentTracking !== false &&
      <Payments s={s} booking={booking} notice={notice} rows={payments} pendingMinor={pendingMinor} busy={busy} run={run} />}
    {tab === "operations" && <><AgreedTripDetails booking={booking} /><BookingTripActions key={booking.version} booking={booking} actor={s.actor} busy={busy} run={run} pendingMinor={pendingMinor} openPayments={()=>setTab("payments")}/></>}
    {tab === "operations" && <Operations s={s} booking={booking} busy={busy} run={run} />}
    {tab === "operations" && canViewFinance && <ServiceVoucher key={booking._id} bookingId={booking._id} onDirtyChange={setInvoiceDirty} onIssued={refreshBooking} />}
  </>;
  return standalone ? <section className="panel booking-record-page" aria-label={title}>
    <div className="booking-record-title">
      <div><p className="eyebrow">Booking</p><h2><RecordTitle reference={booking.bookingNumber} name={customerName} /></h2><p>{booking.destination || "Destination pending"}</p></div>
      <Link className="button secondary" href="/bookings"><ArrowLeft /> Back to bookings</Link>
    </div>
    {body}
  </section> : <Modal title={title} close={close}>{body}</Modal>;
}

function BookingDocuments({ booking, invoice, openTrip, openInvoice }: {
  booking: Row; invoice?: Row; openTrip: () => void; openInvoice: () => void;
}) {
  const quote = booking.customerDocuments?.quote;
  const voucher = booking.customerDocuments?.voucher;
  const acceptedQuoteName = quote?.number || booking.agreementSnapshot?.quoteNumber;
  const cancelled = booking.status === "Cancelled";
  const cancellationPending = booking.status === "Cancellation pending refund";
  const voucherHold = cancelled || cancellationPending || voucher?.needsRevision || booking.openBookingChange || booking.packageChangePending;
  const voucherUrl = voucher ? "/api/service-vouchers/" + encodeURIComponent(booking._id) + "?download=1&pdf=" + encodeURIComponent(voucher.id) : "";
  const quoteUrl = quote?.ready ? "/api/documents/quote/" + encodeURIComponent(quote.id) + "?booking=" + encodeURIComponent(booking._id) : "";
  const invoiceUrl = invoice?.status === "Issued" && invoice.documentId
    ? "/api/documents/finance/" + encodeURIComponent(invoice.documentId) + "?original=1" : "";
  return <section className="panel booking-document-panel">
    <h3>Customer documents</h3>
    <p>{cancelled || cancellationPending ? "Travel has stopped. The PDFs below are kept for reference."
      : "Download the agreed package, issued invoice and latest travel instructions from here."}</p>
    <div className="booking-document-row">
      <div><h4>Accepted quotation</h4><p>{acceptedQuoteName || "Quotation unavailable"}{quote?.version ? " · Version " + quote.version : ""}</p></div>
      {quoteUrl ? <a className="button secondary" href={quoteUrl} download><Download /> Download quotation</a> : <small>The approved PDF could not be found for this booking.</small>}
    </div>
    <div className="booking-document-row">
      <div><h4>Issued invoice</h4><p>{invoice?.invoiceNumber || "Waiting for invoice issue"}</p></div>
      {invoiceUrl ? <a className="button secondary" href={invoiceUrl} download><Download /> Download invoice</a>
        : <button className="button secondary" type="button" onClick={openInvoice}>Open Invoice</button>}
    </div>
    <div className="booking-document-row">
      <div><h4>Service voucher</h4><p>{voucher ? voucher.number + " · Version " + voucher.version : "Waiting for voucher issue"}</p>
        {voucher && voucherHold && <small>{cancelled ? "Historical voucher" : "Review trip changes before sharing this voucher."}</small>}</div>
      {voucher && !voucherHold ? <a className="button primary" href={voucherUrl}><Download /> Download latest voucher</a> :
        <div className="booking-record-links">
          {!cancelled && <button className="button secondary" type="button" onClick={openTrip}>{voucher ? "Review voucher in Trip" : "Open voucher in Trip"}</button>}
          {voucher && <a className="button secondary" href={voucherUrl}><Download /> Download historical voucher</a>}
        </div>}
    </div>
    {!cancelled && <p className="form-help">Share the latest issued voucher for confirmed pickup times, hotel references and trip contacts. Update the agreed package first if a pickup changes outside a promised window, or if the hotel, included services, dates or price change.</p>}
  </section>;
}

function travelDates(start?: string, end?: string) {
  if (!start) return "Dates pending";
  const format = (value: string) => new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium", timeZone: "Asia/Kolkata",
  }).format(new Date(value));
  if (!Number.isFinite(Date.parse(start))) return "Dates pending";
  return end && end !== start && Number.isFinite(Date.parse(end))
    ? `${format(start)} to ${format(end)}` : format(start);
}

function BookingMoney({ booking, pendingMinor }: { booking: Row; pendingMinor: number }) {
  const refundDue = Number(booking.refundPendingMinor || 0);
  const creditToReview = Math.max(0, Number(booking.unappliedCreditMinor || 0) - refundDue);
  const values: [string, number][] = [
    ["Booking total", booking.totalMinor],
    ["Received", booking.verifiedPaidMinor || 0],
    ["Awaiting verification", pendingMinor],
    ["Balance due", booking.outstandingMinor || 0],
  ];
  if (refundDue > 0) values.push(["Refund due", refundDue]);
  if (booking.refundedMinor > 0) values.push(["Refund paid", booking.refundedMinor]);
  if (creditToReview > 0) values.push(["Credit to review", creditToReview]);
  return <dl className="booking-money-summary">
    {values.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{money(amount, booking.currency)}</dd></div>)}
  </dl>;
}

function People({ s, booking, busy, run }: any) {
  const isOperations = s.actor.role === "operations";
  const expected = expectedBookingTravellers(booking);
  const [identity, setIdentity] = useState<{ payerPan: string; passports: Record<string, string> } | null>(null);
  const [identityError, setIdentityError] = useState("");
  const [identityAttempt, setIdentityAttempt] = useState(0);
  const [data, setData] = useState({
    payerName: booking.payer?.name || "",
    payerPhone: booking.payer?.phone || "",
    payerEmail: booking.payer?.email || "",
    billingAddress: booking.payer?.billingAddress || "",
    deliveryAddress: booking.payer?.deliveryAddress || "",
    taxId: booking.payer?.taxId || "",
    placeOfSupply: booking.payer?.placeOfSupply || "",
    buyerStateCode: booking.payer?.stateCode || "",
    travellers: (booking.travellers || []).filter((traveller: Row) => !traveller.cancelled).map((traveller: Row) => ({
      id: traveller.id, name: traveller.name, type: traveller.type, lead: traveller.lead,
      dateOfBirth: traveller.dateOfBirth, nationality: traveller.nationality, phone: traveller.phone, notes: traveller.notes,
    })),
    advanceDueAt: indiaInput(booking.advanceDueAt),
    balanceDueAt: indiaInput(booking.balanceDueAt),
    paymentNote: booking.paymentNote || "",
    coordinatorNotes: booking.coordinatorNotes || "",
  });
  useEffect(() => {
    if (isOperations) return;
    let active = true;
    fetch(`/api/crm?resource=booking-private-numbers&id=${encodeURIComponent(booking._id)}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Could not load document numbers.");
        if (active) setIdentity(body);
      })
      .catch((error: Error) => { if (active) setIdentityError(error.message); });
    return () => { active = false; };
  }, [booking._id, identityAttempt, isOperations]);
  if (isOperations) {
    const lead = booking.travellers?.find((person: Row) => person.lead);
    return (
      <div className="ops-contact">
        <Users />
        <div>
          <span>Lead traveller</span>
          <b>{lead?.name || "Not added"}</b>
          <p>{lead?.phone || "Contact through coordinator"}</p>
        </div>
      </div>
    );
  }
  function updateTraveller(index: number, patch: any) {
    setData({
      ...data,
      travellers: data.travellers.map((traveller: Row, item: number) =>
        item === index
          ? { ...traveller, ...patch }
          : patch.lead
            ? { ...traveller, lead: false }
            : traveller,
      ),
    });
  }
  return (
    <form
      className="form-grid booking-form"
      onSubmit={(event) => {
        event.preventDefault();
        run("booking-save", {
          bookingId: booking._id,
          version: booking.version,
          details: {
            ...data,
            ...(identity ? {
              payerPan: identity.payerPan,
              travellers: data.travellers.map((traveller: Row) => ({
                ...traveller, passportNumber: identity.passports[traveller.id] || "",
              })),
            } : {}),
            advanceDueAt: indiaIso(data.advanceDueAt, booking.advanceDueAt),
            balanceDueAt: indiaIso(data.balanceDueAt, booking.balanceDueAt),
          },
        });
      }}
    >
      <h3 className="span">Payer and billing contact</h3>
      {!identity && <p className="span helper" role={identityError ? "alert" : "status"}>
        {identityError || "Loading optional document numbers…"} {identityError &&
          <button type="button" className="text-button" onClick={() => { setIdentityError(""); setIdentityAttempt((n) => n + 1); }}>Try again</button>}
      </p>}
      <Field
        label="Payer name"
        value={data.payerName}
        set={(value: string) => setData({ ...data, payerName: value })}
        required
      />
      <Field
        label="Phone"
        value={data.payerPhone}
        set={(value: string) => setData({ ...data, payerPhone: value })}
      />
      <Field
        label="Email"
        type="email"
        value={data.payerEmail}
        set={(value: string) => setData({ ...data, payerEmail: value })}
      />
      <Field
        label="GSTIN (optional)"
        value={data.taxId}
        set={(value: string) => setData({ ...data, taxId: value })}
      />
      <Field label="Payer PAN (optional)" value={identity?.payerPan || ""} maxLength={10} autoComplete="off" disabled={!identity}
        set={(value: string) => setIdentity((current) => current && { ...current, payerPan: value })} />
      <Field
        label="Billing address"
        value={data.billingAddress}
        set={(value: string) => setData({ ...data, billingAddress: value })}
        area
        span
      />
      <Field
        label="Service / delivery address"
        value={data.deliveryAddress}
        set={(value: string) => setData({ ...data, deliveryAddress: value })}
        area
        span
      />
      <Field
        label="Place of supply"
        value={data.placeOfSupply}
        set={(value: string) => setData({ ...data, placeOfSupply: value })}
      />
      <Field
        label="Buyer state code"
        value={data.buyerStateCode}
        set={(value: string) => setData({ ...data, buyerStateCode: value })}
      />
      <h3 className="span">Travellers</h3>
      <p className="span helper">
        Expected: {expected.adults} adult(s),{" "}
        {expected.childrenAges || "no children listed"},{" "}
        {expected.infants} infant(s). Add only known
        names; do not invent details.
      </p>
      <div className="traveller-list span">
        {data.travellers.map((traveller: Row, index: number) => (
          <div className="traveller-row" key={traveller.id}>
            <input
              value={traveller.name}
              onChange={(event) =>
                updateTraveller(index, { name: event.target.value })
              }
              placeholder="Traveller name"
            />
            <select
              value={traveller.type}
              onChange={(event) =>
                updateTraveller(index, { type: event.target.value })
              }
            >
              <option>Adult</option>
              <option>Child</option>
              <option>Infant</option>
            </select>
            <input
              value={traveller.phone}
              onChange={(event) =>
                updateTraveller(index, { phone: event.target.value })
              }
              placeholder="Phone (optional)"
            />
            <label>
              <input
                type="radio"
                name="lead"
                checked={traveller.lead}
                onChange={() => updateTraveller(index, { lead: true })}
              />{" "}
              Lead
            </label>
            {data.travellers.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    travellers: data.travellers.filter(
                      (_: Row, item: number) => item !== index,
                    ),
                  })
                }
              >
                <X />
              </button>
            )}
            <label className="field traveller-passport"><span>Passport number (optional)</span>
              <input value={identity?.passports[traveller.id] || ""} maxLength={24} autoComplete="off" disabled={!identity}
                onChange={(event) => {
                  const value = event.target.value;
                  setIdentity((current) => current && ({ ...current, passports: { ...current.passports, [traveller.id]: value } }));
                }} />
            </label>
          </div>
        ))}
        <button
          className="text-button"
          type="button"
          onClick={() =>
            setData({
              ...data,
              travellers: [
                ...data.travellers,
                {
                  id: crypto.randomUUID(),
                  name: "",
                  type: "Adult",
                  lead: false,
                  dateOfBirth: "",
                  nationality: "",
                  phone: "",
                  notes: "",
                },
              ],
            })
          }
        >
          <Plus /> Add traveller
        </button>
      </div>
      {booking.paymentTracking !== false && <><Field
        label="Advance due (IST)"
        type="datetime-local"
        value={data.advanceDueAt}
        set={(value: string) => setData({ ...data, advanceDueAt: value })}
      />
      <Field
        label="Balance due date (IST)"
        type="datetime-local"
        value={data.balanceDueAt}
        set={(value: string) => setData({ ...data, balanceDueAt: value })}
      /></>}
      <Field
        label="Coordinator notes"
        value={data.coordinatorNotes}
        set={(value: string) => setData({ ...data, coordinatorNotes: value })}
        area
        span
      />
      {booking.paymentTracking !== false && <Field
        label="Customer payment note (optional)"
        value={data.paymentNote}
        set={(value: string) => setData({ ...data, paymentNote: value })}
        area
        span
      />}
      <Foot busy={busy} text="Save booking details" />
    </form>
  );
}

function InvoiceEditor({ s, booking, invoice, busy, run, openPeople, onDirtyChange }: any) {
  const normalize = (line: Row) => line.kind ? {
    id: line.id || crypto.randomUUID(), kind: line.kind, hsnCode: line.hsnCode || "",
    description: line.description || "", quantity: line.quantityNumber ?? line.quantity ?? 1,
    unitPrice: line.unitPriceMinor !== undefined ? Number(line.unitPriceMinor) / 100 : line.unitPrice ?? Number(line.totalMinor || 0) / 100,
    gstRate: Number(line.gstRate || 0),
  } : {
    id: crypto.randomUUID(), kind: "Charge", hsnCode: "998552", description: line.description || "Travel services",
    quantity: 1, unitPrice: Number(line.totalMinor || booking.totalMinor) / 100, gstRate: 0,
  };
  const [saved] = useState(() => ({
    payer: { name: booking.payer?.name || "", billingAddress: booking.payer?.billingAddress || "", deliveryAddress: booking.payer?.deliveryAddress || "", phone: booking.payer?.phone || "", taxId: booking.payer?.taxId || "" },
    taxMode: invoice?.taxMode || "No GST",
    placeOfSupply: invoice?.placeOfSupply || booking.payer?.placeOfSupply || "",
    buyerStateCode: invoice?.buyerStateCode || booking.payer?.stateCode || "",
    dueDate: invoice?.dueDate || (booking.balanceDueAt ? String(booking.balanceDueAt).slice(0, 10) : ""),
    tcsRate: Number(invoice?.tcsRate || 0),
    copyLabels: (invoice?.copyLabels || s.invoiceTemplate?.copyLabels || ["Customer copy"]).join(", "),
    lines: (invoice?.lines || []).map(normalize),
  }));
  const [data, setData] = useState(saved);
  const [voidReason, setVoidReason] = useState("");
  const dirty = JSON.stringify(data) !== JSON.stringify(saved);
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const leave = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const navigation = target?.closest('a[href], .sidebar button, nav[aria-label="Primary mobile navigation"] button');
      if (!navigation || navigation.hasAttribute("download") || navigation.getAttribute("target") === "_blank") return;
      if (!window.confirm("Discard unsaved invoice edits and leave this page?")) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", leave, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", leave, true); };
  }, [dirty]);
  const canIssue = Boolean(booking.payer?.name && !booking.packageChangePending && !booking.openBookingChange &&
    !booking.financialClosed && !["Cancelled", "Cancellation pending refund"].includes(booking.status));
  const updateLine = (index: number, patch: any) => setData({ ...data, lines: data.lines.map((line: any, item: number) => item === index ? { ...line, ...patch } : line) });
  let totals: any = null;
  let calculationError = "";
  try { totals = calculateInvoice(data.lines, data.taxMode as any, data.tcsRate, s.invoiceTemplate?.roundTaxToRupee ?? true); }
  catch (error) { calculationError = error && typeof error === "object" && "issues" in error ? "Complete each row description and enter a valid quantity, price and tax rate." : (error as Error).message; }
  if (!invoice) return <div className="booking-empty"><ReceiptText /><b>Invoice draft is missing</b><p>Refresh the booking or contact the Owner.</p></div>;
  if (invoice.status === "Issued") {
    const canVoid = s.actor.role === "owner" && !["Cancelled", "Cancellation pending refund"].includes(booking.status) && !booking.financialClosed &&
      !booking.latestChangeId && !booking.operationsReleased && !booking.packageChangePending && !booking.openBookingChange &&
      Number(booking.verifiedPaidMinor || 0) === 0;
    return <>
      <div className="issued-invoice-card">
        <FileCheck2 /><div><b>{invoice.invoiceNumber}</b><p>Issued invoice</p></div>
        {invoice.documentId && <a className="button secondary" href={`/api/documents/finance/${encodeURIComponent(invoice.documentId)}`} download><Download /> Download invoice</a>}
      </div>
      {s.actor.role === "owner" && <InvoicePrintCopies invoiceId={invoice._id} labels={invoice.copyLabels} />}
      {canVoid ? <details className="payment-reverse booking-invoice-correction">
        <summary>Void and create a correction draft</summary>
        <div className="inline-action">
          <Field label="Correction reason" value={voidReason} set={setVoidReason} />
          <button type="button" className="button secondary" disabled={busy || voidReason.trim().length < 3} onClick={() =>
            run("invoice-void", { invoiceId: invoice._id, version: invoice.version, reason: voidReason }, false)}>
            Void invoice
          </button>
        </div>
      </details> : <p className="booking-invoice-correction">
        <Link href={`/settlements/${encodeURIComponent(booking._id)}`}>Open booking changes</Link> to record an agreed price change or cancellation. The issued invoice stays in history.
      </p>}
    </>;
  }
  if (["Cancelled", "Cancellation pending refund"].includes(booking.status) || booking.financialClosed) return <div className="warning-box">
    <b>{booking.status === "Cancellation pending refund" ? "Cancellation pending refund" : booking.status === "Cancelled" ? "Booking cancelled" : "Booking closed"}</b>
    <p>Open booking changes to review the invoice history or remaining adjustments.</p>
    <Link className="button secondary" href={`/settlements/${encodeURIComponent(booking._id)}`}>Open booking changes</Link>
  </div>;
  if (s.actor.role !== "owner") return <div className="warning-box"><b>Owner review required</b>
    <p>Sales can complete billing details. The Owner edits invoice lines and issues the invoice.</p>
    <button type="button" className="button secondary" onClick={openPeople}>Open billing details</button>
  </div>;
  return (
    <form className="invoice-editor" onSubmit={(event) => {
      event.preventDefault();
      void run("invoice-draft-save", {
        invoiceId: invoice._id, version: invoice.version, bookingId: booking._id,
        payer: data.payer, taxMode: data.taxMode, placeOfSupply: data.placeOfSupply, buyerStateCode: data.buyerStateCode,
        dueDate: data.dueDate, tcsRate: Number(data.tcsRate),
        copyLabels: data.copyLabels.split(",").map((item: string) => item.trim()).filter(Boolean).slice(0, 6),
        lines: data.lines.map((line: any) => ({ ...line, quantity: String(line.quantity), unitPrice: String(line.unitPrice), gstRate: Number(line.gstRate) })),
      }, false);
    }}>
      <div className="invoice-edit-status" role="status"><div><b>{dirty ? "Unsaved invoice edits" : "Saved invoice draft"}</b><p>{dirty ? "Save to keep your work, or cancel to restore the saved invoice." : "Change the fields below. The preview updates as you type."}</p></div>
        {dirty && <button type="button" className="button secondary" disabled={busy} onClick={() => { if(window.confirm("Cancel edits and restore the saved invoice?"))setData(saved); }}>Cancel edits</button>}
      </div>
      <div className="invoice-edit-preview-layout">
        <section className="invoice-simple-inputs">
          <h3>Edit invoice</h3><p>Changes appear immediately in the preview.</p>
          <Field label="Bill to" value={data.payer.name} set={(value: string) => setData({...data, payer:{...data.payer,name:value}})} required />
          <Field label="Billing address" value={data.payer.billingAddress} set={(value: string) => setData({...data,payer:{...data.payer,billingAddress:value}})} area />
          <Field label="Phone" value={data.payer.phone} set={(value: string) => setData({...data,payer:{...data.payer,phone:value}})} />
          <Field label="Buyer GSTIN (optional)" value={data.payer.taxId} set={(value: string) => setData({...data,payer:{...data.payer,taxId:value}})} />
          {data.lines.map((line: any,index: number) => <section className="invoice-edit-line" key={line.id}>
            <div className="section-title"><b>Row {index+1}</b><button type="button" className="button secondary" disabled={data.lines.length === 1} onClick={() => setData({...data,lines:data.lines.filter((_:any,i:number)=>i!==index)})}>Remove</button></div>
            <Select label="Row type" value={line.kind} set={(value:string)=>updateLine(index,{kind:value})} options={["Charge","Note"]}/>
            <Field label="Description" value={line.description} set={(value:string)=>updateLine(index,{description:value})} area required />
            {line.kind === "Charge" && <>
              <Field label="HSN/SAC" value={line.hsnCode} set={(value:string)=>updateLine(index,{hsnCode:value})}/>
              <div className="form-grid two">
                <Field label="Quantity" type="number" value={line.quantity} set={(value:string)=>updateLine(index,{quantity:value})}/>
                <Field label="Unit price" type="number" value={line.unitPrice} set={(value:string)=>updateLine(index,{unitPrice:value})}/>
                {data.taxMode !== "No GST" && <Field label="GST %" type="number" value={line.gstRate} set={(value:string)=>updateLine(index,{gstRate:Number(value)})}/>}
              </div>
              <p>Row amount {money(totals?.lines[index]?.taxableMinor || 0,booking.currency)}</p>
            </>}
          </section>)}
          <div className="booking-record-links">{["Charge","Note"].map(kind=><button key={kind} type="button" className="button secondary" onClick={()=>setData({...data,lines:[...data.lines,{id:crypto.randomUUID(),kind,description:"",hsnCode:kind==="Charge"?"998552":"",quantity:kind==="Charge"?1:0,unitPrice:0,gstRate:0}]})}>Add {kind.toLowerCase()}</button>)}</div>
          <details className="invoice-tax-settings"><summary>Tax, delivery and print settings</summary>
            <Select label="Tax method" value={data.taxMode} set={(value:string)=>setData({...data,taxMode:value})} options={["No GST","CGST + SGST","IGST"]}/>
            <Field label="TCS %" type="number" value={data.tcsRate} set={(value:string)=>setData({...data,tcsRate:Number(value)})}/>
            <Field label="Place of supply" value={data.placeOfSupply} set={(value:string)=>setData({...data,placeOfSupply:value})}/>
            <Field label="Buyer state code" value={data.buyerStateCode} set={(value:string)=>setData({...data,buyerStateCode:value})}/>
            <Field label="Delivery address (optional)" area value={data.payer.deliveryAddress} set={(value:string)=>setData({...data,payer:{...data.payer,deliveryAddress:value}})}/>
            <Field label="Due date" type="date" value={data.dueDate} set={(value:string)=>setData({...data,dueDate:value})}/>
            <Field label="Print-copy labels" value={data.copyLabels} set={(value:string)=>setData({...data,copyLabels:value})}/>
          </details>
        </section>
        <section className="invoice-preview-column"><h3>Live invoice preview</h3>
          <InvoiceDocumentEditor preview template={s.invoiceTemplate} booking={booking} data={data} setData={setData} updateLine={updateLine} totals={totals} calculationError={calculationError} busy={busy}/>
        </section>
      </div>
      {totals && data.taxMode !== "No GST" && totals.totalGstMinor === 0 && <p className="warning-box" role="status">A GST method is selected, but no GST amount is calculated. Check the GST % on charge rows, or choose No GST if that is intended.</p>}
      {(booking.packageChangePending || booking.openBookingChange) && <p role="status">Resolve the open booking or package change before issuing this invoice.</p>}
      {totals && totals.grandTotalMinor !== booking.totalMinor && <div className="warning-box"><b>Total does not match booking</b>
        <p>Agreed booking {money(booking.totalMinor,booking.currency)} · Invoice draft {money(totals.grandTotalMinor,booking.currency)} · Difference {money(Math.abs(totals.grandTotalMinor-booking.totalMinor),booking.currency)}.</p>
        <p>The booking total is the final amount the customer agrees to pay, including any applicable tax. Adding GST on top increases the invoice total. If the agreed total already includes GST, adjust the taxable charge rows to keep that final total. If the customer agrees to pay extra, request a booking change and record their confirmation. Do not create another booking.</p>
        {booking.invoiceStatus !== "Issued" && !booking.operationsReleased && <p>Before invoice issue or coordination, you can also revise the accepted quotation, get approval and record customer acceptance. This updates the existing booking and its invoice draft; it does not start another booking.</p>}
        <div className="booking-record-links">{booking.quoteId && <Link className="button secondary" href={`/quotations/${encodeURIComponent(booking.quoteId)}`}>Open agreed quotation</Link>}
        <Link className="button secondary" href={`/settlements/${encodeURIComponent(booking._id)}`}>Request agreed price change</Link></div></div>}
      <div className="invoice-editor-foot">
        <div className="booking-record-links">
          <button className="button secondary" disabled={busy || !dirty || !totals}><Check /> Save invoice draft</button>
          {dirty ? <button type="button" className="button secondary" disabled>Preview PDF</button>
            : <a className="button secondary" href={`/api/documents/finance/${encodeURIComponent(booking._id)}?draft=1`} target="_blank" rel="noreferrer"><FileText /> Preview PDF</a>}
          <button type="button" className="button primary" disabled={dirty || busy || !canIssue || totals?.grandTotalMinor !== booking.totalMinor}
            onClick={() => {
              if (window.confirm("Issue this invoice? The issued invoice will receive its final number.")) {
                run("invoice-issue", { bookingId: booking._id, bookingVersion: booking.version }, false);
              }
            }}><FileCheck2 /> Issue invoice</button>
        </div>
        <small role="status">{dirty ? "Unsaved changes. Save the draft before PDF preview or issue." :
          !data.payer.name ? "Add billing details before issuing." : "Saved draft"}</small>
      </div>
    </form>
  );
}

function Payments({ s, booking, notice, rows, pendingMinor, busy, run }: any) {
  const [show, setShow] = useState(false);
  const [amend, setAmend] = useState(false);
  const cancelled = booking.status === "Cancelled";
  const cancellationPending = booking.status === "Cancellation pending refund";
  const canRecord = !booking.financialClosed && !cancellationPending && (!cancelled ||
    (s.actor.role === "owner" && Number(booking.outstandingMinor || 0) > 0));
  return (
    <div className="payment-workspace">
      {notice && <p role="status" className="settlement-notice"><Check /> {notice}</p>}
      <BookingMoney booking={booking} pendingMinor={pendingMinor} />
      <div className="section-actions">
        <p>{booking.financialClosed ? "Payment history is read-only while the booking is financially closed." :
          cancellationPending ? "Open Refunds to record the remaining payout and complete cancellation." :
          cancelled ? "The Owner can record an outstanding cancellation fee. Refunds are handled in booking changes." :
          "The Owner verifies payments before the balance changes."}</p>
        {canRecord && <button type="button" className="button primary" onClick={() => setShow(!show)}>
          <Plus /> {show ? "Close payment form" : "Record payment"}
        </button>}
      </div>
<div className="booking-record-links">
        <Link className="button secondary" href={`/settlements/${encodeURIComponent(booking._id)}?tab=refunds`}>Open refunds</Link>
        {!booking.financialClosed && !cancelled && !cancellationPending && booking.status !== "Trip completed" &&
          <Link className="button secondary" href={`/settlements/${encodeURIComponent(booking._id)}?change=cancel`}>Cancel trip</Link>}
      </div>
      {show && canRecord && <PaymentForm
        booking={booking}
        busy={busy}
        submit={async (data: any) => {
          if (await run("payment-submit", data, false)) setShow(false);
        }}
      />}
      <div className="payment-list">
        {rows.map((payment: Row) => (
          <PaymentRow
            key={payment._id}
            s={s}
            booking={booking}
            payment={payment}
            busy={busy}
            run={run}
          />
        ))}
        {!rows.length && (
          <div className="booking-empty">
            <Banknote />
            <b>No payment submitted</b>
            <p>{canRecord ? "Record the first amount received from this customer." : "There are no payment entries for this booking."}</p>
          </div>
        )}
      </div>
      {s.actor.role === "owner" && !cancelled && !cancellationPending && !booking.operationsReleased && booking.status !== "Trip completed" && !booking.financialClosed && (
        <section className="advance-amend">
          <button className="text-button" onClick={() => setAmend(!amend)}>
            {booking.requiredAdvanceMinor > 0 ? "Change minimum advance" : "Set minimum advance"}
          </button>
          <p className="form-help">Optional minimum verified payment before coordination starts. The booking total is set separately.</p>
          {amend && (
            <AdvanceAmend
              booking={booking}
              busy={busy}
              submit={(data: any) => run("booking-advance-amend", data, false)}
            />
          )}
        </section>
      )}
    </div>
  );
}

function PaymentForm({ booking, busy, submit }: any) {
  const [data, setData] = useState(() => ({
    bookingId: booking._id,
    commandId: crypto.randomUUID(),
    amount: "",
    currency: booking.currency,
    receivedAt: indiaInput(new Date().toISOString()),
    method: "Bank transfer",
    reference: "",
    payerName: booking.payer?.name || "",
    note: "",
    evidenceName: "",
    evidenceType: "",
    evidenceBase64: "",
  }));
  const [uploading, setUploading] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  async function file(file?: File) {
    setEvidenceError("");
    setData((current) => ({ ...current, evidenceName: "", evidenceType: "", evidenceBase64: "" }));
    if (!file) return;
    if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type))
      throw new Error("Choose a JPG, PNG or PDF.");
    if (file.size > 1_500_000)
      throw new Error("Evidence file must be 1.5 MB or smaller.");
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let index = 0; index < bytes.length; index += 8192)
      binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
    setData((current) => ({
      ...current,
      evidenceName: file.name,
      evidenceType: file.type,
      evidenceBase64: btoa(binary),
    }));
  }
  return (
    <form
      className="form-grid payment-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!uploading) submit({ ...data, receivedAt: indiaIso(data.receivedAt) });
      }}
    >
      <Field
        label="Amount"
        type="number"
        min="0.01"
        max={booking.status === "Cancelled" ? Number(booking.outstandingMinor || 0) / 100 : undefined}
        step="0.01"
        value={data.amount}
        set={(value: string) => setData({ ...data, amount: value })}
        required
      />
      <label className="field">
        <span>Booking currency</span>
        <input value={data.currency} readOnly />
      </label>
      <Field
        label="Received date and time (IST)"
        type="datetime-local"
        value={data.receivedAt}
        set={(value: string) => setData({ ...data, receivedAt: value })}
        required
      />
      <Select
        label="Method"
        value={data.method}
        set={(value: string) => setData({ ...data, method: value })}
        options={["Bank transfer", "UPI", "Card", "Cash", "Cheque", "Other"]}
      />
      <Field
        label="Transaction reference (optional)"
        value={data.reference}
        set={(value: string) => setData({ ...data, reference: value })}
      />
      <Field
        label="Payer name"
        value={data.payerName}
        set={(value: string) => setData({ ...data, payerName: value })}
        required
      />
      <label className="field span">
        <span>Private evidence (optional, JPG/PNG/PDF, max 1.5 MB)</span>
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          onChange={(event) =>
            file(event.target.files?.[0]).catch((error) => alert(error.message))
          }
        />
        <small>{data.evidenceName}</small>
        {evidenceError && <small role="alert">{evidenceError}</small>}
      </label>
      <Field
        label="Payment note"
        value={data.note}
        set={(value: string) => setData({ ...data, note: value })}
        area
        span
      />
      <Foot busy={busy || uploading} text="Submit for verification" />
    </form>
  );
}

function PaymentRow({ s, booking, payment, busy, run }: any) {
  const [reason, setReason] = useState("");
  return (
    <article className={"payment-row" + (payment.status === "Reversed" ? " payment-row-reversed" : "")}>
      <div className="payment-amount">
        <b>{money(payment.amountMinor, payment.currency)}</b>
        <small>
          {payment.method} ·{" "}
          {shortIndiaTime(payment.receivedAt)}
          {payment.status === "Reversed" && " · Excluded from received"}
        </small>
      </div>
      <div>
        <Status value={payment.status} />
        <small>{payment.reference || (payment.evidenceId ? "Evidence attached" : "No reference")}</small>
      </div>
      <div className="payment-links">
        {payment.evidenceId && (
          <a
            href={`/api/documents/payment-evidence/${payment.evidenceId}`}
            target="_blank"
          >
            <Download /> Evidence
          </a>
        )}
        {payment.receiptDocumentId && (
          <a
            href={`/api/documents/finance/${payment.receiptDocumentId}`}
            target="_blank"
          >
            <ReceiptText /> {payment.status === "Reversed" ? "Original receipt (reversed)" : "Receipt"}
          </a>
        )}
      </div>
      {s.actor.role === "owner" && !booking.financialClosed &&
        payment.status === "Pending verification" && (
          <div className="payment-review">
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Reason required for rejection"
            />
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                run("payment-decision", {
                  paymentId: payment._id,
                  version: payment.version,
                  decision: "Verified",
                  reason,
                }, false)
              }
            >
              <Check /> Verify
            </button>
            <button
              className="button secondary"
              disabled={busy || !reason.trim()}
              onClick={() =>
                run("payment-decision", {
                  paymentId: payment._id,
                  version: payment.version,
                  decision: "Rejected",
                  reason,
                }, false)
              }
            >
              <X /> Reject
            </button>
          </div>
        )}
      {s.actor.role === "owner" && !booking.financialClosed && payment.status === "Verified" && (
        <details className="payment-reverse">
          <summary>Reverse verified payment</summary>
          <label className="field">Reason for reversal
            <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="At least 3 characters" />
          </label>
          <p className="form-help">A reversal corrects this payment record. To send money back, use Refunds.</p>
          <button
            disabled={busy || reason.trim().length < 3}
            onClick={() =>
              run("payment-reverse", {
                paymentId: payment._id,
                version: payment.version,
                reason,
              }, false)
            }
          >
            {busy ? "Saving…" : "Record reversal"}
          </button>
        </details>
      )}
      {payment.status === "Reversed" && payment.reversalReason && <small>Reversal reason: {payment.reversalReason}</small>}
      {payment.status === "Rejected" && (
        <p className="rejection-note">{payment.verificationReason}</p>
      )}
      {payment.status === "Verified" && booking.unappliedCreditMinor > 0 && (
        <small>Booking has unapplied credit requiring Owner review.</small>
      )}
    </article>
  );
}

function AdvanceAmend({ booking, busy, submit }: any) {
  const [amount, setAmount] = useState(
    String(booking.requiredAdvanceMinor / 100),
  );
  const [reason, setReason] = useState("");
  return (
    <form
      className="inline-action"
      onSubmit={(event) => {
        event.preventDefault();
        submit({
          bookingId: booking._id,
          version: booking.version,
          amount,
          reason,
        });
      }}
    >
      <input
        type="number"
        aria-label="Required advance amount"
        min="0"
        step="0.01"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <input
        value={reason}
        aria-label="Reason for advance amount"
        onChange={(event) => setReason(event.target.value)}
        placeholder="Why terms changed"
      />
      <button
        className="button secondary"
        disabled={busy || reason.trim().length < 3}
      >
        Save advance
      </button>
    </form>
  );
}

function Operations({ s, booking, busy, run }: any) {
  const coordinators=s.staff.filter((person:Row)=>person.status==="active"&&(person.role==="owner"||(person.role==="sales"&&person._id===booking.salesAssigneeId)));
  const [coordinatorId,setCoordinatorId]=useState(()=>coordinators.some((person:Row)=>person._id===booking.salesAssigneeId)?booking.salesAssigneeId:coordinators[0]?._id||"");
  const [reason,setReason]=useState("");
  if(booking.status==="Trip completed")return <div className="booking-empty"><ClipboardCheck/><b>Trip completed</b><p>{booking.tripCompletionNote||"The trip is recorded as complete."}</p>{booking.operationsReleased&&<Link className="button secondary" href={`/operations/${encodeURIComponent(booking._id)}`}>View trip details</Link>}</div>;
  if(booking.status==="Cancellation pending refund")return <div className="booking-empty"><ClipboardCheck/><b>Cancellation pending refund</b><p>Trip work has stopped. Open Refunds to finish the cancellation.</p></div>;
  if(booking.status==="Cancelled")return <div className="booking-empty"><ClipboardCheck/><b>Trip cancelled</b><p>Check Booking changes for cancellation details.</p></div>;
  if(booking.operationsReleased)return <div className="operations-board"><div className="release-banner"><Check/><div><b>{booking.operationsCoordinatorName?`Coordinated by ${booking.operationsCoordinatorName}`:"Trip coordination started"}</b><p>Trip details come from the accepted quotation. Update the package through a quotation revision.</p></div></div><Link className="button primary" href={`/operations/${encodeURIComponent(booking._id)}`}>Open trip details</Link></div>;
  if(s.actor.role!=="owner")return <div className="booking-empty"><ClipboardCheck/><b>Coordinator not chosen yet</b><p>The Owner will choose the Owner or Sales lead to coordinate this trip.</p></div>;
  const advanceMet=booking.verifiedPaidMinor-Number(booking.refundedMinor||0)>=booking.requiredAdvanceMinor&&(booking.requiredAdvanceMinor>0||booking.pricedPackage===true||booking.optionalAdvance===true);
  const requiresOverride=booking.paymentTracking!==false&&!advanceMet;
  return <form className="release-form" onSubmit={event=>{event.preventDefault();run("booking-release",{bookingId:booking._id,version:booking.version,coordinationMode:"direct",simpleCoordination:true,coordinatorId,operationsAssigneeIds:[],overrideReason:reason});}}>
   <h3>Trip handoff</h3>
   <p>Assign the Owner or Sales lead when someone is ready to coordinate. This adds the booking to Trip coordination and creates a review task. You can view the itinerary and prepare the voucher here before assigning someone.</p>
   <label className="field"><span>Trip coordinator</span><select value={coordinatorId} onChange={event=>setCoordinatorId(event.target.value)}><option value="">Choose Owner or Sales lead</option>{coordinators.map((person:Row)=><option key={person._id} value={person._id}>{person.name} · {person.role==="owner"?"Owner":"Sales"}</option>)}</select></label>
   {requiresOverride&&<div className="warning-box"><p>Review the advance before starting, or record the Owner’s reason for starting now.</p><Field label="Owner reason" value={reason} set={setReason} area required/></div>}
   <button className="button primary" disabled={busy||!coordinators.some((person:Row)=>person._id===coordinatorId)||(requiresOverride&&reason.trim().length<3)}><ClipboardCheck/>Assign coordinator and start</button>
  </form>;
}

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="modal-wrap">
      <button className="modal-scrim" onClick={close} />
      <section className="quote-modal booking-modal">
        <header>
          <div>
            <p className="eyebrow">Booking</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close booking" onClick={close}>
            <X />
          </button>
        </header>
        <div className="quote-modal-body">{children}</div>
      </section>
    </div>
  );
}
function Field({
  label,
  value,
  set,
  area = false,
  span = false,
  ...props
}: any) {
  return (
    <label className={span ? "field span" : "field"}>
      <span>{label}</span>
      {area ? (
        <textarea
          value={value ?? ""}
          onChange={(event) => set(event.target.value)}
          {...props}
        />
      ) : (
        <input
          value={value ?? ""}
          onChange={(event) => set(event.target.value)}
          step={props.type === "number" ? "any" : undefined}
          {...props}
        />
      )}
    </label>
  );
}
function Select({ label, value, set, options }: any) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => set(event.target.value)}>
        {options.map((option: string) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
function Foot({ busy, text }: { busy: boolean; text: string }) {
  return (
    <div className="form-foot span">
      <span>Changes remain in the booking activity history.</span>
      <button className="button primary" disabled={busy}>
        {busy ? "Saving…" : text} <ArrowRight />
      </button>
    </div>
  );
}
