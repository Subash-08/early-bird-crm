> Updated demo data: use [the 44-scenario guide](demo-scenario-matrix.md) or open `demo-scenario-matrix.html` in your browser. The old demo booking URLs below may have been replaced.

# Simple quotation to trip workflow

Reviewed 28 November 2026.

## Flow

Customer → Enquiry → Quotation → Owner approval → Send to customer → Accepted / Needs changes / Declined / On hold.

Accepted → Open the same booking → Review overview → Edit and issue invoice → Record customer payments → Owner checks receipts → Choose coordinator → Trip overview → Start trip setup → Confirm services → Check before travel → Complete trip.

Changes → Create revised quotation → Owner approves → Send and record customer acceptance → Same booking uses the new agreed package.

After invoice issue or coordination starts, apply any price/date adjustment in Booking changes first. The revised package must match that booking's agreed price and dates. Issued invoice copies stay in history. Review existing confirmed services against the revised package; they are never automatically treated as newly confirmed.

## Existing records verified by read-only lookup

- EB-BK-2026-0003 · Bali has an Issued invoice, Pending confirmation status and coordination already started. Use it to test the simplified Trip overview and changes.
- EB-BK-DEMO-KERALA · Munnar and Alleppey is Ready for coordination, with coordination not yet started. Use it for the initial booking/coordinator flow.
- These are sample records. No record was reset during implementation.

## Accounts

EA is the Owner. US is the Sales account assigned to the chosen booking. ST1, ST2 and ST3 are Operations accounts. An account can only see records within its saved access. Check the booking lead before testing a Sales action.

## Run A — Bali already booked

1. EA opens Bookings and EB-BK-2026-0003. Check the trip, invoice and payment status. Open Trip. The accepted package's stays, travel and day plan are available without re-entering them.
2. Open trip details. Trip overview is the first screen. Expand stays, travel or days to review. Its booking and change links open this exact booking.
3. Start trip setup if shown. The checklist and structured package stays/transfers are prepared as draft services. Repeated setup/copy must not create duplicate services. If the source package has no structured stays/transfers, add only the services actually needed.
4. In Confirm services, open a copied service and fill the supplier/confirmation information. The Add service form is closed until you choose Add service. Supplier cost is optional and collapsed. Sales can prepare Draft/On hold; Owner confirms agency supplier commitments.
5. Open Before travel. Complete the applicable checklist. Add driver trip legs only when you need to manage actual drivers/vehicle movements. Documents remain available when required.
6. Check the existing invoice download. Existing issued content remains its saved record. A revised package is a separate version.
7. EA opens the agreed quotation and Create revised quote. Change an activity or arrival note. Keep booking dates, currency and total. Save, approve, send and record the customer's acceptance. It should return to the same booking with payments retained and the revised package visible.
8. Check the review-services task. Compare the new package with confirmed services and update arrangements explicitly if necessary. The CRM does not contact suppliers automatically.

## Run B — starting coordination

1. EA opens EB-BK-DEMO-KERALA. Review the accepted quote and People & billing. In Invoice edit the buyer, descriptions and fields directly on the invoice document, then save and preview.
2. Confirm the invoice total equals the agreed package total and issue it. Issuing twice must produce one issued invoice.
3. US records a payment using a unique reference. EA verifies it. Pending submissions should remain separate from Received and Balance.
4. EA opens Trip, chooses Owner or Sales lead, then selects the coordinator by name. The active assigned Sales lead and Owners are available. Operations staff remains optional.
5. Start coordination. Check the named coordinator and assigned checklist/notification. The assigned Sales account can open the booking and Trip coordination.
6. Follow the overview/setup/service steps from Run A.

## Run C — quotation replies

1. From an active Sent sample quotation, select Customer needs time and record a reason. Expect On hold, an audit entry and one follow-up task due in 48 hours.
2. Reopen it and record acceptance, requested changes or decline. A final reply completes the hold task. Acceptance needs a visible positive agreed price and an unexpired quote.
3. On hold is a quotation status; it does not create a booking or record payment. Owner can still revise the held quotation.
4. Declining a revised quote on an existing booking must preserve the original accepted agreement. Owner can keep the agreed package.

## Run D — booking changes, cancellation and refunds

1. Use Changes & cancellation on the exact booking. Sales submits the change, Owner reviews, then record the customer decision.
2. For revised dates/price after invoice issue, apply the booking change first. Revise the quotation with matching dates and total, send, and record acceptance. Check the same booking, invoice history and existing receipts.
3. Request full cancellation with the agreed cancellation fee. Approval alone leaves the trip awaiting customer confirmation. Customer confirmation applies Cancelled.
4. In Payments / Refunds check received, remaining fee, credit and refund due. Refund approval and actual refund are separate records. Sales submits and Owner reviews with one Owner.
5. Try a declined cancellation, excess refund, duplicate payment reference and pending payment reviewed after cancellation. No duplicate money should be credited and the trip must stay Cancelled.
6. Partial cancellation preserves unaffected travellers/services. Resolve an active trip leg before cancelling it.

## Cross-screen checks

Compare the booking with the customer profile, Customer & trip register, filtered CSV/Excel and notifications. Amounts must use the same currency and authorized scope. Unassigned Sales and Operations must not gain invoice, price, payment or document-number access. Repeat core steps on a phone.

## Optional seed addition

Run npm run db:seed-demo with APP_ENV=development to add EB-Q-DEMO-HOLD for the fictional Aditi customer. It includes a complete Bali package, an On hold reply, one follow-up due in 48 hours and an assigned Sales alert. The script skips the example if it exists. Existing sample edits are preserved. The seed script has been updated; it was not run against the configured database.

Booking list entries now open /bookings/[id]. Confirm that the URL changes, only that booking is loaded, all actions remain on its dedicated page, and Back to bookings restores the list. Creating a booking from the accepted-quotation list opens its new detail page as well.

## Booking changes screen

Open Changes & cancellation from a booking. Its focused page has one Back to booking action, two primary tabs (Changes & cancellation and Refunds), and optional Balance review / Financial history under More options. Initial loading displays a loading message; Try again appears only after an actual request failure. With one Owner, assigned Sales submits a request and the Owner reviews it. Description and reason are required; service usage and supplier notes can be left blank for later review. Test loading, refresh, failed request/retry, submitting a request as Sales, Owner approval, customer confirmation and refund actions.

## Optional coordination and completion

Start setup creates readiness reminders. Copy package services creates draft hotel/transport records from the accepted quotation without confirming suppliers. Add service records something extra. These are optional administrative tools under Optional trip details.

The main Trip overview shows the accepted package and BookingTripActions. The Owner can Mark trip completed, enter a completion note, and Confirm trip completed even when optional setup was not entered. Sales and Operations cannot use this override. Cancelled/closed trips cannot be completed. Resolve pending customer agreement changes first. This records the Owner's confirmation and closes optional trip tasks, while retaining the original service records, payments, refunds and audit history.

## Where dates are entered

Quotation dates remain optional. On Booking overview or Trip, use Add confirmed dates once dates are known. Both departure and return are needed when saving confirmed dates. The same date is allowed for a day trip, and return cannot precede departure. The first confirmation updates booking and enquiry dates and alerts the relevant staff. Frozen quotation and invoice versions keep their original content. Existing dates use Booking changes.

Required dates remain where they serve an actual action: a scheduled driver/vehicle movement needs start and end times, a reminder needs a due time, an actual received payment needs its received time, and a booking-change/customer confirmation needs its recorded date. These are separate from undecided travel dates.

Test

1. On an undated sample booking, add departure/return. Reload and check the booking list, Trip, customer booking card and register. Try reversed dates, a stale page and an unassigned account.
2. Open Trip coordination. Only Trip overview and Optional trip details are prominent. Expand optional tools only if needed.
3. As Owner, complete a sample trip with no optional setup, enter a note and confirm. Expect Trip completed with the note and time. Received/balance/refund values remain their actual values.
4. Repeat as Sales/Operations through the API and verify denial. Try cancelled/closed bookings and pending package changes.
5. On a separate sample, keep the standard checklist completion flow and confirm its existing validation still applies.
