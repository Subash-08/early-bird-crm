"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Plus, Trash2 } from "lucide-react";
import { voucherPax, voucherTables, type VoucherContent, type VoucherTable } from "@/lib/service-voucher";
import { shortIndiaTime } from "@/lib/workspace-time";

type SavedDraft = { version: number; token: string; content: VoucherContent };
type Workspace = {
  bookingVersion: number;
  draft: SavedDraft | null;
  initial: VoucherContent;
  bookingDefaults: VoucherContent;
  history: { _id: string; number: string; revision: number; issuedAt: string; issuedBy: string }[];
  issueBlock: string;
  warning: string;
  readOnly: boolean;
};

const titles: Record<VoucherTable, string> = {
  flights: "Flight details", hotels: "Hotels", itinerary: "Itinerary", meeting: "Airport meeting point",
};

export default function ServiceVoucher({ bookingId, onDirtyChange, onIssued }: { bookingId: string; onDirtyChange: (dirty: boolean) => void; onIssued?: () => Promise<void> }) {
  const url = "/api/service-vouchers/" + encodeURIComponent(bookingId);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [content, setContent] = useState<VoucherContent | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Could not load the voucher.");
        if (active) {
          setWorkspace(body);
          setContent(body.draft?.content || null);
          setError("");
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load the voucher.");
      } finally {
        if (active) setBusy(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [url, refresh]);

  function update<K extends keyof VoucherContent>(key: K, value: VoucherContent[K]) {
    setContent(current => current && ({ ...current, [key]: value }));
    setDirty(true);
    onDirtyChange(true);
    setConfirmed(false);
  }

  async function write(issue: boolean) {
    if (!workspace || !content || busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/crm", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: issue ? "service-voucher-issue" : "service-voucher-save",
          data: {
            bookingId, bookingVersion: workspace.bookingVersion,
            draftVersion: workspace.draft?.version || 0, draftToken: workspace.draft?.token || "",
            ...(issue ? { confirmed } : { content }),
          },
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not save the voucher.");
      setDirty(false);
      onDirtyChange(false);
      if (issue) {
        setNotice("Voucher issued. Download it from voucher history.");
        setContent(null);
        setConfirmed(false);
        setRefresh(value => value + 1);
        await onIssued?.();
      } else {
        setNotice("Voucher draft saved.");
        setWorkspace({ ...workspace, draft: { ...body.result, content } });
        setBusy(false);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the voucher.");
      setBusy(false);
    }
  }

  const textFields = (fields: [keyof VoucherContent, string, string?][]) => fields.map(([key, label, type]) =>
    <label className="settlement-field" key={key}>{label}
      <input type={type || "text"} value={String(content?.[key] ?? "")}
        disabled={key === "number" && Boolean(workspace?.history.length)}
        onChange={event => {
          if (key === "adults" || key === "children" || key === "infants") update(key, Number(event.target.value));
          else update(key as keyof VoucherContent, event.target.value);
        }} min={type === "number" ? 0 : undefined} max={type === "number" ? 999 : undefined}/>
    </label>);

  const area = (key: "requirements" | "notes", label: string) =>
    <label className="settlement-field">{label}<textarea value={content?.[key] || ""} onChange={event => update(key, event.target.value)}/></label>;

  function table(key: VoucherTable) {
    if (!content) return null;
    const columns = voucherTables[key];
    const rows = content[key];
    return <details className="panel settlement-section" key={key}>
      <summary><b>{titles[key]}</b> · {rows.length} {rows.length === 1 ? "row" : "rows"}</summary>
      {!rows.length && <p>No rows. Leave empty if this section does not apply.</p>}
      {rows.map((row, index) => <div className="service-voucher-row" key={index}>
        <div className="section-title">
          <b>Row {index + 1}</b>
          <div className="booking-record-links">
            {index > 0 && <button type="button" className="button secondary" onClick={() =>
              update(key, rows.map((item, n) => n === index ? rows[n - 1] : n === index - 1 ? row : item))}>Move up</button>}
            <button type="button" className="button secondary" onClick={() => update(key, rows.filter((_, n) => n !== index))}>
              <Trash2 size={15}/> Remove
            </button>
          </div>
        </div>
        <div className="settlement-form-grid">
          {columns.map((label, cell) => <label className="settlement-field" key={label}>{label}
            <textarea rows={key === "itinerary" && cell === 3 ? 3 : 1} value={row[cell]} maxLength={key === "itinerary" ? 10500 : 1500}
              onChange={e => update(key, rows.map((item, n) => n === index ? item.map((value, k) => k === cell ? e.target.value : value) : item))}/>
          </label>)}
        </div>
      </div>)}
      <button type="button" className="button secondary" disabled={rows.length >= 120}
        onClick={() => update(key, [...rows, columns.map(() => "")])}><Plus size={16}/> Add row</button>
    </details>;
  }

  return <section className="panel settlement-section" id="service-voucher">
    <h3>Service voucher</h3>
    <p>Use this voucher for confirmed pickup times, hotel references and trip contacts. Update the agreement first if a pickup moves outside the promised window or the agreed hotel, services, dates or price change.</p>
    {error && <p role="alert" className="form-error">{error}</p>}
    {notice && <p role="status" className="settlement-notice">{notice}</p>}
    {!workspace && !error && <p role="status">Loading voucher…</p>}
    {error && <button type="button" className="button secondary" onClick={() => {
      if (dirty && !window.confirm("Discard unsaved voucher edits and reload?")) return;
      setDirty(false);
      onDirtyChange(false);
      setConfirmed(false);
      setRefresh(value => value + 1);
    }}>Reload latest voucher</button>}
    {workspace?.warning && <p className="warning-box">{workspace.warning}</p>}
    {workspace?.issueBlock && <p className="form-help">{workspace.issueBlock}</p>}
    {workspace && !workspace.readOnly && !content && <button type="button" className="button primary" disabled={busy}
      onClick={() => { setContent(workspace.initial); setNotice(""); }}>
      <Plus size={16}/> {workspace.history.length ? "Create revised voucher" : "Create service voucher"}
    </button>}
    {workspace && !workspace.readOnly && content && <fieldset className="service-voucher-editor" disabled={busy}>
      <legend>{workspace.history.length ? "Voucher revision draft" : "Voucher draft"}</legend>
      <div className="settlement-form-grid">
        {textFields([
          ["number", "Voucher no. (optional before issue)"], ["guest", "Guest name"], ["destination", "Destination"],
          ["start", "Travel from", "date"], ["end", "Travel to", "date"], ["phone", "Tel."], ["email", "Email", "email"],
          ["adults", "Adult", "number"], ["children", "Child", "number"], ["infants", "Infant", "number"],
        ])}
      </div>
      <p><b>No. of Pax:</b> {voucherPax(content)}. This total adds Adult, Child and Infant. Edits here apply to the voucher.</p>
      {(["adults", "children", "infants"] as const).some(key => content[key] !== workspace.bookingDefaults[key]) &&
        <button type="button" className="button secondary" onClick={() => {
          update("adults", workspace.bookingDefaults.adults);
          update("children", workspace.bookingDefaults.children);
          update("infants", workspace.bookingDefaults.infants);
        }}>Use suggested passenger counts</button>}
      {(content.start !== workspace.initial.start || content.end !== workspace.initial.end) &&
        <button type="button" className="button secondary" onClick={() => {
          update("start", workspace.initial.start);
          update("end", workspace.initial.end);
        }}>Use confirmed booking dates</button>}
      {workspace.history.length > 0 && <button type="button" className="button secondary"
        onClick={() => {
          if (!window.confirm("Replace the voucher’s flight, hotel and itinerary rows with the current booking suggestions?")) return;
          update("flights", workspace.bookingDefaults.flights);
          update("hotels", workspace.bookingDefaults.hotels);
          update("itinerary", workspace.bookingDefaults.itinerary);
        }}>Reload service rows from booking</button>}
      {table("flights")}
      {table("hotels")}
      {table("itinerary")}
      {area("requirements", "Travel requirements")}
      <div className="settlement-form-grid">{textFields([["emergency", "Emergency contact"], ["office", "Office number / hours"], ["operations", "Operations / WhatsApp"]])}</div>
      {table("meeting")}
      {area("notes", "Important notes")}
      <div className="booking-record-links">
        <button type="button" className="button secondary" disabled={Boolean(workspace.draft) && !dirty} onClick={() => void write(false)}>Save voucher draft</button>
        {workspace.draft && !dirty && <a className="button secondary" href={url + "?pdf=draft"} target="_blank" rel="noreferrer"><FileText size={16}/> Preview saved PDF</a>}
      </div>
      <label className="check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>
        I’ve confirmed the included services and checked the voucher details.
      </label>
      <button type="button" className="button primary" disabled={!workspace.draft || dirty || !confirmed || Boolean(workspace.issueBlock)}
        onClick={() => void write(true)}>Issue voucher</button>
    </fieldset>}
    {Boolean(workspace?.history.length) && <div>
      <h4>Voucher history</h4>
      {workspace?.history.map((item, index) => <div className="settlement-row" key={item._id}>
        <div><b>{item.number} · Version {item.revision}</b><p>{shortIndiaTime(item.issuedAt)} · {item.issuedBy} · {index ? "Previous" : "Latest issued"}</p></div>
        <a className="button secondary" href={url + "?download=1&pdf=" + encodeURIComponent(item._id)}><Download size={16}/> Download PDF</a>
      </div>)}
    </div>}
  </section>;
}
