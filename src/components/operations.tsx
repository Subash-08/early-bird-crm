"use client";
import Link from "next/link";
import { RecordTitle } from "./record-title";
import { useState } from "react";
import { ArrowRight,Route,Users } from "lucide-react";
import { AgreedTripDetails } from "./agreed-trip-details";
import { BookingTripActions } from "./booking-trip-actions";
import { bookingStatusLabel } from "@/lib/booking-status-label";

function tripCustomer(booking: any) {
 return booking.customerName || booking.travellers?.find((person: any) => person.lead)?.name;
}

export function Operations({s,q,reload,fail,recordId=""}:any){
 const [busy,setBusy]=useState(false);
 const isOperations=s.actor.role==="operations";
 const bookings=s.bookings.filter((booking:any)=>booking.operationsReleased&&(s.scope === "operations" || [booking.bookingNumber,booking.destination,booking.status,tripCustomer(booking)].join(" ").toLowerCase().includes(q.toLowerCase())));
 const booking=recordId?bookings.find((row:any)=>row._id===recordId):null;
 async function run(action:string,data:any){
  try{setBusy(true);const response=await fetch("/api/crm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,data})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not save trip update.");await reload();return true;}
  catch(error){fail(error instanceof Error?error.message:"Could not save trip update.");return false;}finally{setBusy(false);}
 }
 if(recordId&&!booking)return <section className="panel simple-trip-panel"><h2>Trip unavailable</h2><p>This trip may have been removed or reassigned.</p></section>;
 if(booking)return <section className="panel simple-trip-panel">
  <div className="section-title"><div><p className="eyebrow"><RecordTitle reference={booking.bookingNumber} name={tripCustomer(booking)} /></p><h2>{booking.destination||"Trip details"}</h2><span className="badge">{bookingStatusLabel(booking.status)}</span></div>
</div>
  <div className="simple-trip-coordinator"><Users/><p><b>{booking.operationsCoordinatorName||((booking.operationsAssigneeIds||[]).map((id:string)=>s.staff.find((person:any)=>person._id===id)?.name).filter(Boolean).join(", "))||"Assigned team"}</b><br/>Trip coordinator</p></div>
  {booking.packageChangePending&&<p className="warning-box">A revised quotation is being prepared. These details show the currently accepted package.</p>}
  {!!booking.travellers?.filter((person:any)=>!person.cancelled).length&&<section className="simple-trip-travellers"><h3>Travellers</h3>{booking.travellers.filter((person:any)=>!person.cancelled).map((person:any,index:number)=><p key={person.id||index}><b>{person.name||"Name to confirm"}</b>{person.lead&&person.phone&&<> · {person.phone}</>}</p>)}</section>}
  <AgreedTripDetails booking={booking}/>
  {!isOperations&&<>
   <p className="form-help">Update hotels, transfers and the day-by-day plan in the quotation. Approve and record customer acceptance of the revision to update this trip. Use Booking changes for agreed price changes. {s.actor.role === "owner" ? "Update the confirmed travel dates below." : "Request changes to confirmed travel dates below."}</p>
   <div className="booking-record-links"><Link className="button secondary" href={`/bookings/${encodeURIComponent(booking._id)}`}>Open booking, invoice and payments</Link><Link className="button secondary" href={"/bookings/" + encodeURIComponent(booking._id) + "?tab=trip#service-voucher"}>Service voucher</Link><Link className="button secondary" href={`/settlements/${encodeURIComponent(booking._id)}`}>Changes & cancellation</Link></div>
   <BookingTripActions key={booking.version} booking={booking} actor={s.actor} busy={busy} run={run} pendingMinor={booking.pendingPaymentMinor||0}/>
  </>}
  {isOperations&&<p>Contact the Owner or Sales coordinator when the customer needs changes. Invoice and payment details are private.</p>}
 </section>;
 return <>
  <section className="operations-hero"><div><p className="eyebrow">{isOperations?"My trips":"Trip coordination"}</p><h2>{isOperations?"Your assigned trips":"Accepted trips and their plan"}</h2><p>{isOperations?"View the travel plan shared with you.":"The Owner or Sales lead coordinates each trip using the accepted quotation."}</p></div><Route aria-hidden="true"/></section>
  {!isOperations&&<p className="form-help">Start here: Bookings → open a booking → Trip → choose coordinator → Assign coordinator and start.</p>}
  <section className="panel booking-list">{bookings.map((row:any)=><Link className="booking-card" href={`/operations/${encodeURIComponent(row._id)}`} prefetch={false} key={row._id}><span className="booking-icon"><Route/></span><div><b><RecordTitle reference={row.bookingNumber} name={tripCustomer(row)} /></b><small>{row.destination} · {row.serviceStart||"Dates to confirm"}</small></div><span className="badge">{bookingStatusLabel(row.status)}</span><ArrowRight/></Link>)}
   {!bookings.length&&<div className="booking-empty"><Route/><b>{isOperations?"No trips assigned":"No trips started yet"}</b><p>{isOperations?"The Owner will assign a trip when needed.":"Open an accepted booking and choose its coordinator."}</p></div>}
  </section>
 </>;
}
