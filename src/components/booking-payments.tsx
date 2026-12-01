"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { RecordTitle } from "./record-title";
import { bookingStatusLabel } from "@/lib/booking-status-label";
export function BookingPayments({actor,staff}:any) {
 const [filters,setFilters]=useState({q:"",from:"",to:"",staff:"",view:""});
 const [query,setQuery]=useState(filters),[page,setPage]=useState(1),[result,setResult]=useState<any>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0);
 useEffect(()=>{
  let active=true;setLoading(true);setError("");
  fetch("/api/booking-payments?"+new URLSearchParams({...query,page:String(page)}),{cache:"no-store"}).then(async response=>{
   const data=await response.json();if(!response.ok)throw new Error(data.error);if(active){if(data.page>data.pages){setPage(data.pages);return;}setResult(data);}
  }).catch(reason=>{if(active){setError(reason.message);setResult(null);}}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[query,page,retry]);
 const money=(value:number,currency:string)=>new Intl.NumberFormat("en-IN",{style:"currency",currency}).format((value||0)/100);
 const change=(key:string,value:string)=>setFilters(current=>({...current,[key]:value}));
 return <section><div className="section-title"><h2>Customer payments</h2><button className="button secondary" disabled={loading} onClick={()=>setRetry(current=>current+1)}>Refresh</button></div><p>Received amounts, payments awaiting review, balances and refunds for your accessible bookings. Dates filter booking creation.</p>
 <form className="list-filters" onSubmit={event=>{event.preventDefault();setPage(1);setQuery({...filters});}}>
  <label>Customer or booking<input value={filters.q} onChange={e=>change("q",e.target.value)}/></label>
  <label>Booking created from<input type="date" value={filters.from} onChange={e=>change("from",e.target.value)}/></label>
  <label>Booking created to<input type="date" min={filters.from||undefined} value={filters.to} onChange={e=>change("to",e.target.value)}/></label>
  {actor.role==="owner"&&<label>Assigned to<select value={filters.staff} onChange={e=>change("staff",e.target.value)}><option value="">All staff</option>{staff.filter((person:any)=>["owner","sales"].includes(person.role)).map((person:any)=><option value={person._id} key={person._id}>{person.name}</option>)}</select></label>}
  <label>Show<select value={filters.view} onChange={e=>change("view",e.target.value)}><option value="">All bookings</option><option value="pending">Awaiting verification</option><option value="due">Balance due</option><option value="refund">Credit or refund due</option></select></label>
  <button className="button primary">Apply filters</button>
 </form>
 {loading&&<p role="status">Loading payments…</p>}
 {error&&<div role="alert">{error}<button className="button secondary" onClick={()=>setRetry(retry+1)}>Try again</button></div>}
 {!loading&&result&&<>
 <p className="form-help">Totals cover all matching bookings, across all pages. Received means verified customer payments; refunds are shown separately.</p>
 {result.totals.map((total:any)=><section className="panel payment-currency-summary" key={total.currency}><h3>{total.currency}</h3><div className="quote-metrics">{[["Received",total.received],["Awaiting verification",total.pending],["Balance due",total.due],["Approved refund due",total.refundDue],["Refunded",total.refunded],["Other customer credit",total.credit]].map(([label,value])=><article key={String(label)}><small>{label}</small><b>{money(Number(value),total.currency)}</b></article>)}</div></section>)}
 <p>{result.count} matching bookings · Other customer credit excludes refunds already approved.</p>
 {result.rows.map((row:any)=><article className="panel payment-register-row" key={row.id}><b><RecordTitle reference={row.number} name={row.customer} /></b><p>{row.destination} · {bookingStatusLabel(row.status)} · Invoice {row.invoiceStatus}</p>
 {row.finance.tracking?<dl className="detail-trip-fields">{[["Received",row.finance.verifiedMinor],["Pending review",row.finance.pendingMinor],["Balance",row.finance.balanceMinor],["Approved refund due",row.finance.refundPendingMinor],["Refunded",row.finance.refundedMinor],["Other customer credit",Math.max(0,row.finance.creditMinor-row.finance.refundPendingMinor)]].map(([label,value])=><div key={String(label)}><dt>{label}</dt><dd>{money(Number(value),row.finance.currency)}</dd></div>)}</dl>:<p>Payments are not tracked on this older booking.</p>}
 <div className="booking-record-links"><Link className="button secondary" href={"/bookings/"+encodeURIComponent(row.id)}>Open booking</Link><Link className="button secondary" href={"/settlements/"+encodeURIComponent(row.id)+"?tab=refunds"}>Refunds</Link></div></article>)}
 {!result.rows.length&&<p>No matching bookings.</p>}
 <div className="booking-record-links"><button className="button secondary" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {result.pages}</span><button className="button secondary" disabled={page>=result.pages} onClick={()=>setPage(page+1)}>Next</button></div>
 </>}
 </section>;
}
