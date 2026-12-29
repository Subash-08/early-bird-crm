"use client";

import { useId, useState } from "react";
import { Copy } from "lucide-react";
import styles from "./invoice-print-copies.module.css";

/** A print label changes the copy, never the issued invoice or its balance. */
export function InvoicePrintCopies({ invoiceId, labels }: { invoiceId: string; labels?: string[] }) {
  const inputId = useId();
  const [value, setValue] = useState((labels?.length ? labels : ["Customer copy", "Office copy"]).join(", "));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function create() {
    if (busy) return;
    const copyLabels = value.split(",").map(label => label.trim()).filter(Boolean);
    if (!copyLabels.length || copyLabels.length > 6 || copyLabels.some(label => label.length > 50)) {
      setError("Enter 1 to 6 copy labels, each up to 50 characters.");
      return;
    }
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/crm", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "invoice-print-copies", data: { invoiceId, copyLabels } }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not prepare invoice copies.");
      if (typeof body.result?.documentId !== "string") throw new Error("The PDF was not returned. Please try again.");
      const link = document.createElement("a");
      link.href = `/api/documents/finance/${encodeURIComponent(body.result.documentId)}`;
      link.download = "";
      link.click();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not prepare invoice copies.");
    } finally { setBusy(false); }
  }
  return <details className={styles.root}>
    <summary>Prepare renamed print copies</summary>
    <div className={styles.actions}>
      <label htmlFor={inputId}>Copy labels, separated by commas</label>
      <input id={inputId} value={value} maxLength={310} disabled={busy}
        placeholder="Customer copy, Office copy" onChange={event => setValue(event.target.value)} />
      <button type="button" className="button secondary" disabled={busy} onClick={() => void create()}>
        <Copy /> {busy ? "Preparing…" : "Create printable PDF"}
      </button>
    </div>
    <small>Uses the same invoice number and issued data. It does not create another bill.</small>
    {error && <p className="form-error" role="alert">{error}</p>}
  </details>;
}
