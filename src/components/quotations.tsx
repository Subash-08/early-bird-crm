"use client";
import { earlyBirdQuoteBrand as quoteBrand } from "@/lib/quote-branding";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RecordTitle } from "./record-title";
import { quoteStatusLabel } from "@/lib/quote-status-label";
import { confirmDiscardEdits, useUnsavedEdits } from "./unsaved-edits";
import dynamic from "next/dynamic";
import { quoteTextDocument, quoteTextRuns } from "@/lib/quote-rich-text";

const QuoteInlineEditor = dynamic(() => import("./quote-inline-editor"), { ssr: false });
import { indiaInput, indiaIso, shortIndiaTime } from "@/lib/workspace-time";
import { displayMinor, agreedPriceOptions, suggestedQuoteServices, hasPackageWork, starterQuoteTerms, quoteApprovalIssues, quoteContentSchema, quoteOptionPrice } from "@/lib/quote-domain";
import { quoteGstLabel } from "@/lib/quote-invoice";
import { packageReference } from "@/lib/package-reference";
import { packageDocument } from "@/lib/package-document";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCheck2,
  FileClock,
  FilePenLine,
  FileText,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";

type Row = Record<string, any> & { _id: string; version: number };
function openQuotation(id: string) {
  if (!confirmDiscardEdits()) return;
  window.history.pushState(null, "", `/quotations/${encodeURIComponent(id)}`);
  window.scrollTo(0, 0);
}
const services = [
  "Accommodation",
  "Car / transfer",
  "Flight coordination",
  "Train coordination",
  "Bus coordination",
  "Ferry / boat",
  "Activities",
  "Visa / permit assistance",
  "Other",
];
const uid = () => crypto.randomUUID();
const local = indiaInput;
const iso = indiaIso;
async function api(action: string, data: any = {}, more: any = {}) {
  const r = await fetch("/api/crm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, data, ...more }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Request failed");
  return j.result;
}
function defaultContent() {
  return {
    title: "",
    summary: "",
    destinations: "",
    dateScope: "Indicative",
    startDate: "",
    endDate: "",
    dateLabel: "",
    adults: 2,
    childrenAges: "",
    infants: 0,
    services: [],
    itinerary: [],
    stays: [],
    transport: [],
    options: [],
    optionalExtras: [],
    inclusions: [],
    exclusions: [],
    currency: "INR",
    advanceAmount: "0",
    advanceDue: "",
    balanceTerms: "",
    validUntil: "",
    cancellationTerms: "",
    customerNotes: "",
    internalNotes: "",
  };
}



function packageDate(value?: string) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date)
    : value;
}

export function Quotations({
  s,
  q,
  reload,
  fail,
}: {
  s: any;
  q: string;
  reload: () => Promise<void>;
  fail: (x: string) => void;
}) {
  const [request, setRequest] = useState(false),
    [busy, setBusy] = useState(false);
  const customers = Object.fromEntries(s.customers.map((x: Row) => [x._id, x]));
  const summary=s.listSummary;
  const rows = s.scope === "quotations" ? s.quotes : s.quotes.filter((x: Row) =>
    [x.quoteNumber, x.content?.title, customers[x.customerId]?.name, x.status]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  async function run(fn: () => Promise<any>) {
    setBusy(true);
    try {
      const id = await fn();
      if (typeof id === "string") openQuotation(id);
      else await reload();
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="quote-hero">
        <div>
          <p className="eyebrow">Customer proposals</p>
          <h2>From requirements to one approved version.</h2>
          <p>
            The enquiry team prepares drafts. The Owner approves, and Sales shares the approved PDF and
            records the customer decision.
          </p>
        </div>
        <button className="button light" onClick={() => setRequest(true)}>
          <Plus /> Request quotation
        </button>
      </div>
      {summary&&<><p className="form-help">Summary for all matching quotations.</p><div className="quote-metrics">
        <SmallMetric label="Drafts and requests" value={summary.preparing}/>
        <SmallMetric label="Needs details or changes" value={summary.needsChanges}/>
        <SmallMetric label="Ready to send" value={summary.readyToSend}/>
        <SmallMetric label="Accepted, no booking" value={summary.readyToBook}/>
      </div></>}
      <section className="panel table-panel">
        <div className="quote-table">
          <div className="quote-row quote-head">
            <span>Quotation and customer</span>
            <span>Status</span>
            <span>PDF</span>
            <span>Valid until</span>
            <span />
          </div>
          {rows.map((r: Row) => (
            <button
              className="quote-row"
              key={r._id}
              onClick={() => openQuotation(r._id)}
            >
              <span>
                <b><RecordTitle reference={r.quoteNumber} name={customers[r.customerId]?.name} /></b>
                <small>
                  Version {r.quoteVersion} · {r.content?.title}
                </small>
              </span>
              <span>
                <Status value={r.status} />
              </span>
              <span>
                <Status value={r.pdfStatus} />
              </span>
              <span>
                {packageDate(r.snapshot?.content?.validUntil || r.content?.validUntil) || "Not set"}
              </span>
              <ArrowRight />
            </button>
          ))}
          {!rows.length && <Empty />}
        </div>
      </section>
      {request && (
        <RequestQuote
          s={s}
          close={() => setRequest(false)}
          busy={busy}
          submit={async (data: any) => {
            if (await run(() => api("quote-request", data)))
              setRequest(false);
          }}
        />
      )}{" "}
    </>
  );
}
function SmallMetric({ label, value }: { label: string; value: number }) {
  return (
    <article>
      <span>{label}</span>
      <b>{value}</b>
    </article>
  );
}
function Empty() {
  return (
    <div className="quote-empty">
      <FileText />
      <b>No quotations found</b>
      <p>Request a quotation from a completed enquiry.</p>
    </div>
  );
}
function Status({ value }: { value: string }) {
  return (
    <span
      className={`badge ${String(value).toLowerCase().replaceAll(" ", "-")}`}
    >
      {quoteStatusLabel(value)}
    </span>
  );
}

function RequestQuote({ s, close, busy, submit }: any) {
  const active = new Set(
    s.quotes
      .filter(
        (x: Row) => !["Rejected", "Expired", "Superseded"].includes(x.status),
      )
      .map((x: Row) => x.enquiryId),
  );
  const eligible = s.enquiries.filter(
    (x: Row) =>
      !active.has(x._id) &&
      !x.reviewNeeded &&
      !["Lost", "Won"].includes(x.stage),
  );
  const [data, setData] = useState({
    enquiryId: eligible[0]?._id || "",
    requestNote: "",
    requestedDueAt: local(
      new Date(new Date().getTime() + 24 * 3600000).toISOString(),
    ),
  });
  return (
    <Modal title="Request quotation" close={close}>
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          submit({ ...data, requestedDueAt: iso(data.requestedDueAt) });
        }}
      >
        <Select
          label="Enquiry"
          value={data.enquiryId}
          set={(v: string) => setData({ ...data, enquiryId: v })}
          options={eligible.map((x: Row) => [
            x._id,
            `${s.customers.find((c: Row) => c._id === x.customerId)?.name || "Customer"} - ${x.destination || x.travelPreference}`,
          ])}
        />
        <Field
          label="Owner due date"
          type="datetime-local"
          value={data.requestedDueAt}
          set={(v: string) => setData({ ...data, requestedDueAt: v })}
        />
        <Field
          label="Request note"
          value={data.requestNote}
          set={(v: string) => setData({ ...data, requestNote: v })}
          area
          span
          placeholder="What should the owner consider?"
        />
        <div className="info-note span">
          <AlertCircle />
          The CRM checks dates, travellers and service-specific details before
          creating the request.
        </div>
        <Foot busy={busy} text="Send request" disabled={!data.enquiryId} />
      </form>
    </Modal>
  );
}

export function LinkedQuote({ quoteId, actor }: {
  quoteId: string; actor: { id: string; role: string };
}) {
  const [details, setDetails] = useState<{ quote: Row; customer: Row | null; enquiry: Row | null; quoteTemplates: Row[]; booking: Row | null } | null>(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<{ kind: "error" | "success"; message: string } | null>(null);
  useEffect(() => {
    let active = true;
    fetch(`/api/crm?resource=enquiry-quote&id=${encodeURIComponent(quoteId)}`, { cache: "no-store" }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not open the quote.");
      if (active) { setDetails(body); setLoadError(""); setBusy(false); }
    }).catch((reason) => {
      if (active) {
        setDetails(null);
        setLoadError(reason.message || "Could not open the quote.");
        setBusy(false);
      }
    });
    return () => { active = false; };
  }, [quoteId, revision]);
  const current = details?.quote._id === quoteId ? details : null;
  return <section className="panel enquiry-page-frame quotation-page-frame">
    <header className="panel-head">
      <div><p>Quotation workspace</p><h2>{current
        ? <RecordTitle reference={current.quote.quoteNumber} name={current.customer?.name || current.quote.snapshot?.customer?.name} />
        : "Quotation"}</h2>{current && <p>Version {current.quote.quoteVersion}</p>}</div>
      <button type="button" className="button secondary" onClick={() => {
        if (!confirmDiscardEdits()) return;
        window.history.pushState(null, "", "/quotations");
        window.scrollTo(0, 0);
      }}><ArrowLeft /> Back to quotations</button>
    </header>
    {toast && <div className={'toast quote-toast ' + toast.kind}>
      <span role={toast.kind === "error" ? "alert" : "status"}>{toast.message}</span>
      <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button>
    </div>}
    {!current ? <p role={loadError ? "alert" : "status"}>{loadError || "Loading quotation…"}</p> :
      <QuoteDetail key={`${current.quote._id}:${current.quote.version}`} s={{ actor, quoteTemplates: current.quoteTemplates }}
        q={current.quote} customer={current.customer} enquiry={current.enquiry} booking={current.booking} busy={busy}
        run={async (action: () => Promise<unknown>, destination?: "quotation" | "booking", successMessage?: string) => {
          if (busy) return false;
          setBusy(true);
          setToast(null);
          try {
            const result = await action();
            if (destination === "quotation" && typeof result === "string") openQuotation(result);
            else if (destination === "booking" && typeof result === "string") {
              window.history.pushState(null, "", `/bookings/${encodeURIComponent(result)}`);
              window.scrollTo(0, 0);
            } else {
              if (result && typeof result === "object" && "bookingError" in result) {
                setToast({ kind: "error", message: String(result.bookingError) });
              } else if (successMessage) {
                setToast({ kind: "success", message: successMessage });
              }
              setRevision((value) => value + 1);
            }
            return true;
          } catch (reason) {
            setToast({ kind: "error", message: reason instanceof Error ? reason.message : "Could not update the quotation." });
            setBusy(false);
            return false;
          }
        }} />}
  </section>;
}

export function PackageTemplates({ actor }: { actor: { role: string } }) {
  const [list, setList] = useState<{ templates: Row[]; hasMore: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState<{ row?: Row; name: string; active: boolean; content: any } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ resource: "package-templates", page: String(page), q: query });
    fetch(`/api/crm?${params}`, { cache: "no-store" }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not load package templates.");
      if (active) setList(body);
    }).catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [page, query, revision]);
  async function open(row?: Row) {
    setError(""); setNotice("");
    if (!row) {
      setEditor({ name: "", active: true, content: { ...defaultContent(), adults: 0 } });
      window.scrollTo(0, 0);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/crm?resource=package-templates&id=${encodeURIComponent(row._id)}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not open the template.");
      const template = body.template;
      setEditor({ row: template, name: template.name, active: template.active,
        content: { ...defaultContent(), ...template.content, destinations: template.content?.destinations || template.destination || "" } });
      window.scrollTo(0, 0);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open the template.");
    } finally { setBusy(false); }
  }
  async function save() {
    if (!editor || busy) return;
    if (editor.name.trim().length < 2) { setError("Enter a template name with at least two characters."); return; }
    setBusy(true); setError("");
    try {
      await api("quote-template", {
        id: editor.row?._id, version: editor.row?.version, name: editor.name,
        destination: editor.content.destinations, active: editor.active, content: editor.content,
      });
      setNotice(editor.row ? "Package template updated." : "Package template created.");
      setList(null); setRevision((value) => value + 1); setEditor(null);
      window.scrollTo(0, 0);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the package template.");
    } finally { setBusy(false); }
  }
  return <section className="panel enquiry-page-frame quotation-page-frame">
    <header className="panel-head">
      <div><h2>{editor ? (editor.row ? "Edit package template" : "New package template") : "Package templates"}</h2>
        <p>Reuse itinerary, stays, transport and pricing in new quotations.</p></div>
      <button className={editor ? "button secondary" : "button primary"} disabled={busy} onClick={() => {
        if (editor) { setEditor(null); setError(""); } else void open();
      }}>{editor ? <><ArrowLeft /> Back to templates</> : <><Plus /> New template</>}</button>
    </header>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {editor ? <>
      <div className="form-grid">
        <Field label="Template name" value={editor.name} maxLength={160} set={(name: string) => setEditor({ ...editor, name })} placeholder="Kerala honeymoon · 5 days" />
        <label className="check"><input type="checkbox" checked={editor.active} onChange={(event) => setEditor({ ...editor, active: event.target.checked })} /> Available in quotations</label>
      </div>
      <QuoteEditor templateMode q={{ status: "Template" }} s={{ actor }}
        content={editor.content} setContent={(content: any) => setEditor({ ...editor, content })}
        busy={busy} save={save} />
    </> : <>
      <form className="package-template-search" onSubmit={(event) => {
        event.preventDefault();
        if (page === 1 && query === search.trim()) return;
        setError(""); setPage(1); setQuery(search.trim()); setList(null);
      }}>
        <label className="field">Search templates<input value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} placeholder="Name or destination" /></label>
        <button className="button secondary">Search</button>
      </form>
      {!list ? (!error && <p role="status"><RefreshCw className="spin" /> Loading templates…</p>) : <>
        {!list.templates.length && <p>No package templates found.</p>}
        <ul className="package-template-list">
          {list.templates.map((row) => <li key={row._id}>
            <div><b>{row.name}</b><small>{row.destination || "Any destination"}</small></div>
            <Status value={row.active ? "Active" : "Inactive"} />
            <button className="button secondary" disabled={busy} onClick={() => void open(row)} aria-label={`Edit ${row.name}`}>Edit <ArrowRight /></button>
          </li>)}
        </ul>
        {(page > 1 || list.hasMore) && <div className="quote-actions">
          <button className="button secondary" disabled={page === 1 || busy} onClick={() => { setList(null); setPage(page - 1); }}>Previous</button>
          <span>Page {page}</span>
          <button className="button secondary" disabled={!list.hasMore || busy} onClick={() => { setList(null); setPage(page + 1); }}>Next</button>
        </div>}
      </>}
    </>}
  </section>;
}

function QuoteDetail({ s, q, customer, enquiry, booking, busy, run }: any) {
  const paused = q.revisionPaused === true;
  const editable =
    !paused && s.actor.role !== "operations" &&
    ["Requested", "Needs information", "Draft"].includes(q.status);
  const canShare = !paused && (s.actor.role === "owner" || q.assigneeId === s.actor.id);
  const canPrepareRevision = !paused && ["owner","sales"].includes(s.actor.role);
  const [content, setContent] = useState<any>({
    ...defaultContent(),
    ...q.content,
  });
  const [panel, setPanel] = useState<
    "editor" | "preview" | "share" | "decision" | "return" | "revise"
  >(editable ? "editor" : "preview");
  const canRecordAcceptance = agreedPriceOptions(q.snapshot?.content).length > 0;
  const [decisionType, setDecisionType] = useState("Accepted");
  const [downloadClicked, setDownloadClicked] = useState(false);
  const readyToShare = canShare && q.pdfStatus === "Ready" && ["Approved", "Sent", "On hold"].includes(q.status);
  const isPrevious = q.status === "Superseded";
  const openAction = (next: "share" | "decision" | "revise" | "return") => {
    setPanel(next);
    window.requestAnimationFrame(() => {
      document.getElementById("quotation-action-form")?.focus();
    });
  };
  const [template, setTemplate] = useState("");
  const dirty = JSON.stringify(content) !== JSON.stringify({ ...defaultContent(), ...q.content });
  useUnsavedEdits(editable && dirty);
  const save = () => run(
    () => api("quote-save", content, { id: q._id, version: q.version }),
    undefined,
    "Quotation draft saved.",
  );
  const action = (name: string, data: any) =>
    run(() => api(name, data), name === "quote-revise" ? "quotation" : name === "booking-create" ? "booking" : undefined);
  const recordReply = (data: any) => {
    if (data.decision !== "Accepted") return action("quote-decision", data);
    return run(async () => {
      await api("quote-decision", data);
      try {
        return await api("booking-create", { quoteId: q._id });
      } catch {
        return { bookingError: "Customer acceptance was saved. Select Create booking to try again." };
      }
    }, "booking");
  };
  return (
    <>
      {q.revisionReason && <div className="info-note"><div><b>What changed</b><p>{q.revisionReason}</p>
        {!!q.changedSections?.length && <p>{q.changedSections.join(" · ")}</p>}
        {q.createdFromId && <Link href={`/quotations/${encodeURIComponent(q.createdFromId)}`}>View previous version</Link>}</div></div>}
      {paused && <div className="warning-box" role="status">
        <b>Quotation revision paused</b>
        <p>Restore the booking before editing or sharing this revision.</p>
      </div>}
      <div className="quote-detail-head">
        <div>
          <Status value={q.status} /> <Status value={q.pdfStatus} />
          <p>
            {content.destinations || enquiry?.destination}
          </p>
        </div>
        <div className="quote-tabs">
          <button
            className={panel === "preview" ? "active" : ""}
            onClick={() => setPanel("preview")}
          >
            <FileText /> Preview
          </button>
          {editable && (
            <button
              className={panel === "editor" ? "active" : ""}
              onClick={() => setPanel("editor")}
            >
              <FilePenLine /> Edit
            </button>
          )}
        </div>
      </div>
      {isPrevious && <section className="quote-next-step" aria-label="Previous version">
        <div><b>Previous version</b><p>Keep this copy for reference. Open the replacement to continue.</p></div>
        {q.supersededBy && <Link className="button secondary" href={`/quotations/${encodeURIComponent(q.supersededBy)}`}>
          Open replacement <ArrowRight />
        </Link>}
      </section>}
      {q.status === "Accepted" && <section className="quote-next-step" aria-label="Trip status">
        <div><b>{booking ? `${booking.bookingNumber} · ${booking.status}` : "Customer accepted"}</b>
          <p>{q.amendmentRequested ? "A package change is in progress." :
            booking?.invoice ? "The invoice has been issued." :
            booking?.status === "Trip completed" ? "The trip is complete. Open the booking to see invoice details." :
            booking ? "Open the booking to continue. The Owner manages the invoice there." :
            "Create the booking from this accepted quotation. The Owner can review the invoice draft in Bookings."}</p>
        </div>
        {booking ? <div className="quote-actions">
          {booking.canOpen && <Link className="button primary" href={`/bookings/${encodeURIComponent(booking._id)}`}>Open booking <ArrowRight /></Link>}
          {booking.invoice?.documentId && <a className="button secondary" href={`/api/documents/finance/${encodeURIComponent(booking.invoice.documentId)}`} download><Download /> Download invoice</a>}
          {canShare && (booking.invoice || booking.requiresBookingChange) && <Link className="button secondary" href={`/settlements/${encodeURIComponent(booking._id)}`}>Booking changes</Link>}
        </div> :
          canShare && !q.amendmentRequested && <button className="button primary" disabled={busy} onClick={() => action("booking-create", { quoteId: q._id })}>Create booking <ArrowRight /></button>}
        {!paused && q.amendmentRequested && s.actor.role === "owner" && <button className="button secondary" disabled={busy} onClick={() => {
          if (window.confirm("Withdraw later versions and keep this accepted package?")) action("quote-keep-accepted", {quoteId:q._id, version:q.version});
        }}>Keep agreed package</button>}
      </section>}
      {(q.status === "Changes requested" || q.customerDecision === "Changes requested") && <div className="info-note">
        <div><b>Customer requested changes</b><p>{q.decisionReason}</p>{q.decisionReference && <p>Reference · {q.decisionReference}</p>}</div>
      </div>}
      {!paused && q.status === "Draft" && q.reviewRequestedAt && <p role="status">{q.reviewSubmittedVersion === q.version ? "Sent to Owner for review. Only the Owner can approve this version." : "Draft changed since the last review request. Save and send it for review again."}</p>}
      {!paused && q.status === "Needs information" && (
        <div className="warning-box">
          <b>Owner needs more information</b>
          <p>{q.missingInformation}</p>
        </div>
      )}
      {!paused && (readyToShare || q.status === "Rejected" || q.status === "Changes requested" ||
        q.status === "Expired" || q.pdfStatus === "Failed") && !isPrevious && <section className="quote-next-step" aria-label="Next step">
        <div>
          <b>{["Sent", "On hold"].includes(q.status) ? "Waiting for the customer" : q.status === "Rejected" ? "Customer declined" :
            q.status === "Changes requested" ? "Prepare a revised quotation" : q.status === "Expired" ? "Quotation expired" :
            q.pdfStatus === "Failed" ? "PDF could not be created" : "Ready to send"}</b>
          <p>{["Sent", "On hold"].includes(q.status) ? (canRecordAcceptance ? "Record the customer’s reply when it arrives." : "You can record changes or a decline. Send a priced version before recording acceptance.") :
            q.status === "Rejected" ? "You or the Owner can create a new version if the customer wants another offer." :
            q.status === "Changes requested" ? "You or the Owner can prepare a new version. The Owner approves it before sharing." :
            q.status === "Expired" ? "Create and send a new version before recording acceptance." :
            q.pdfStatus === "Failed" ? "The Owner can retry the PDF." :
            downloadClicked ? "After sending the PDF to the customer, select Mark as sent." :
            "Download the PDF, send it to the customer, then mark this version as sent."}</p>
          {["Sent", "On hold"].includes(q.status) && q.lastSharedAt && <p><small>Last sent {shortIndiaTime(q.lastSharedAt)} IST</small></p>}
          {q.status === "Rejected" && q.decisionReason && <p>{q.decisionReason}</p>}
        </div>
        <div className="quote-actions">
          {q.status === "Approved" && readyToShare && <>
            <a className="button secondary" href={`/api/documents/quote/${encodeURIComponent(q._id)}`} download onClick={() => setDownloadClicked(true)}><Download /> Download quotation PDF</a>
            <button type="button" className="button primary" disabled={busy} onClick={() => openAction("share")}><Send /> Mark as sent</button>
          </>}
          {["Sent", "On hold"].includes(q.status) && readyToShare && <>
            {canRecordAcceptance && <button type="button" className="button primary" disabled={busy} onClick={() => { setDecisionType("Accepted"); openAction("decision"); }}><Check /> Customer accepted</button>}
            <button type="button" className={`button ${canRecordAcceptance ? "secondary" : "primary"}`} disabled={busy} onClick={() => { setDecisionType("Changes requested"); openAction("decision"); }}><FilePenLine /> Customer wants changes</button>
            <button type="button" className="button secondary" disabled={busy} onClick={() => { setDecisionType("On hold"); openAction("decision"); }}>Customer needs time</button>
            <button type="button" className="button secondary" disabled={busy} onClick={() => { setDecisionType("Rejected"); openAction("decision"); }}>Customer declined</button>
          </>}
          {s.actor.role === "owner" && q.pdfStatus === "Failed" && <button type="button" className="button secondary" disabled={busy} onClick={() => action("quote-pdf-retry", { quoteId: q._id })}><RefreshCw /> Retry PDF</button>}
          {canPrepareRevision && ["Rejected", "Changes requested", "Expired"].includes(q.status) &&
            <button type="button" className="button primary" disabled={busy} onClick={() => openAction("revise")}><Copy /> Create revised quote</button>}
        </div>
      </section>}
      <div className="quote-actions quote-secondary-actions">
        {!paused && s.actor.role === "owner" && ["Requested", "Draft"].includes(q.status) &&
          <button type="button" className="button secondary" disabled={busy} onClick={() => openAction("return")}>Ask for more information</button>}
        {canShare && q.status === "Needs information" && <ResubmitButton q={q} busy={busy} run={run} />}
        {canShare && q.pdfStatus === "Ready" && q.status !== "Approved" &&
          <a className="button secondary" href={`/api/documents/quote/${encodeURIComponent(q._id)}`} download><Download /> {isPrevious ? "Download previous PDF" : "Download quotation PDF"}</a>}
        {canShare && q.pdfStatus === "Ready" && !q.snapshot?.pricedPackage &&
          <a className="button secondary" href={`/api/documents/quote/${encodeURIComponent(q._id)}/package`} download><Download /> Download detailed package</a>}
        {readyToShare && ["Sent", "On hold"].includes(q.status) && <button type="button" className="button secondary" disabled={busy} onClick={() => openAction("share")}><Send /> Record a resend</button>}
        {canPrepareRevision && (!booking || booking.canRevisePackage) && !q.amendmentRequested &&
          ["Approved", "Sent", "On hold", "Accepted"].includes(q.status) &&
          <button type="button" className="button secondary" disabled={busy} onClick={() => openAction("revise")}><Copy /> Create revised quote</button>}
      </div>
      {!paused && ["share", "decision", "return", "revise"].includes(panel) && <div id="quotation-action-form" className="quote-reply-panel" tabIndex={-1}>
        <button type="button" className="button secondary" disabled={busy} onClick={() => setPanel(editable ? "editor" : "preview")}>Cancel</button>
        {panel === "share" && <Share q={q} busy={busy} submit={(data: any) => action("quote-share", data)} />}
        {panel === "decision" && <Decision key={decisionType} q={q} busy={busy} initialDecision={decisionType}
          submit={recordReply} />}
        {panel === "return" && <ReturnInfo q={q} busy={busy} submit={(data: any) => action("quote-return", data)} />}
        {panel === "revise" && <Revise q={q} busy={busy} submit={(data: any) => action("quote-revise", data)} />}
      </div>}
      {panel === "editor" && editable && (
        <QuoteEditor
          s={s}
          q={q}
          documentCustomer={customer?.name}
          enquiry={enquiry}
          content={content}
          setContent={setContent}
          template={template}
          setTemplate={setTemplate}
          busy={busy}
          save={save}
          action={action}
          dirty={dirty}
        />
      )}{" "}
      {(panel === "preview" || paused) && (
        <QuotePreview
          q={q}
          proofUrl={editable && !dirty ? `/api/documents/quote/${encodeURIComponent(q._id)}?preview=1` : undefined}
          content={q.snapshot?.content || content}
          customer={customer?.name || q.snapshot?.customer?.name}
          editSection={editable ? (section: string) => {
            setPanel("editor");
            window.setTimeout(() => {
              const target = document.getElementById(`quote-document-${section}`) || document.getElementById(`quote-${section}`);
              const settings = target?.closest("details");
              if (settings) settings.open = true;
              target?.scrollIntoView({ block: "start" });
            }, 0);
          } : undefined}
        />
      )}{" "}

    </>
  );
}

function QuoteEditor({
  s,
  q,
  documentCustomer,
  enquiry,
  content,
  setContent,
  template,
  setTemplate,
  busy,
  save,
  action,
  dirty = false,
  templateMode = false,
}: any) {
  const [templateName, setTemplateName] = useState("");
  const selectedTemplate = s.quoteTemplates?.find((item: Row) => item._id === template && item.active);
  const templateDestination = String(selectedTemplate?.destination || "").trim();
  const savedDestination = String(q.content?.destinations || "").trim();
  const changesDestination = Boolean(savedDestination && templateDestination &&
    savedDestination.toLowerCase() !== templateDestination.toLowerCase());
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState("");
  const [setupOpen, setSetupOpen] = useState(!content.itinerary.length && !content.stays.length && !content.transport.length);
  const [setup, setSetup] = useState({
    days: String(content.tripDays ?? (content.itinerary.length || "")),
    nights: String(content.tripNights ?? ""),
    stays: String(content.stays.length || ""),
    transfers: String(content.transport.length || ""),
    activities: content.services.includes("Activities"),
  });
  const [setupError, setSetupError] = useState("");

  async function uploadCover(file: File) {
    setCoverError("");
    setUploadingCover(true);
    try {
      if (file.size > 20_000_000) throw new Error("Choose an image under 20 MB.");
      const decoded = await createImageBitmap(file).catch(() => {
        throw new Error("This photo format could not be opened. Try a JPEG or PNG.");
      });
      const canvas = document.createElement("canvas");
      try {
        const scale = Math.min(1, 1600 / Math.max(decoded.width, decoded.height));
        canvas.width = Math.max(1, Math.round(decoded.width * scale));
        canvas.height = Math.max(1, Math.round(decoded.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("This device could not prepare the photo.");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(decoded, 0, 0, canvas.width, canvas.height);
      } finally {
        decoded.close();
      }
      const photo = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.80));
      if (!photo) throw new Error("This device could not prepare the photo.");
      const form = new FormData();
      form.set("photo", photo, "cover.jpg");
      const response = await fetch(coverUrl(q._id), { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload the cover.");
      setContent((current: any) => ({ ...current, coverId: result.coverId }));
    } catch (error) {
      setCoverError(error instanceof Error ? error.message : "Could not upload the cover.");
    } finally {
      setUploadingCover(false);
    }
  }
  const canApprove = !templateMode && s.actor.role === "owner" && q.status === "Draft";
  const parsed = canApprove ? quoteContentSchema.safeParse(content) : null;
  const multiplePrices = content.options.length > 1;
  const readiness = parsed?.success ? quoteApprovalIssues(parsed.data) : [];
  const suggestedServices = suggestedQuoteServices(enquiry?.services);
  const enquiryDetails = [
    ["Requested services", enquiry?.services],
    ["Who arranges it", enquiry?.serviceResponsibility],
    ["Hotel preference", enquiry?.hotelPreference],
    ["Rooms", enquiry?.rooms],
    ["Pickup", enquiry?.pickup],
    ["Drop-off", enquiry?.dropoff],
    ["Special requests", enquiry?.specialRequirements],
  ].filter(([, value]) => value);
  const emptyDay = (day: number) => ({
    id: uid(), day, date: "", title: "", city: "", activities: "", transfers: "", stay: "", meals: "", notes: "",
  });
  const emptyStay = () => ({ id: uid(), optionId: "", city: "", property: "", checkIn: "", checkOut: "",
    roomType: "", rooms: 1, occupancy: "", mealPlan: "", extraBed: "", notes: "" });
  const emptyLeg = (index: number) => ({ id: uid(), optionId: "", mode: "Car", responsibility: "Agency arranged",
    from: index === 0 ? enquiry?.pickup || "" : "", to: index === 0 ? enquiry?.dropoff || "" : "",
    date: "", time: "", timeZone: "", provider: "", reference: "", passengers: "", details: "", chargeIncluded: true });
  const nextDay = Math.max(0, ...content.itinerary.map((day: any) => day.day)) + 1;
  const canAddDay = nextDay <= (content.tripDays || 120) && content.itinerary.length < 120;
  const confirmTemplateReplacement = hasPackageWork(content) || hasPackageWork(q.content);
  function createPackage() {
    const { days, nights, stays, transfers } = setup;
    const isCount = (value: string, min: number, max: number) =>
      /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
    if (!isCount(days, 1, 120) || !isCount(nights, 0, 365) ||
        (stays !== "" && !isCount(stays, 0, 100)) || (transfers !== "" && !isCount(transfers, 0, 100))) {
      setSetupError("Enter whole numbers for days, nights, stays and transfers. Days must be at least 1.");
      return;
    }
    const keptDays = content.itinerary.filter((day: { day: number }) => day.day <= Number(days));
    const keptStays = content.stays.slice(0, Number(stays));
    const keptTransfers = content.transport.slice(0, Number(transfers));
    const removingSections = keptDays.length !== content.itinerary.length ||
      keptStays.length !== content.stays.length || keptTransfers.length !== content.transport.length;
    if (removingSections && !window.confirm("This removes the extra days, stays or transfers and the details entered in them. Continue?")) return;
    const existingDays = new Set(keptDays.map((day: { day: number }) => day.day));
    const newDays = Array.from({ length: Number(days) }, (_, index) => index + 1)
      .filter(day => !existingDays.has(day)).map(emptyDay);
    const services = new Set(content.services);
    if (Number(stays)) services.add("Accommodation");
    if (Number(transfers) > content.transport.length) services.add("Car / transfer");
    if (setup.activities) services.add("Activities");
    setContent({
      ...content,
      tripDays: Number(days),
      tripNights: Number(nights),
      services: [...services],
      itinerary: [...keptDays, ...newDays].sort((left, right) => left.day - right.day),
      stays: [...keptStays, ...Array.from({ length: Number(stays) - keptStays.length }, emptyStay)],
      transport: [...keptTransfers, ...Array.from({ length: Number(transfers) - keptTransfers.length }, (_, index) =>
        emptyLeg(keptTransfers.length + index))],
    });
    setSetupError("");
    setSetupOpen(false);
    window.requestAnimationFrame(() => document.getElementById("quote-document-itinerary")?.scrollIntoView({ block: "start" }));
  }
  const upd = (key: string, value: any) =>
    setContent({ ...content, [key]: value });
  const add = (key: string, value: any) => upd(key, [...content[key], value]);
  const change = (key: string, index: number, field: string, value: any) =>
    upd(
      key,
      content[key].map((x: any, i: number) =>
        i === index ? { ...x, [field]: value } : x,
      ),
    );
  const remove = (key: string, index: number) =>
    upd(
      key,
      content[key].filter((_: any, i: number) => i !== index),
    );
  return (
    <div className="quote-editor">
      {canApprove && (readiness.length > 0 || multiplePrices || parsed?.success === false) && (
        <aside className="warning-box quote-approval-checklist" aria-label="Approval checklist">
          <b>Before approving this quotation</b>
          {multiplePrices && <p><a href="#quote-document-pricing">Package price</a> · Enter one total to replace the old options.</p>}
          {readiness.length > 0 ? <ul>{readiness.map((issue) => (
            <li key={issue.message}><a href={`#quote-${issue.section}`} onClick={() => {
              const settings = document.getElementById(`quote-${issue.section}`)?.closest("details");
              if (settings) settings.open = true;
            }}>{issue.message}</a></li>
          ))}</ul> : <p>{parsed?.error?.issues.map(issue => `${issue.path[0] === "coverId" ? "Cover photo" : issue.path.map(part => typeof part === "number" ? String(part + 1) : String(part)).join(" → ")}: ${issue.message}`).join(" · ") || ""}</p>}
        </aside>
      )}
      {enquiryDetails.length > 0 && <details className="editor-section quote-enquiry-summary">
        <summary>From enquiry</summary>
        <dl>{enquiryDetails.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {suggestedServices.some(service => !content.services.includes(service)) && <button type="button" className="button secondary"
          onClick={() => upd("services", [...new Set([...content.services, ...suggestedServices])])}>Use suggested services</button>}
      </details>}
      <section className="editor-section quote-package-setup">
        <div className="editor-title"><div>
          <b>Set up the package</b>
          <small>Create the editable itinerary, stay and transfer sections together.</small>
        </div>
        {!setupOpen && <button type="button" className="button secondary" onClick={() => {
          setSetup({
            days: String(content.tripDays ?? (nextDay > 1 ? nextDay - 1 : "")),
            nights: String(content.tripNights ?? ""), stays: String(content.stays.length),
            transfers: String(content.transport.length), activities: content.services.includes("Activities"),
          });
          setSetupOpen(true);
        }}>Change package structure</button>}
        </div>
        {setupOpen && <>
          <div className="form-grid">
            <Field label="Trip days (required)" type="number" min={1} max={120} value={setup.days}
              set={(value: string) => setSetup({ ...setup, days: value })} />
            <Field label="Trip nights (required)" type="number" min={0} max={365} value={setup.nights}
              set={(value: string) => setSetup({ ...setup, nights: value })} />
            <Field label="Number of stays" type="number" min={0} max={100} value={setup.stays} placeholder="0"
              set={(value: string) => setSetup({ ...setup, stays: value })} />
            <Field label="Number of transfers" type="number" min={0} max={100} value={setup.transfers} placeholder="0"
              set={(value: string) => setSetup({ ...setup, transfers: value })} />
          </div>
          <label className="check">
            <input type="checkbox" checked={setup.activities} onChange={event => setSetup({ ...setup, activities: event.target.checked })} />
            Include activities
          </label>
          {setupError && <p className="form-error" role="alert">{setupError}</p>}
          <button type="button" className="button primary" onClick={createPackage}>Create package</button>
        </>}
      </section>
      {!templateMode && <section className="editor-section">
        <div className="editor-title">
          <div>
            <b>Package templates</b>
            <small>
              Use a template as a starting point, then check dates, rates and availability. Edits stay on this quote.
            </small>
          </div>
        </div>
        <div className="template-line">
          <select
            value={template}
            aria-label="Package template"
            onChange={e => setTemplate(e.target.value)}
          >
            <option value="">Choose a template</option>
            {s.quoteTemplates
              .filter((x: Row) => x.active)
              .map((x: Row) => (
                <option key={x._id} value={x._id}>
                  {x.name}
                </option>
              ))}
          </select>
          <button
            className="button secondary"
            disabled={!selectedTemplate || busy || uploadingCover}
            onClick={() => {
              const changes = [
                changesDestination && `Change the quotation destination from ${savedDestination} to ${templateDestination}. The original enquiry will keep its destination.`,
                confirmTemplateReplacement && "Replace the current quotation's hotels, itinerary, transport, pricing and terms.",
                dirty && "Unsaved edits will be discarded. Cancel and save the draft first if you want to keep its saved trip details.",
              ].filter(Boolean);
              if (changes.length && !window.confirm(changes.join("\n\n") + "\n\nUse this template?")) return;
              void action("quote-template-apply", {
                quoteId: q._id, version: q.version, templateId: template,
                replace: confirmTemplateReplacement,
                ...(changesDestination ? { confirmDestination: templateDestination } : {}),
              });
            }}
          >
            Use template
          </button>
          {s.actor.role === "owner" && <><input
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            aria-label="New package template name"
            placeholder="e.g. Kerala honeymoon · 5 days"
          />
          <button
            className="button secondary"
            disabled={!templateName || busy}
            onClick={async () => {
              await action(
                "quote-template",
                {
                  name: templateName,
                  destination: content.destinations,
                  active: true,
                  content,
                },
              );
              setTemplateName("");
            }}
          >
            Save as template
          </button></>}
        </div>
        {changesDestination && <p className="form-help">This template is for {templateDestination}. Applying it will change the quotation destination after you confirm.</p>}
        {s.actor.role === "owner" && <small>Before saving a template, remove any customer names or private information from free-text fields.</small>}
      </section>}
      {(!setupOpen || confirmTemplateReplacement) && <QuotePreview q={q} content={content} customer={documentCustomer}
        updateContent={setContent} templateMode={templateMode}
        proofUrl={!templateMode && !dirty ? `/api/documents/quote/${encodeURIComponent(q._id)}?preview=1` : undefined} />}
      <details className="quote-advanced"><summary>Additional package settings</summary>
      {!templateMode && <section className="editor-section">
        <div className="editor-title"><div><b>Cover photo</b><small>Optional. Choose one photo from this device.</small></div></div>
        {content.coverId && <Image src={coverUrl(q._id, content.coverId)} alt="Quotation cover"
          unoptimized width={480} height={270} className="quote-cover-thumb" />}
        <label className="field">
          <span>{content.coverId ? "Replace photo" : "Choose photo"}</span>
          <input type="file" accept="image/*" disabled={busy || uploadingCover} onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void uploadCover(file);
          }} />
        </label>
        {uploadingCover && <p role="status">Uploading photo…</p>}
        {coverError && <p className="form-error" role="alert">{coverError}</p>}
        {content.coverId && <button type="button" className="button secondary" disabled={busy || uploadingCover}
          onClick={() => upd("coverId", "")}>Remove photo</button>}
      </section>}
      <section className="editor-section" id="quote-overview">
        <SectionTitle n="01" title="Package overview" />
        <div className="form-grid">
          <Field
            label={templateMode ? "Package title" : "Quotation title"}
            value={content.title}
            set={(v: string) => upd("title", v)}
            span
          />
          <Field
            label="Destination(s)"
            value={content.destinations}
            set={(v: string) => upd("destinations", v)}
          />
          {!templateMode && <><Select
            label="Travel dates (optional)"
            value={content.dateScope}
            set={(v: string) => upd("dateScope", v)}
            options={[["Indicative", "Flexible or not decided"], ["Exact", "Exact dates"]]}
          />
          {content.dateScope === "Exact" ? (
            <>
              <Field
                label="Start date"
                type="date"
                value={content.startDate}
                set={(v: string) => upd("startDate", v)}
              />
              <Field
                label="End date"
                type="date"
                value={content.endDate}
                set={(v: string) => upd("endDate", v)}
              />
            </>
          ) : (
            <Field
              label="Date preference (optional)"
              value={content.dateLabel}
              set={(v: string) => upd("dateLabel", v)}
              span
              placeholder="December 2026, flexible by two days"
            />
          )}
          <Field
            label="Adults"
            type="number"
            value={content.adults}
            set={(v: string) => upd("adults", Number(v))}
          />
          <Field
            label="Children and ages"
            value={content.childrenAges}
            set={(v: string) => upd("childrenAges", v)}
          />
          <Field
            label="Infants"
            type="number"
            value={content.infants}
            set={(v: string) => upd("infants", Number(v))}
          /></>}
          <Field
            label="Customer-facing summary"
            value={content.summary}
            set={(v: string) => upd("summary", v)}
            area
            span
          />
        </div>
        <div className="service-checks">
          {services.map((x) => (
            <label key={x}>
              <input
                type="checkbox"
                checked={content.services.includes(x)}
                onChange={(e) =>
                  upd(
                    "services",
                    e.target.checked
                      ? [...content.services, x]
                      : content.services.filter((y: string) => y !== x),
                  )
                }
              />
              <span>{x}</span>
            </label>
          ))}
        </div>
      </section>
      <section className="editor-section" id="quote-itinerary">
        <SectionTitle
          n="02"
          title="Day-wise itinerary"
          action={
            <button
              className="text-button"
              disabled={!canAddDay}
              onClick={() =>
                add("itinerary", emptyDay(nextDay))
              }
            >
              <Plus /> Add day
            </button>
          }
        />
        {content.itinerary.length > 0 && <table className="quote-day-table" aria-label="Editable day-by-day itinerary">
          <thead><tr><th>Day and place</th><th>Schedule</th><th>Programme</th><th>Stay, meals and notes</th></tr></thead>
          <tbody>{content.itinerary.map((day: any, index: number) => {
            const update = (field: string, value: string | number) => change("itinerary", index, field, value);
            return <tr key={day.id}>
              <td>
                <Field label="Day number" type="number" min={1} max={120} value={day.day} set={(v: string) => update("day", Number(v))} />
                <Field label="Place" value={day.city} set={(v: string) => update("city", v)} />
                {!templateMode && <Field label="Date (optional)" type="date" value={day.date} set={(v: string) => update("date", v)} />}
                <div className="quote-day-actions">
                  {canAddDay && <button type="button" className="text-button" onClick={() => add("itinerary", { ...day, id: uid(), date: "", day: nextDay })}>Duplicate</button>}
                  <button type="button" className="text-button" onClick={() => remove("itinerary", index)} aria-label={`Remove Day ${day.day}`}>Remove</button>
                </div>
              </td>
              <td>
                <Field label="Pickup or time window" value={day.pickupWindow} set={(v: string) => update("pickupWindow", v)} />
                <Field label="Duration" value={day.duration} set={(v: string) => update("duration", v)} />
                <Field label="Transfers" value={day.transfers} set={(v: string) => update("transfers", v)} />
              </td>
              <td>
                <Field label="Title" value={day.title} set={(v: string) => update("title", v)} />
                <Field label="Activities" area format value={day.activities} set={(v: string) => update("activities", v)} />
              </td>
              <td>
                <Field label="Stay" value={day.stay} set={(v: string) => update("stay", v)} />
                <Field label="Meals" value={day.meals} set={(v: string) => update("meals", v)} />
                <Field label="Day notes" area format value={day.notes} set={(v: string) => update("notes", v)} />
              </td>
            </tr>;
          })}</tbody>
        </table>}
        {!content.itinerary.length && (
          <MiniEmpty text="Add days only when a day-wise plan is useful. Hotel-only quotes can remain simple." />
        )}
      </section>
      <section className="editor-section" id="quote-stays">
        <SectionTitle
          n="03"
          title="Stays and rooms"
          action={
            <button
              className="text-button"
              onClick={() =>
                add("stays", emptyStay())
              }
            >
              <Plus /> Add stay
            </button>
          }
        />
        {content.stays.map((x: any, i: number) => (
          <ArrayCard
            key={x.id}
            title={x.property || `Stay ${i + 1}`}
            remove={() => remove("stays", i)}
          >
            <Field
              label="City"
              value={x.city}
              set={(v: string) => change("stays", i, "city", v)}
            />
            <Field
              label="Hotel / houseboat"
              value={x.property}
              set={(v: string) => change("stays", i, "property", v)}
            />
            {!templateMode && <><Field
              label="Check-in date (if known)"
              type="date"
              value={x.checkIn}
              set={(v: string) => change("stays", i, "checkIn", v)}
            />
            <Field
              label="Check-out date (if known)"
              type="date"
              value={x.checkOut}
              set={(v: string) => change("stays", i, "checkOut", v)}
            /></>}
            <Field label="Nights" type="number" min={0} max={365} value={x.nights}
              set={(v: string) => change("stays", i, "nights", v ? Number(v) : undefined)} />
            <Field
              label="Room category"
              value={x.roomType}
              set={(v: string) => change("stays", i, "roomType", v)}
            />
            <Field
              label="Rooms"
              type="number"
              value={x.rooms}
              set={(v: string) => change("stays", i, "rooms", Number(v))}
            />
            <Field
              label="Occupancy"
              value={x.occupancy}
              set={(v: string) => change("stays", i, "occupancy", v)}
            />
            <Field
              label="Meal plan"
              value={x.mealPlan}
              set={(v: string) => change("stays", i, "mealPlan", v)}
            />
            <Select
              label="Package option"
              value={x.optionId}
              set={(v: string) => change("stays", i, "optionId", v)}
              options={[
                ["", "All options"],
                ...content.options.map((o: any) => [o.id, o.name]),
              ]}
            />
            <Field label="Extra bed" value={x.extraBed} set={(v: string) => change("stays", i, "extraBed", v)} />
            <Field label="Stay notes, benefits and restrictions" area format value={x.notes} set={(v: string) => change("stays", i, "notes", v)} span />
          </ArrayCard>
        ))}
      </section>
      <section className="editor-section" id="quote-transport">
        <SectionTitle
          n="04"
          title="Transport and customer-held tickets"
          action={
            <button
              className="text-button"
              onClick={() =>
                add("transport", emptyLeg(content.transport.length))
              }
            >
              <Plus /> Add leg
            </button>
          }
        />
        {content.transport.map((x: any, i: number) => (
          <ArrayCard
            key={x.id}
            title={`${x.mode}: ${x.from || "?"} → ${x.to || "?"}`}
            remove={() => remove("transport", i)}
          >
            <Select
              label="Mode"
              value={x.mode}
              set={(v: string) => change("transport", i, "mode", v)}
              options={[
                "Car",
                "Flight",
                "Train",
                "Bus",
                "Ferry / boat",
                "Other",
              ]}
            />
            <Select
              label="Responsibility"
              value={x.responsibility}
              set={(v: string) => {
                change("transport", i, "responsibility", v);
                if (v === "Customer booked")
                  setContent({
                    ...content,
                    transport: content.transport.map((y: any, n: number) =>
                      n === i
                        ? { ...y, responsibility: v, chargeIncluded: false }
                        : y,
                    ),
                  });
              }}
              options={[
                "Agency arranged",
                "Customer booked",
                "Third-party arranged",
                "Not required",
              ]}
            />
            <Field
              label="From"
              value={x.from}
              set={(v: string) => change("transport", i, "from", v)}
            />
            <Field
              label="To"
              value={x.to}
              set={(v: string) => change("transport", i, "to", v)}
            />
            {!templateMode && <Field
              label="Date"
              type="date"
              value={x.date}
              set={(v: string) => change("transport", i, "date", v)}
            />}
            <Field
              label="Local time"
              value={x.time}
              set={(v: string) => change("transport", i, "time", v)}
              placeholder="09:30"
            />
            <Field
              label="Time zone"
              value={x.timeZone}
              set={(v: string) => change("transport", i, "timeZone", v)}
            />
            <Field label="Vehicle and transfer type" value={x.vehicle} placeholder="e.g. Private SUV"
              set={(v: string) => change("transport", i, "vehicle", v)} />
            <Field
              label="Provider"
              value={x.provider}
              set={(v: string) => change("transport", i, "provider", v)}
            />
            {!templateMode && <Field label="Booking reference" value={x.reference}
              set={(v: string) => change("transport", i, "reference", v)} />}
            <Field
              label="Details"
              value={x.details}
              set={(v: string) => change("transport", i, "details", v)}
              area
              span
            />
            <label className="check span">
              <input
                type="checkbox"
                checked={x.chargeIncluded}
                disabled={x.responsibility === "Customer booked"}
                onChange={(e) =>
                  change("transport", i, "chargeIncluded", e.target.checked)
                }
              />
              <span>
                <b>Included in agency package price</b>
                <small>Customer-booked services must stay unchecked.</small>
              </span>
            </label>
          </ArrayCard>
        ))}
      </section>
      <section className="editor-section" id="quote-pricing">
        <SectionTitle n="05" title="Package price settings" />
        {!templateMode && s.actor.role === "owner" && <label className="check">
          <input type="checkbox" checked={content.showPrices !== false} onChange={event => upd("showPrices", event.target.checked)} />
          <span>Show price in the customer PDF</span>
        </label>}
      </section>
      <section className="editor-section" id="quote-terms">
        <SectionTitle n="06" title="Inclusions and terms" action={
          <button type="button" className="text-button" onClick={() => setContent({
            ...content,
            inclusions: content.inclusions.length ? content.inclusions : starterQuoteTerms.inclusions,
            exclusions: content.exclusions.length ? content.exclusions : starterQuoteTerms.exclusions,
            cancellationTerms: content.cancellationTerms || starterQuoteTerms.cancellationTerms,
          })}>Fill empty terms</button>
        } />
        <p>Review and edit the starter terms to match this trip.</p>
        <div className="form-grid">
          <Field
            label="Inclusions (one per line)"
            value={content.inclusions.join("\n")}
            set={(v: string) => upd("inclusions", lines(v))}
            area
          />
          <Field
            label="Exclusions (one per line)"
            value={content.exclusions.join("\n")}
            set={(v: string) => upd("exclusions", lines(v))}
            area
          />
          <Field
            label="Currency"
            value={content.currency}
            maxLength={3}
            set={(v: string) => upd("currency", v.toUpperCase())}
          />
          {!templateMode && <Field
            label="Valid until (optional)"
            type="date"
            value={content.validUntil}
            set={(v: string) => upd("validUntil", v)}
          />}
          <Field
            label="Cancellation terms"
            format
            value={content.cancellationTerms}
            set={(v: string) => upd("cancellationTerms", v)}
            area
            span
          />
          <Field label="Vehicle and luggage conditions" area value={content.luggageNotes}
            set={(v: string) => upd("luggageNotes", v)} />
          <Field label="Fees paid locally" area value={content.localFees}
            set={(v: string) => upd("localFees", v)} />
          {!templateMode && <Field
            label="Customer-facing notes"
            format
            value={content.customerNotes}
            set={(v: string) => upd("customerNotes", v)}
            area
          />}
          {!templateMode && s.actor.role === "owner" && <Field
            label="Owner-only internal notes"
            value={content.internalNotes}
            set={(v: string) => upd("internalNotes", v)}
            area
          />}
        </div>
      </section>
      </details>
      <div className="sticky-save">
        <span>
          {templateMode ? "Dates and traveller counts are added on each quotation." : dirty ? "Save your changes before approving." : "The Owner can review the saved draft."}
        </span>
        <button className="button secondary" disabled={busy || uploadingCover} onClick={save}>
          {templateMode ? "Save package template" : "Save draft"}
        </button>
        {!templateMode && s.actor.role === "sales" && q.status === "Draft" && <button type="button" className="button primary"
          disabled={busy || uploadingCover || dirty || q.reviewSubmittedVersion === q.version}
          onClick={()=>action("quote-review-request",{quoteId:q._id,version:q.version})}>
          {q.reviewSubmittedVersion === q.version ? "Sent to Owner for review" : "Send to Owner for review"}
        </button>}
        {canApprove && (
          <button
            className="button primary"
            disabled={busy || uploadingCover || dirty || multiplePrices || !parsed?.success || readiness.length > 0}
            onClick={() =>
              action("quote-approve", { quoteId: q._id, version: q.version })
            }
          >
            <FileCheck2 /> Approve & generate PDF
          </button>
        )}
      </div>
    </div>
  );
}

function coverUrl(quoteId: string, coverId?: string) {
  return `/api/documents/quote/${encodeURIComponent(quoteId)}/cover${coverId ? `?cover=${encodeURIComponent(coverId)}` : ""}`;
}

function FormattedQuoteText({ value }: { value: string }) {
  const text = (node: ReturnType<typeof quoteTextDocument>) => (node.content || []).map((run, index) =>
    <span key={index} className={run.marks?.map(mark => `quote-mark-${mark.type}`).join(" ")}>{run.text}</span>);
  return <div className="quote-formatted-text">{quoteTextDocument(value).content?.map((block, index) => {
    if (block.type === "bulletList" || block.type === "orderedList") {
      const List = block.type === "bulletList" ? "ul" : "ol";
      return <List key={index} start={block.type === "orderedList" ? Number(block.attrs?.start || 1) : undefined}>
        {block.content?.map((item, row) => <li key={row}>{item.content?.map(text)}</li>)}
      </List>;
    }
    return <div key={index}>{text(block)}</div>;
  })}</div>;
}

type InlineQuoteField = {
  label: string;
  value: unknown;
  set: (value: string) => void;
  type?: "date" | "number" | "text" | "rich";
  fallback?: string;
};

function QuotePreview({ q, content: rawContent, customer, editSection, proofUrl, updateContent, templateMode }: any) {
  const [activeField, setActiveField] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [initialInput, setInitialInput] = useState("");
  const editable = Boolean(updateContent);
  useUnsavedEdits(editable && activeField !== null && input !== initialInput);
  function inline(id: string, { label, value, set, type = "text", fallback }: InlineQuoteField) {
    const text = String(value ?? "");
    if (!editable) return type === "rich" ? <FormattedQuoteText value={text} /> : text || fallback;
    if (activeField === id && type === "rich") return <QuoteInlineEditor key={id} label={label} value={text} change={set} done={() => setActiveField(null)} />;
    if (activeField === id) return <input className="quote-inline-input" autoFocus aria-label={label} type={type} step={type === "number" ? "any" : undefined}
      value={input} onChange={event => setInput(event.target.value)}
      onBlur={() => { if (input !== text) set(input); setActiveField(null); }}
      onKeyDown={event => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") { event.preventDefault(); setActiveField(null); }
      }} />;
    const startEditing = () => { setInput(text); setInitialInput(text); setActiveField(id); };
    if (type === "rich" && text) return <div className="quote-inline-prose quote-inline-value" role="button"
      tabIndex={0} aria-label={`Edit ${label}`} onClick={startEditing}
      onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); startEditing(); }
      }}>
      <FormattedQuoteText value={text} />
    </div>;
    return <div className="quote-inline-wrap">
      <button className={`quote-inline-value${text ? "" : " quote-inline-empty"}`} type="button" aria-label={`Edit ${label}`} onClick={startEditing}>
        {type === "date" && text ? packageDate(text) : text || fallback || `Add ${label.toLowerCase()}`}
      </button>
    </div>;
  }
  function saveValue(key: string, current: unknown, value: string) {
    updateContent((previous: any) => ({ ...previous, [key]: typeof current === "number" ? Number(value) : value }));
  }
  function top(key: string, label: string, type?: InlineQuoteField["type"]) {
    return inline(key, { label, value: rawContent[key], type, set: value => saveValue(key, rawContent[key], value) });
  }
  function cell(group: string, row: Row, key: string, label: string, type?: InlineQuoteField["type"]) {
    return inline(`${group}-${row.id}-${key}`, { label, value: row[key], type,
      set: value => updateContent((previous: any) => ({
        ...previous, [group]: previous[group].map((entry: Row) => entry.id === row.id
          ? { ...entry, [key]: type === "number" ? (value === "" && key === "nights" ? undefined : Number(value)) : value }
          : entry),
      })),
    });
  }
  const normalized = editable ? quoteContentSchema.safeParse(rawContent) : undefined;
  const content = packageDocument(normalized?.success ? normalized.data : rawContent, !q.snapshot || q.snapshot.pricedPackage === true);
  type SectionPosition = NonNullable<ReturnType<typeof quoteContentSchema.parse>["customSections"]>[number]["after"];
  const hidden = (key: string) => (rawContent.hiddenSections || []).includes(key);
  function optionalSection(key: string, title: string, body: React.ReactNode) {
    if (!editable) return body;
    const isHidden = hidden(key);
    return <div className="quote-optional-section">
      {!isHidden && <><strong>{title}</strong>{body}</>}
      <button type="button" className="text-button" onClick={() => updateContent((previous: any) => ({
        ...previous, hiddenSections: isHidden ? previous.hiddenSections.filter((item: string) => item !== key) : [...(previous.hiddenSections || []), key],
      }))}>{isHidden ? `Restore ${title.toLowerCase()}` : `Remove ${title.toLowerCase()}`}</button>
    </div>;
  }
  function extraSections(after: SectionPosition) {
    const sections = editable ? rawContent.customSections || [] : content.customSections;
    return <div className="quote-extra-sections">
      {sections.filter((item: any) => item.after === after && (editable || item.title && item.body)).map((section: Row) =>
        <section className="preview-section quote-note-box" key={section.id}>
          <h3>{editable ? cell("customSections", section, "title", "Section title") : section.title}</h3>
          {editable ? cell("customSections", section, "body", "Notes", "rich") : <FormattedQuoteText value={section.body} />}
          {editable && <button type="button" className="text-button" onClick={() => {
            if (section.body && !window.confirm("Delete this section and its notes?")) return;
            updateContent((previous: any) => ({ ...previous, customSections: previous.customSections.filter((item: Row) => item.id !== section.id) }));
          }}>Delete section</button>}
        </section>)}
      {editable && (rawContent.customSections?.length || 0) < 30 && <button type="button" className="text-button quote-add-section"
        onClick={() => updateContent((previous: any) => ({ ...previous, customSections: [...(previous.customSections || []),
          { id: uid(), title: "", body: "", after }] }))}>+ Add section here</button>}
    </div>;
  }
  const optionNames = new Map<string, string>(content.options.map((option: any) => [option.id, option.name]));
  const travel = content.dateScope === "Exact"
    ? [packageDate(content.startDate), packageDate(content.endDate)].filter(Boolean).join(" – ")
    : content.dateLabel;
  const facts = [
    ["Prepared for", customer],
    ["Package reference", packageReference(q.quoteNumber)],
    ["Destination", content.destinations],
    ["Duration", [content.tripDays && `${content.tripDays} days`, content.tripNights != null && `${content.tripNights} nights`].filter(Boolean).join(" / ")],
    ["Travel dates", travel || "To be confirmed"],
    ["Travellers", [content.adults > 0 && `${content.adults} ${content.adults === 1 ? "adult" : "adults"}`, content.childrenAges && `Children: ${content.childrenAges}`, content.infants > 0 && `${content.infants} ${content.infants === 1 ? "infant" : "infants"}`].filter(Boolean).join(" · ") || "To be confirmed"],
    ["Valid until", packageDate(content.validUntil)],
  ].filter(([, value]) => Boolean(value));
  return (
    <article className={`quote-preview package-preview${editable ? " quote-document-edit" : ""}`}>
      <div className="quote-document-letterhead">
        <Image src={quoteBrand.mark} alt="" width={72} height={62} />
        <div><strong>{quoteBrand.legalName}</strong><address>{quoteBrand.address.map(line => <span key={line}>{line}</span>)}</address></div>
        <div className="quote-letterhead-contact"><span>{quoteBrand.phone}</span><span>{quoteBrand.email}</span></div>
      </div>
      <header>
        <div>
          <h2>{editable ? top("title", "Quotation title") : content.title || "Untitled quotation"}</h2>
          <p>
            {templateMode ? "Package template" : `${q.quoteNumber} · Version ${q.quoteVersion}`}
          </p>
        </div>
        {!editable && <Status value={q.status} />}
      </header>
      {editSection && <nav className="quote-actions" aria-label="Edit quotation sections">
        {[["overview", "Trip details"], ["stays", "Stays"], ["itinerary", "Itinerary"], ["transport", "Transport"], ["pricing", "Price"], ["terms", "Terms"]].map(([section, label]) =>
          <button key={section} className="button secondary" type="button" onClick={() => editSection(section)}>Edit {label.toLowerCase()}</button>)}
      </nav>}
      {proofUrl && <a href={proofUrl} target="_blank" rel="noreferrer" className="button secondary">Open PDF proof</a>}
      {editSection && !proofUrl && <small>Save the draft to open its PDF proof.</small>}
      {!templateMode && rawContent.coverId && <Image src={coverUrl(q._id, rawContent.coverId)} alt="Destination cover"
        unoptimized width={900} height={400} className="quote-cover-preview" />}
      {editable ? <dl className="preview-facts" id="quote-document-overview">
        {customer && <div><dt>Prepared for</dt><dd>{customer}</dd></div>}
        <div><dt>Destination</dt><dd>{top("destinations", "Destination")}</dd></div>
        <div><dt>Duration</dt><dd>{[rawContent.tripDays && `${rawContent.tripDays} days`, rawContent.tripNights != null && `${rawContent.tripNights} nights`].filter(Boolean).join(" / ") || "Set in package structure"}</dd></div>
        {!templateMode && <>
          <div><dt>Travel dates</dt><dd>{rawContent.dateScope === "Exact" ?
            <>{top("startDate", "Start date", "date")} {top("endDate", "End date", "date")}</> : top("dateLabel", "Travel date preference")}</dd></div>
          <div><dt>Adults</dt><dd>{top("adults", "Adults", "number")}</dd></div>
          <div><dt>Children and ages</dt><dd>{top("childrenAges", "Children and ages")}</dd></div>
          <div><dt>Infants</dt><dd>{top("infants", "Infants", "number")}</dd></div>
        </>}
      </dl> : <dl className="preview-facts">
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>}
      {editable ? <section className="lead-copy">{top("summary", "Package summary", "rich")}</section> :
        content.summary && <section className="lead-copy"><FormattedQuoteText value={content.summary} /></section>}
      {content.services.length > 0 && <PreviewSection title="Services covered">
        <p>{content.services.join(" · ")}</p>
      </PreviewSection>}
      {extraSections("overview")}
      {content.stays.length > 0 && <section className="preview-section" id="quote-document-stays">
        <h3>Hotel details</h3>
        {content.stays.map(stay => {
          const raw = rawContent.stays.find((entry: Row) => entry.id === stay.id);
          const field = (key: string, label: string, value: unknown, type?: InlineQuoteField["type"]) =>
            editable ? cell("stays", raw, key, label, type) : String(value ?? "") || "—";
          const columns = [
            ["Check-in", !templateMode ? field("checkIn", "Check-in date", packageDate(stay.checkIn), "date") : "—"],
            ["Check-out", !templateMode ? field("checkOut", "Check-out date", packageDate(stay.checkOut), "date") : "—"],
            ["Nights", field("nights", "Nights", stay.nights, "number")],
            ["Rooms", field("rooms", "Room count", stay.rooms || undefined, "number")],
            ["Extra bed", field("extraBed", "Extra bed", stay.extraBed)],
            ["Room type / occupancy", <>{field("roomType", "Room category", stay.roomType)}
              {(editable || stay.occupancy) && <div>{field("occupancy", "Occupancy", stay.occupancy)}</div>}</>],
          ] as const;
          return <div className="quote-hotel-block" key={stay.id}>
            <h4>{field("property", "Hotel name", stay.property || "Stay to be confirmed")}</h4>
            <div>{field("city", "Hotel city", stay.city)} {optionNames.get(stay.optionId)}</div>
            <table className="quote-day-table quote-document-table quote-hotel-table">
              <thead><tr>{columns.map(([label]) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody><tr>{columns.map(([label, value]) => <td key={label}><span className="itinerary-mobile-label">{label}</span>{value}</td>)}</tr></tbody>
            </table>
            {(editable || stay.mealPlan) && <div>Meal plan {field("mealPlan", "Meal plan", stay.mealPlan)}</div>}
            {editable ? cell("stays", raw, "notes", "Stay notes", "rich") :
              stay.notes && <FormattedQuoteText value={stay.notes} />}
          </div>;
        })}
      </section>}
      {extraSections("stays")}
      {editable && rawContent.transport.length > 0 && <section className="preview-section" id="quote-document-transport">
        <h3>Transport and transfers</h3>
        <div className="package-detail-list">{rawContent.transport.map((leg: Row) => <div className="package-detail-row" key={leg.id}>
          <div><b>{leg.mode}</b> · {leg.responsibility}<div className="document-facts">
            {cell("transport", leg, "from", "Pickup place")} → {cell("transport", leg, "to", "Drop-off place")}
          </div></div>
          <div>{cell("transport", leg, "vehicle", "Vehicle or transfer type")}
            {!templateMode && <div className="document-facts">{cell("transport", leg, "date", "Transfer date", "date")}{cell("transport", leg, "time", "Transfer time")}</div>}
            {cell("transport", leg, "details", "Transfer details", "rich")}
          </div>
        </div>)}</div>
      </section>}
      {!editable && content.transport.length > 0 && <PreviewSection title="Transport and transfers">
        <div className="package-detail-list">
          {content.transport.map((leg: any) => <div className="package-detail-row" key={leg.id}>
            <div><b>{leg.mode}{leg.from || leg.to ? ` · ${[leg.from, leg.to].filter(Boolean).join(" → ")}` : ""}</b>
              <p>{[leg.responsibility, optionNames.get(leg.optionId)].filter(Boolean).join(" · ")}</p></div>
            <div>
              {[packageDate(leg.date), leg.time, leg.time ? leg.timeZone : ""].some(Boolean) && <b>{[packageDate(leg.date), leg.time, leg.time ? leg.timeZone : ""].filter(Boolean).join(" · ")}</b>}
              {leg.vehicle && <p>{leg.vehicle}</p>}
              {leg.provider && <p>{leg.provider}</p>}
              {leg.passengers && <p>Passengers · {leg.passengers}</p>}
              {leg.details && <FormattedQuoteText value={leg.details} />}
              {leg.responsibility === "Customer booked" && <p>Customer booked · outside the agency package price</p>}
            </div>
          </div>)}
        </div>
      </PreviewSection>}
      {extraSections("transport")}
      {content.itinerary.length > 0 && <section className="preview-section" id="quote-document-itinerary">
        <h3>Day-wise itinerary</h3>
        <table className="quote-day-table quote-document-table" aria-label="Day-wise itinerary">
          <colgroup><col className="itinerary-day-col" /><col className="itinerary-tour-col" /><col className="itinerary-meals-col" /></colgroup>
          <thead><tr><th scope="col">Day /<br />Pickup Time</th><th scope="col">Tour Details</th><th scope="col">Meals</th></tr></thead>
          <tbody>{content.itinerary.map(day => {
            const raw = rawContent.itinerary.find((entry: Row) => entry.id === day.id);
            const field = (key: string, label: string, type?: InlineQuoteField["type"]) =>
              editable ? cell("itinerary", raw, key, label, type) : type === "rich" ?
                <FormattedQuoteText value={String((day as Record<string, unknown>)[key] || "")} /> :
                type === "date" ? packageDate(day.date) : String((day as Record<string, unknown>)[key] || "");
            return <tr key={day.id}>
              <td><strong>Day {day.day}</strong><div>{field("city", `Day ${day.day} place`)}</div>
                {!templateMode && <small>{field("date", `Day ${day.day} date`, "date")}</small>}
                <div><span className="itinerary-mobile-label">Pickup Time</span>{field("pickupWindow", `Day ${day.day} pickup time`)}</div></td>
              <td><span className="itinerary-mobile-label">Tour Details</span><strong>{field("title", `Day ${day.day} title`)}</strong>{field("activities", `Day ${day.day} activities`, "rich")}
                <div className="document-facts">
                  {(editable || day.duration) && <span>Duration {field("duration", `Day ${day.day} duration`)}</span>}
                  {(editable || day.transfers) && <span>Transfers {field("transfers", `Day ${day.day} transfers`)}</span>}
                  {(editable || day.stay) && <span>Stay {field("stay", `Day ${day.day} stay`)}</span>}
                </div>
                {field("notes", `Day ${day.day} notes`, "rich")}
              </td>
              <td className="itinerary-meals"><span className="itinerary-mobile-label">Meals</span>{field("meals", `Day ${day.day} meals`) || "—"}</td>
            </tr>;
          })}</tbody>
        </table>
      </section>}
      {extraSections("itinerary")}
      {content.optionalExtras.length > 0 && <PreviewSection title="Optional extras">
        <div className="package-detail-list">
          {content.optionalExtras.map((extra: any) => <div className="package-detail-row" key={extra.id}>
            <div><b>{extra.name}</b>{extra.description && <p>{extra.description}</p>}</div>
            <div><b>{extra.included ? "Included" : "Optional"}</b>
            </div>
          </div>)}
        </div>
      </PreviewSection>}
      {editable ? <section className="preview-section" id="quote-document-terms">
        <h3>Inclusions and terms</h3>
        {["inclusions", "exclusions"].map(key => <div key={key}>
          {optionalSection(key, key === "inclusions" ? "Inclusions" : "Exclusions",
            inline(key, { label: key, value: rawContent[key].map((value: string) => "• " + value).join("\n"), type: "rich",
              set: value => updateContent((previous: any) => ({ ...previous, [key]: value.split("\n").map(line => line.replace(/^(?:•|\d+\.)\s*/, "").trim()).filter(Boolean) })),
            }))}
        </div>)}
        {optionalSection("cancellation", "Cancellation terms", top("cancellationTerms", "Cancellation terms", "rich"))}
        {optionalSection("notes", "Notes", top("customerNotes", "Notes", "rich"))}
        {optionalSection("luggage", "Vehicle and luggage", top("luggageNotes", "Vehicle and luggage notes", "rich"))}
        {optionalSection("fees", "Fees paid locally", top("localFees", "Fees paid locally", "rich"))}
        {!templateMode && <div>Valid until {top("validUntil", "Validity date", "date")}</div>}
      </section> : <div className="preview-columns">
        {content.inclusions.length > 0 && <PreviewSection title="Inclusions">
          <ul>
            {content.inclusions.map((x: string) => (
              <li key={x}>{quoteTextRuns(x).map((run, i) => <span key={i} className={`${run.bold ? "quote-mark-bold" : ""} ${run.italic ? "quote-mark-italic" : ""}`}>{run.text}</span>)}</li>
            ))}
          </ul>
        </PreviewSection>}
        {content.exclusions.length > 0 && <PreviewSection title="Exclusions">
          <ul>
            {content.exclusions.map((x: string) => (
              <li key={x}>{quoteTextRuns(x).map((run, i) => <span key={i} className={`${run.bold ? "quote-mark-bold" : ""} ${run.italic ? "quote-mark-italic" : ""}`}>{run.text}</span>)}</li>
            ))}
          </ul>
        </PreviewSection>}
      </div>}
      {!editable && content.cancellationTerms && <PreviewSection title="Cancellation terms">
        <FormattedQuoteText value={content.cancellationTerms} />
      </PreviewSection>}
      {!editable && content.customerNotes && <PreviewSection title="Notes"><FormattedQuoteText value={content.customerNotes} /></PreviewSection>}
      {!editable && content.luggageNotes && <PreviewSection title="Vehicle and luggage"><FormattedQuoteText value={content.luggageNotes} /></PreviewSection>}
      {!editable && content.localFees && <PreviewSection title="Pay locally"><FormattedQuoteText value={content.localFees} /></PreviewSection>}
      {extraSections("terms")}
      {!!content.itinerary.filter(day => day.activities).length && <PreviewSection title="Activities at a glance">
        <ul>{content.itinerary.filter(day => day.activities).map(day => <li key={day.id}>Day {day.day}<FormattedQuoteText value={day.activities} /></li>)}</ul>
      </PreviewSection>}
      {editable && <section className="preview-section" id="quote-document-pricing">
        <h3>Package price</h3>
        {rawContent.options.length > 1 && <p>Enter the total for this package to replace the old price options.</p>}
        {rawContent.options.length > 0 && <button type="button" className="text-button"
          onClick={() => {
            if (!window.confirm("Remove the selling price from this draft?")) return;
            updateContent((previous: any) => ({
              ...previous, options: [],
              stays: previous.stays.map((row: Row) => ({ ...row, optionId: "" })),
              transport: previous.transport.map((row: Row) => ({ ...row, optionId: "" })),
            }));
          }}>Remove price</button>}
        <div className="preview-option">
          {top("currency", "Currency")}
          {inline("package-total", {
            label: rawContent.options[0]?.gstMode === "Extra" ? "Price before GST" : "Package total", type: "number",
            value: rawContent.options.length === 1 && content.options.length === 1
              ? (() => { try {
                if(rawContent.options[0].gstMode)return rawContent.options[0].unitPrice;
                const value = quoteOptionPrice(rawContent.options[0]).totalMinor;
                return value > 0 ? String(value / 100) : "";
              } catch { return rawContent.options[0].unitPrice; } })() : "",
            set: value => updateContent((previous: any) => {
              const current = previous.options[0];
              const id = current?.id || uid();
              const assign = (row: Row) => row.optionId && row.optionId !== id ? { ...row, optionId: "" } : row;
              return {
                ...previous, options: value ? [{ ...current, id, name: "Package total", priceBasis: "Total package",
                  quantity: 1, unitPrice: value, priceItems: [], discount: "0", taxLabel: "", taxAmount: "0" }] : [],
                stays: previous.stays.map(value ? assign : (row: Row) => ({ ...row, optionId: "" })),
                transport: previous.transport.map(value ? assign : (row: Row) => ({ ...row, optionId: "" })),
              };
            }),
          })}
        </div>
        {rawContent.options.length === 1 && <div className="quote-gst-controls">
          <label>GST in this price<select value={rawContent.options[0].gstMode || ""} onChange={event=>updateContent((previous:any)=>{
            const current=previous.options[0];let price=current.unitPrice;
            if(!current.gstMode){try{price=String(quoteOptionPrice(current).totalMinor/100);}catch{/* Keep the entered amount for validation. */}}
            return {...previous,options:[{...current,quantity:1,priceBasis:"Total package",priceItems:[],discount:"0",taxAmount:"0",unitPrice:price,
              gstMode:event.target.value || undefined,gstRate:event.target.value === "No GST"?0:Number(current.gstRate || 5)}]};
          })}><option value="">Not specified — check before invoicing</option><option value="Included">GST included in the total</option><option value="Extra">Add GST to this price</option><option value="No GST">No GST</option></select></label>
          {["Included","Extra"].includes(rawContent.options[0].gstMode) && <label>GST %<input type="number" min="0" max="100" step="0.01" value={rawContent.options[0].gstRate ?? ""} onChange={event=>updateContent((previous:any)=>({...previous,options:[{...previous.options[0],gstRate:Number(event.target.value)}]}))}/></label>}
          <p><b>Final customer total: {(()=>{try{return displayMinor(quoteOptionPrice(rawContent.options[0]).totalMinor,rawContent.currency);}catch{return "Check the package price";}})()}</b><br/>{quoteGstLabel(rawContent.options[0]) || "GST was not specified. The Owner must review it before issuing an invoice."}</p>
        </div>}
      </section>}
      {!editable && content.options.some(option => "prices" in option) && (q.snapshot || content.options.length === 1) && <PreviewSection title={q.status === "Accepted" ? "Agreed package price" : "Package price"}>
        {content.options.filter((option: any) => q.status !== "Accepted" || !q.selectedOptionId || option.id === q.selectedOptionId).map((x: any) => (
          <div className="preview-option" key={x.id}>
            <div>
              {content.options.length > 1 && <b>{String(x.name).replace("Breakfast plan (CP)", "Breakfast included").replace("Breakfast and dinner (MAP)", "Breakfast and dinner included")}</b>}
              {x.prices?.map((line: string, i: number) => <p key={i}>{line}</p>)}
              {x.description && <p>{x.description}</p>}
              {x.hotel && <p>Stay · {x.hotel}</p>}
              {x.mealPlan && <p>Meal plan · {x.mealPlan}</p>}
            </div>
          </div>
        ))}
      </PreviewSection>}
      {extraSections("pricing")}
      {q.pdfStatus === "Queued" && (
        <div className="info-note">
          <FileClock />
          Approved snapshot is safe. The PDF job is queued.
        </div>
      )}
      {q.pdfStatus === "Failed" && (
        <div className="warning-box">
          <b>PDF generation failed</b>
          <p>The approved snapshot is unchanged. Owner can retry.</p>
        </div>
      )}
    </article>
  );
}
function PreviewSection({ title, children }: any) {
  return (
    <section className="preview-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Share({ q, busy, submit }: any) {
  const [data, setData] = useState({
    quoteId: q._id,
    version: q.version,
    channel: "WhatsApp",
    sharedAt: local(new Date().toISOString()),
    reference: "",
    followUpAt: local(
      new Date(new Date().getTime() + 48 * 3600000).toISOString(),
    ),
    note: "",
  });
  return (
    <form
      className="form-grid action-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          ...data,
          sharedAt: iso(data.sharedAt),
          followUpAt: iso(data.followUpAt),
        });
      }}
    >
      <h3 className="span">{["Sent", "On hold"].includes(q.status) ? "Record a resend" : "Mark as sent"}</h3>
      <Select
        label="Channel"
        value={data.channel}
        set={(v: string) => setData({ ...data, channel: v })}
        options={["WhatsApp", "Email", "Printed", "Other"]}
      />
      <Field
        label="Sent at (IST)"
        type="datetime-local"
        value={data.sharedAt}
        set={(v: string) => setData({ ...data, sharedAt: v })}
      />
      <Field
        label="Message/reference"
        value={data.reference}
        set={(v: string) => setData({ ...data, reference: v })}
      />
      <Field
        label="Follow-up (optional, IST)"
        type="datetime-local"
        value={data.followUpAt}
        set={(v: string) => setData({ ...data, followUpAt: v })}
      />
      <Field
        label="Internal note"
        value={data.note}
        set={(v: string) => setData({ ...data, note: v })}
        area
        span
      />
      <div className="info-note span">
        <AlertCircle />
        Send the PDF yourself before saving. The CRM records the send time and channel.
      </div>
      <Foot busy={busy} text={["Sent", "On hold"].includes(q.status) ? "Save resend" : "Mark as sent"} disabled={!data.sharedAt} />
    </form>
  );
}
function Decision({ q, busy, submit, initialDecision }: any) {
  const options = agreedPriceOptions(q.snapshot?.content);
  const [data, setData] = useState({
    quoteId: q._id,
    version: q.version,
    decision: initialDecision,
    selectedOptionId: options.length === 1 ? options[0].id : "",
    decidedAt: local(new Date().toISOString()),
    channel: "WhatsApp",
    reference: "",
    reason: "",
  });
  return (
    <form
      className="form-grid action-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ ...data, selectedOptionId: data.decision === "Accepted" ? data.selectedOptionId : "", decidedAt: iso(data.decidedAt) });
      }}
    >
      <h3 className="span">{data.decision === "Changes requested" ? "What should change?" : "Customer reply"}</h3>
      <Select
        label="Decision"
        value={data.decision}
        set={(v: string) => setData({ ...data, decision: v })}
        options={options.length ? ["Accepted", "Rejected", "Changes requested", "On hold"] : ["Rejected", "Changes requested", "On hold"]}
      />
      {data.decision === "Accepted" && options.length > 1 && (
        <Select
          label="Package the customer chose"
          value={data.selectedOptionId}
          set={(v: string) => setData({ ...data, selectedOptionId: v })}
          options={[["", "Choose a package"], ...options.map((x: any) => [
            x.id,
            x.name,
          ])]}
        />
      )}
      {data.decision === "Accepted" && options.length === 1 && <p className="span">Package accepted · {options[0].name}</p>}
      {data.decision === "Changes requested" && <p className="span">Save what the customer asked for. The Owner can then create a revised quote.</p>}
      <Field
        label="Reply time (IST)"
        type="datetime-local"
        value={data.decidedAt}
        set={(v: string) => setData({ ...data, decidedAt: v })}
      />
      <Select
        label="Channel"
        value={data.channel}
        set={(v: string) => setData({ ...data, channel: v })}
        options={["WhatsApp", "Phone", "Email", "In person", "Other"]}
      />
      <Field
        label="Message/reference"
        value={data.reference}
        set={(v: string) => setData({ ...data, reference: v })}
        span
      />
      <Field
        label={
          data.decision === "Accepted"
            ? "Acceptance note"
            : data.decision === "On hold" ? "Why the customer needs time" : data.decision === "Changes requested" ? "Changes requested by the customer" : "Why the customer declined"
        }
        value={data.reason}
        set={(v: string) => setData({ ...data, reason: v })}
        area
        span
      />
      <Foot busy={busy} text={data.decision === "Changes requested" ? "Save requested changes" : data.decision === "Rejected" ? "Record decline" : data.decision === "On hold" ? "Put on hold" : "Record acceptance & open booking"} disabled={!data.decidedAt || (data.decision === "Accepted" ? !data.selectedOptionId || (!data.reference.trim() && !data.reason.trim()) : !data.reason.trim())} />
    </form>
  );
}
function ReturnInfo({ q, busy, submit }: any) {
  const [data, setData] = useState({
    quoteId: q._id,
    version: q.version,
    reason: "",
    dueAt: local(new Date(new Date().getTime() + 24 * 3600000).toISOString()),
  });
  return (
    <form
      className="form-grid action-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ ...data, dueAt: iso(data.dueAt) });
      }}
    >
      <h3 className="span">Return to Sales</h3>
      <Field
        label="Information needed"
        value={data.reason}
        set={(v: string) => setData({ ...data, reason: v })}
        area
        span
      />
      <Field
        label="Sales due date"
        type="datetime-local"
        value={data.dueAt}
        set={(v: string) => setData({ ...data, dueAt: v })}
      />
      <Foot busy={busy} text="Return request" />
    </form>
  );
}
function Revise({ q, busy, submit }: any) {
  const [reason, setReason] = useState(q.status === "Changes requested" ? q.decisionReason || "" : "");
  return (
    <form
      className="form-grid action-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ quoteId: q._id, reason });
      }}
    >
      <h3 className="span">Create a new version</h3>
      <p className="span">
        The approved PDF and customer decision remain unchanged. A separate
        editable version will be created. Before invoice issue or coordination, accepting it updates the existing invoice draft using the package GST choice. After invoice issue or coordination, apply price/date changes in Booking changes first. Review tax method and place of supply before issuing.
      </p>
      <Field label="Revision reason" value={reason} set={setReason} area span />
      <Foot busy={busy} text="Create revision" />
    </form>
  );
}
function ResubmitButton({ q, busy, run }: any) {
  const [open, setOpen] = useState(false),
    [note, setNote] = useState("Information updated in the enquiry."),
    [due, setDue] = useState(
      local(new Date(new Date().getTime() + 24 * 3600000).toISOString()),
    );
  return open ? (
    <div className="resubmit-box">
      <input value={note} onChange={(e) => setNote(e.target.value)} />
      <input
        type="datetime-local"
        value={due}
        onChange={(e) => setDue(e.target.value)}
      />
      <button
        className="button primary"
        disabled={busy}
        onClick={() =>
          run(
            () =>
              api("quote-resubmit", {
                quoteId: q._id,
                version: q.version,
                note,
                dueAt: iso(due),
              }),
          )
        }
      >
        Resubmit
      </button>
    </div>
  ) : (
    <button className="button primary" onClick={() => setOpen(true)}>
      Resubmit information
    </button>
  );
}

function Modal({ title, close, children, wide = false }: any) {
  return (
    <div className="drawer-wrap">
      <button className="drawer-scrim" onClick={close} />
      <aside
        className={wide ? "drawer quote-drawer wide" : "drawer quote-drawer"}
      >
        <header>
          <div>
            <p className="eyebrow">Quotation workspace</p>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" onClick={close}>
            <X />
          </button>
        </header>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}
function SectionTitle({ n, title, action }: any) {
  return (
    <div className="editor-title">
      <div>
        <span>{n}</span>
        <b>{title}</b>
      </div>
      {action}
    </div>
  );
}
function ArrayCard({ title, remove, children }: any) {
  return (
    <div className="array-card">
      <header>
        <b>{title}</b>
        <button type="button" onClick={remove} aria-label={`Remove ${title}`}>
          <Trash2 />
        </button>
      </header>
      <div className="form-grid">{children}</div>
    </div>
  );
}
function Field({
  label,
  value,
  set,
  type = "text",
  area = false,
  format = false,
  span = false,
  ...rest
}: any) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  if (area && format) {
    const addList = (numbered: boolean) => {
      const field = textarea.current;
      if (!field) return;
      const text = field.value;
      const start = field.selectionStart === 0 ? 0 : text.lastIndexOf("\n", field.selectionStart - 1) + 1;
      const nextBreak = text.indexOf("\n", field.selectionEnd);
      const end = nextBreak === -1 ? text.length : nextBreak;
      const lines = text.slice(start, end).split("\n");
      const list = lines.map((line, index) => (numbered ? `${index + 1}. ` : "• ") + line.replace(/^\s*(?:[-*•] |\d+\. )/, "")).join("\n");
      set(text.slice(0, start) + list + text.slice(end));
      window.requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start + list.length, start + list.length); });
    };
    return <div className={span ? "field span" : "field"}>
      <label className="quote-format-input"><span>{label}</span>
        <textarea ref={textarea} value={value ?? ""} onChange={event => set(event.target.value)} {...rest} />
      </label>
      <div className="quote-format-actions" role="group" aria-label={`${label} formatting`}>
        <button type="button" className="text-button" onClick={() => addList(false)}>• Bullet list</button>
        <button type="button" className="text-button" onClick={() => addList(true)}>1. Numbered list</button>
      </div>
    </div>;
  }
  return (
    <label className={span ? "field span" : "field"}>
      <span>{label}</span>
      {area ? (
        <textarea
          value={value ?? ""}
          onChange={(e) => set(e.target.value)}
          {...rest}
        />
      ) : (
        <input
          type={type}
          value={value ?? ""}
          onChange={(e) => set(e.target.value)}
          {...rest}
        />
      )}
    </label>
  );
}
function Select({ label, value, set, options }: any) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((x: any) => {
          const [v, l] = Array.isArray(x) ? x : [x, x];
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </label>
  );
}
function Foot({ busy, text, disabled = false }: any) {
  return (
    <div className="form-foot span">
      <span>Every action is recorded in activity history.</span>
      <button className="button primary" disabled={busy || disabled}>
        {busy ? "Working…" : text}
        <ArrowRight />
      </button>
    </div>
  );
}
function MiniEmpty({ text }: { text: string }) {
  return <div className="mini-empty">{text}</div>;
}
function lines(v: string) {
  return v
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}
