# Summary cards and reports: data review

Updated: 28 November 2026

## What changed

- Quotations and Bookings calculate summary counts on the server over all matching records, using the same role access, search, status, staff and date filters as their lists. Changing the page or row count no longer changes the cards.
- Quotations uses simple action labels: Drafts and requests, Needs details or changes, Ready to send, Accepted with no booking. Ready to send excludes expired quotations and PDFs not ready. Accepted counts exclude quotations already booked or currently awaiting changes.
- The Bookings queue counts all eligible accepted quotations without a booking, shows the next 10 actions and includes the customer name. Already booked quotations are excluded. Booking status filters hide this unbooked queue; travel date, staff and search filters also apply.
- Booking cards show the customer name. Summary cards show total matching bookings, active bookings without coordination started, active coordination and bookings with payments awaiting verification. Completed/cancelled trips are excluded from active coordination counts. Two pending payments on one booking count as one booking to review.
- Customer-name, phone and email search work on Quotations and Bookings. Authorized quotation rows can show the customer name even when the customer was originally entered by the Owner. List pagination is not followed by a second client-side filter that could hide matching rows.
- Payments totals already covered all matching bookings. The page now explains this, labels its date filter as booking creation, separates verified receipts from refunds, and adds Other customer credit. Other credit excludes amounts reserved for an approved refund, avoiding counting the same credit twice.
- Summary Reports now uses the same verified-payment and posted-refund calculations as Payments. Rejected/reversed payments do not count as received; currencies stay separate. Money totals no longer stop at 5,000 bookings or use stale cached balances when verified history is available.
- Reports shows matching bookings and the full upcoming-departure count. The departure list remains limited to the earliest 100 to keep the page manageable. Deferred supplier, recovery, readiness and incident metrics were removed from this summary view. Open-task totals exclude finished/cancelled tasks. Superseded report requests cannot overwrite a newer filter result.
- India-time day boundaries apply to quotation updates, task due dates and report creation-date filters. Booking list dates remain travel dates. Overview clarifies how many open quotations are accepted and awaiting booking.

## How to read the numbers

- The cards summarize the applied filters, not only the visible rows. Status categories are useful action counts, not an exhaustive breakdown of every possible status.
- Payments Received is the gross amount verified from the customer. Refunded is shown separately. Pending verification is not included in Received or used to reduce Balance due.
- Summary Reports dates select when enquiries/bookings were created; tasks use their due date. Payments dates select booking creation. These are booking/cohort totals, not a daily cash ledger.
- Upcoming departures are active matching bookings whose confirmed travel start falls in the next 30 days. Bookings with no travel date do not appear as departures.
- Issued invoice totals remain historical. A later booking adjustment/refund does not rewrite an issued invoice.
- Sales sees only authorized records; Owner can filter staff. Operations does not receive commercial summary totals.
- Private customer identity numbers are not added to summary responses.

## What to check manually

1. Owner: open Quotations without filters. Switch between pages and between 10/20/50 rows. The summary counts should stay the same. Apply Draft, Approved and Accepted status filters; the cards must update to that same filtered set.
2. Search for an existing customer name, phone or email. Confirm the matching quotations and bookings are visible and named, including customers created by Owner but assigned to Sales.
3. Compare an Approved quotation with an expired valid-until date, one without a ready PDF and a current ready PDF. Only the current ready PDF belongs in Ready to send.
4. Open Bookings: an accepted quotation without a booking should appear in the create-booking queue. Create it once; after refresh it leaves the queue. Repeat the action if necessary: only one booking should exist. A quotation under a requested amendment must not appear as ready to book.
5. Change Booking status/staff/travel-date filters. Counts must match those filters. Completed and cancelled bookings must not count as active coordination. Changing pages must not change counts.
6. Record two pending payments on one test booking. Payments to review increases by one booking, not two. Verify/reject both; refresh and confirm the card updates.
7. Open Payments. Compare Received, pending review, balance, approved refund due and refunded against several individual booking payment tabs. Pending/rejected payments must not increase Received. Posted refunds must show separately. Approved refund reservations must not also appear as Other customer credit.
8. Apply Payments filters and change pages. Currency totals must cover all matches. INR and any other currency must stay in separate groups. An empty match should show no stale totals. An invalid date range should show an understandable error.
9. Open Summary reports using the same booking creation dates/staff as Payments. Compare currency totals. Clear other report filters when comparing; report stage/source/destination filters change its booking cohort. Check the definitions at the bottom.
10. Check reports with an open, done and cancelled task. Only the open task belongs in Open tasks. Confirm overdue tasks remain inside the chosen due-date range.
11. Log in as Sales in a separate browser. Confirm Owner-only money reports are absent and another Sales user's bookings/payments are not included. An authorized shared quotation should still show its customer name.
12. Check at phone width: cards wrap without sideways page scrolling, queue buttons wrap, filters remain usable, and Payments shows two totals per row.
13. Check an update near midnight India time: selecting that India date should include it, even if its stored UTC date is the previous day.

## Validation

Automated regression coverage includes multi-page counts, status/search/access filters, Owner-created customer names, expired PDFs, accepted/booked/amendment exclusions, India-midnight boundaries, empty results and currency-separated payment/refund reconciliation. Tests use isolated databases; real customer/payment records and seed data were not rewritten by this work.

Validation completed: all 118 tests across 26 files passed; production build, TypeScript and ESLint passed. Financial assertions used isolated fixture data, not the live totals pasted in the conversation. Manual checks above remain useful for reviewing your own records.
