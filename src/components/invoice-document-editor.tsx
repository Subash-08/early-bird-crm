"use client";

import Image from "next/image";
import Link from "next/link";
import { defaultInvoiceTemplate } from "@/lib/invoice-domain";

export function InvoiceDocumentEditor({ template, booking, data, setData, updateLine, totals, calculationError, busy, preview = false }: any) {
  const t = { ...defaultInvoiceTemplate, ...template };
  const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: booking.currency }).format((value || 0) / 100);
  const change = (key: string, value: any) => setData({ ...data, [key]: value });
  const payer = (key: string, value: string) => change("payer", { ...data.payer, [key]: value });
  const input = (label: string, value: string, set: (value: string) => void, area = false) => <label className="invoice-paper-field"><span>{label}</span>{area
    ? <textarea aria-label={label} value={value || ""} onChange={e => set(e.target.value)} />
    : <input aria-label={label} value={value || ""} onChange={e => set(e.target.value)} />}</label>;
  return <fieldset disabled={preview} className={preview ? "invoice-live-preview" : "invoice-document-fields"}>
    {!preview && <p className="invoice-edit-help">Click the invoice fields to edit. Company and bank details come from <Link href="/invoice-settings">Invoice template</Link>.</p>}
    <article className="invoice-paper">
      <h3>{t.documentTitle} <small>Draft</small></h3>
      <div className="invoice-paper-brand">
        <div><Image src={t.logoDataUrl || "/earlybird-vacations-logo.png"} alt={t.legalName} width={300} height={100} unoptimized /></div>
        <div><strong>{t.legalName}</strong><p>{t.address === "Add the registered business address" ? "Add company address in Invoice template" : t.address}</p>
          {t.phone && <p>{t.phone}</p>}{t.email && <p>{t.email}</p>}
          <b>{t.gstin ? `GSTIN ${t.gstin}` : "Company GSTIN not set"}</b>{t.pan && <p>PAN {t.pan}</p>}
          <Link href="/invoice-settings">Edit company details</Link>
        </div>
      </div>
      <div className="invoice-paper-meta"><span>Invoice number assigned when issued</span><span>{booking.bookingNumber}</span>
        <label>Due date<input aria-label="Due date" type="date" value={data.dueDate} onChange={e => change("dueDate", e.target.value)} /></label></div>
      <div className="invoice-paper-parties">
        <section><h4>Name & address of buyer</h4>
          {input("Billing name", data.payer.name, v => payer("name", v))}
          {input("Billing address", data.payer.billingAddress, v => payer("billingAddress", v), true)}
          {input("Billing phone", data.payer.phone, v => payer("phone", v))}
          {t.showBuyerGstin && input("Buyer GSTIN", data.payer.taxId, v => payer("taxId", v))}
        </section>
        <section>{t.showDeliveryAddress && <><h4>Delivery address</h4>{input("Delivery address", data.payer.deliveryAddress, v => payer("deliveryAddress", v), true)}<small>Leave blank to use the billing address.</small></>}
          {input("Place of supply", data.placeOfSupply, v => change("placeOfSupply", v))}
          {input("Buyer state code", data.buyerStateCode, v => change("buyerStateCode", v))}
        </section>
      </div>
      <p className="form-help invoice-preview-scroll-help">Swipe the charges table to see all columns.</p>
      <div className="invoice-paper-table-wrap" tabIndex={0} role="region" aria-label="Invoice charges"><table className="invoice-paper-table">
        <thead><tr><th>No.</th>{t.showHsn && <th>HSN/SAC</th>}<th>Particulars</th>{t.showQuantity && <th>Qty</th>}{t.showUnitPrice && <th>Price</th>}{t.showGstRate && <th>GST %</th>}<th>Amount</th><th aria-label="Actions" /></tr></thead>
        <tbody>{data.lines.map((line: any, index: number) => <tr key={line.id}>
          <td>{index + 1}</td>
          {t.showHsn && <td>{line.kind === "Charge" && <input aria-label={`HSN/SAC row ${index + 1}`} value={line.hsnCode} onChange={e => updateLine(index, { hsnCode: e.target.value })}/>}</td>}
          <td><textarea aria-label={`Description row ${index + 1}`} required value={line.description} onChange={e => updateLine(index, { description: e.target.value })} />
            <select aria-label={`Row type ${index + 1}`} value={line.kind} onChange={e => updateLine(index, { kind: e.target.value })}><option>Charge</option><option>Note</option></select></td>
          {t.showQuantity && <td>{line.kind === "Charge" && <input aria-label={`Quantity row ${index + 1}`} type="number" min=".01" step=".01" value={line.quantity} onChange={e => updateLine(index, { quantity: e.target.value })}/>}</td>}
          {t.showUnitPrice && <td>{line.kind === "Charge" && <input aria-label={`Price row ${index + 1}`} type="number" min="0" step=".01" value={line.unitPrice} onChange={e => updateLine(index, { unitPrice: e.target.value })}/>}</td>}
          {t.showGstRate && <td>{line.kind === "Charge" && <input aria-label={`GST rate row ${index + 1}`} disabled={data.taxMode === "No GST"} type="number" min="0" max="100" step=".01" value={preview && (data.taxMode === "No GST" || !line.gstRate) ? "" : line.gstRate} onChange={e => updateLine(index, { gstRate: Number(e.target.value) })}/>}</td>}
          <td>{line.kind === "Charge" && totals && money(totals.lines[index]?.taxableMinor)}</td>
          <td><button type="button" aria-label={`Remove row ${index + 1}`} disabled={busy || data.lines.length === 1} onClick={() => change("lines", data.lines.filter((_: any, i: number) => i !== index))}>×</button></td>
        </tr>)}</tbody>
      </table></div>
      <div className="invoice-paper-tools">
        <button type="button" className="button secondary" onClick={() => change("lines", [...data.lines, { id: crypto.randomUUID(), kind: "Charge", hsnCode: "998552", description: "", quantity: 1, unitPrice: 0, gstRate: 0 }])}>Add charge</button>
        <button type="button" className="button secondary" onClick={() => change("lines", [...data.lines, { id: crypto.randomUUID(), kind: "Note", hsnCode: "", description: "", quantity: 0, unitPrice: 0, gstRate: 0 }])}>Add note</button>
      </div>
      <div className="invoice-paper-bottom">
        <section>{t.showBankDetails && <><h4>Bank details</h4>{[["Account name", t.accountName], ["Account number", t.accountNumber], ["IFSC", t.ifsc], ["Account type", t.accountType], ["Bank", t.bankName]].filter(([, value]) => value).map(([label, value]) => <p key={label}><b>{label}</b> {value}</p>)}
          {!t.accountNumber && <Link href="/invoice-settings">Add bank details</Link>}</>}
          {t.paymentTerms && <p>{t.paymentTerms}</p>}
          {t.showPaymentSummary && <p>Received {money(booking.verifiedPaidMinor)} · Agreed booking balance {money(booking.outstandingMinor)}</p>}
        </section>
        <section>{calculationError ? <p role="alert">{calculationError}</p> : totals && <dl className="invoice-paper-totals">
          <div><dt>Taxable value</dt><dd>{money(totals.taxableMinor)}</dd></div>
          {t.showTaxBreakdown && data.taxMode === "CGST + SGST" && totals.totalGstMinor > 0 && <><div><dt>CGST</dt><dd>{money(totals.cgstMinor)}</dd></div><div><dt>SGST</dt><dd>{money(totals.sgstMinor)}</dd></div></>}
          {t.showTaxBreakdown && data.taxMode === "IGST" && totals.igstMinor > 0 && <div><dt>IGST</dt><dd>{money(totals.igstMinor)}</dd></div>}
          {t.showTaxBreakdown && totals.totalGstMinor > 0 && <div><dt>Total GST</dt><dd>{money(totals.totalGstMinor)}</dd></div>}
          {t.showTcs && totals.tcsMinor > 0 && <div><dt>TCS ({data.tcsRate}%)</dt><dd>{money(totals.tcsMinor)}</dd></div>}
          <div><dt>Grand total</dt><dd>{money(totals.grandTotalMinor)}</dd></div>
        </dl>}</section>
      </div>
      <div className="invoice-paper-signatures">{t.showReceiverSignature && <span>Receiver’s signature</span>}{t.showAuthorisedSignature && <span>For {t.legalName}<br/>{t.authorisedSignatory}<br/>Authorised signature</span>}</div>
      <p className="invoice-paper-footer">{t.footerNote}</p>
    </article>
    {!preview && <details className="invoice-tax-settings"><summary>Tax and print settings</summary>
      <div className="invoice-meta-grid"><label>Tax method<select aria-label="Tax method" value={data.taxMode} onChange={e => change("taxMode", e.target.value)}><option>No GST</option><option>CGST + SGST</option><option>IGST</option></select></label>
        {t.showTcs && <label>TCS %<input type="number" min="0" max="100" step=".01" value={data.tcsRate} onChange={e => change("tcsRate", Number(e.target.value))}/></label>}
        <label>Print-copy labels<input value={data.copyLabels} onChange={e => change("copyLabels", e.target.value)}/></label>
      </div>
      {data.taxMode !== "No GST" && !data.lines.some((line: any) => line.kind === "Charge" && line.gstRate > 0) && <p role="status">GST is selected. Enter the applicable GST rate in each charge row.</p>}
      {(!t.showGstRate || !t.showUnitPrice || !t.showQuantity || !t.showHsn) && <p>Some columns are hidden by your template. Open Invoice template to show and edit them.</p>}
    </details>}
  </fieldset>;
}
