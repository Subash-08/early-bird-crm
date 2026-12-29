# Production review fixes and manual checks

These changes address the confirmed code and screen issues from the earlier review. They do not certify that every workflow has passed testing. No browser tests, workflow tests, live database changes, seed reset, credential edits or deployment were performed for this update.

## What changed

1. **Correct expected traveller counts.** People & billing uses the saved expected count, then the accepted package, then active named travellers. Older bookings no longer show zero adults merely because the newer expected-count field is missing. An explicit zero stays zero. This changes the caption; it does not invent passenger names or change an issued voucher.
2. **Updated future demo fixtures.** The booking scenario generator now saves expected adults, children and infants from its package data. Existing demo records were not overwritten. The screen fallback also works without rerunning the seed.
3. **One Back to bookings control.** Booking detail keeps its own Back link. The workspace no longer adds a second link. Missing or inaccessible records retain a way back.
4. **Accurate coordinator instructions.** Trip help now names the actual “Assign coordinator and start” button.
5. **Clear report status filters.** Customer & trip register includes On hold and Cancellation pending refund. Previous version, Declined and Coordination started are used consistently in register results and exports. The filter groups older stored names under the corresponding visible label, and old filter URLs still work. Historical database statuses are preserved.
6. **Consistent booking status filtering.** The booking workspace groups Pending confirmation, Operations released and Coordination started when filtering the coordination-started state.
7. **Removed misleading Operations permission switches.** Team & setup explains the current limited Operations screen instead of offering editing switches that have no controls on that screen. Existing stored permissions and server checks were not removed or silently changed. Owner and Sales remain the main working roles.
8. **Renamed invoice copies in the current screens.** The Owner can prepare labelled copies from an issued invoice in Booking → Invoice and Customer → Invoices. Enter labels such as Customer copy, Office copy. This uses the existing Owner-only server action and invoice permissions. It changes print labels, not the invoice number, agreed amount, payment balance or original PDF. Between one and six labels are allowed, up to 50 characters each.
9. **Locked print context for newly issued invoices.** New issues retain the small package-title/option context used to print them. Renamed copies can use that issue-time context after later booking changes. This stores two small text values, not another PDF or a second complete invoice snapshot. Older invoices continue through the existing compatibility path; compare their copies with the original before sharing. Some older snapshot formats support only their original PDF and display an explanation.
10. **Less data loaded on customer profiles.** The quotation summary query fetches references, versions, statuses and titles instead of full itineraries and pricing documents. Existing role and organisation filters remain. Open the quotation itself for full details. Existing list limits remain; this is not a new unlimited history view.
11. **Private API caching policy.** API responses now have a default private, no-store header, including error responses. Existing document download headers remain.
12. **Safer error messages.** Recognised MongoDB/connection failures show a temporary-service message instead of cluster, connection or query details in the affected CRM, attendance, report, settlement, voucher and document routes. Duplicate-key errors use a friendly conflict message. Normal permission and business-validation messages remain useful.
13. **Correct upload configuration check.** The production checker now checks for the private Vercel Blob token used by quotation cover uploads, rather than demanding unused Cloudinary credentials. The checker validates configuration presence and basic rules; it does not verify network access, backups or production readiness.
14. **Added regression checks for later use.** `tests/production-review-helpers.test.ts` covers missing/explicit traveller counts, cancelled roster entries, legacy report status groups, pending refunds and safe error messages. This file was added but not executed in this update.

## What to check manually first

Use fictional customers and a test environment for payments, cancellation, refund and invoice issue. Keep an Owner and Sales session open in separate browsers. Use Operations only if you still use that role. Do not reset your existing data just to check these fixes.

### 1. Traveller counts and vouchers

1. Open an older booking whose accepted quotation says two adults.
2. Open People & billing. Expected should say two adults, even if only one passenger name is recorded.
3. Open Trip and the voucher. A missing passenger name should still require your review; a caption fix must not silently change an issued voucher.
4. On a separate fictional record, check one adult with a child and an infant. Compare the package, expected count and active traveller list.
5. If a passenger was cancelled, check that the active roster fallback excludes them. An explicit expected count should still take priority.

### 2. Booking navigation and coordination

1. From Bookings, open a booking. There should be one Back to bookings link.
2. Use it, then open the booking again using its direct URL. The sidebar should remain available.
3. Try a nonexistent booking URL. A useful unavailable message and a way back should remain.
4. Open Trip coordination. Its help should name the actual assignment button. Assigning must still be a deliberate action; viewing a trip must not start coordination.

### 3. Report filters and downloads

1. Open Reports → Customer & trip register.
2. Choose Cancellation pending refund. Only matching records you can access should appear. Download filtered Excel and CSV and compare their booking numbers with the list.
3. Repeat for Coordination started, Previous version, Declined and On hold where sample records exist.
4. Combine a date range, assigned staff and status. Check the list count, pagination and filtered export together. Clear filters and confirm the full accessible list returns.
5. Sign in as Sales. Repeat the export and confirm another Sales person's private records are absent. “All records I can access” must respect the same access limits.
6. Summary reports should still have no CSV or Excel download buttons.

### 4. Invoice copies

1. As Owner, open an issued fictional invoice in Booking → Invoice.
2. Expand Prepare renamed print copies. Enter `Customer copy, Office copy` and create the PDF.
3. Compare both copies with the original: invoice number, buyer, rows, tax, total and issue details should agree. Copy labels may differ.
4. Repeat from the customer's Invoices section. It should use that invoice, not another booking's invoice.
5. Try an empty label, seven labels and a label over 50 characters. A simple message should prevent the request.
6. Check a newly issued invoice after a later approved package-title change. Its renamed copies should retain the issue-time title.
7. Check an older invoice separately. If its snapshot format is unsupported, the original download should still work and the screen should explain the limit.
8. As Sales, the Owner-only copy-preparation control should be absent. Existing permitted invoice downloads should still work. As Operations, invoice/payment data must remain unavailable.

### 5. Customer profile and mobile view

1. Open a customer with several enquiries, quote versions, bookings, invoices and tasks. Compare the references and links with the individual screens.
2. Open a quotation from this profile. Its full details should still load on the quotation page.
3. At approximately 360–390 px width, check Back navigation, the invoice-copy input/button, status filters and profile invoice rows. Labels and controls should remain readable and tappable.
4. Open the mobile More menu, switch pages and use browser Back. Check that desktop sidebar loading does not appear over the mobile navigation.

### 6. Permissions and error handling

1. As Owner, edit an Operations account. The misleading editing switches should be absent; the access explanation should be visible.
2. Confirm the Operations user can still see only assigned trips and their permitted tasks/attendance. They must not gain invoice, payment or internal quotation access.
3. In a local/test environment only, temporarily simulate a database outage. The affected screens should show a retryable service message, not a host, URI, collection/index details or driver stack trace. Restore the connection before other checks.
4. Cause a duplicate customer conflict using fictional data. Expect a clear conflict message without database index details. No duplicate should be inserted.
5. Inspect an API success and error response in browser Network tools. Cache-Control should contain private, no-store.

## Full workflow regression to complete before release

Use the existing role guides and production-like scenarios for detailed sample data. Check these linked steps after the fixes above:

1. Owner/Sales creates a customer, captures an enquiry and assigns the correct Sales lead. Assigned Sales sees it; unrelated Sales does not.
2. Record a call and a next follow-up. Check the task, notification, completion note and date filters.
3. Request a quotation. Confirm enquiry data prefills. Apply a template, edit it and save. Check optional dates, hidden price, GST included/extra and visible final totals.
4. Owner approves; Sales downloads, manually shares and marks it sent. Record changes, prepare a revision and approve it again. The previous version must stay unchanged.
5. Accept the latest version. Create/open the existing booking. Repeat the action and confirm it does not create a second booking.
6. Confirm dates and travellers. Create an invoice draft, edit it, cancel unsaved changes, save, preview and issue. Invoice and agreed final total must match. Verify GST in the actual PDF as well as the screen.
7. Record a partial payment as Sales. It must await Owner verification. Verify, then reverse a fictional payment and compare booking, customer, reports and Payments totals.
8. Make an agreed date/price/package change using the supported workflow. Verify customer confirmation, history, totals and the accepted quotation link. Preserve original issued invoices.
9. Assign the Owner/Sales coordinator. Review inherited trip details, create a voucher, issue it and make a revision. Check dates, passenger counts, hotel/flight rows, PDF layout and old-version history.
10. Complete a fictional trip with a balance outstanding. Trip completion must not erase the balance or record a payment.
11. Cancel another paid fictional booking. Check the fee, refund due, pending-refund state and stopped trip work. Record partial and final payouts; only actual payouts reduce refund due.
12. Reverse a cancellation payout and check that refund work reopens. Test restore cancellation separately; existing posted payments and refund history must remain auditable.
13. Compare dashboard/report totals with the underlying filtered records and currencies. Check downloads from Booking → Documents as well as the existing individual buttons.
14. Check attendance for Owner and staff: date selection, personal period view, location denial, poor accuracy, office boundary, holidays, offsite requests, correction approval and approved-history labels.
15. Check account request/activation, inactive users, role changes, last-Owner protection, session persistence after server restart and logout. Check denied access by using direct URLs, not only hidden sidebar links.
16. Import fictional customers/enquiries with valid, invalid and duplicate rows. Verify the review step and that imported work does not start active reminders unexpectedly.

## Checks performed for this update

- `npm run typecheck` passed. Targeted ESLint checks for the changed application files, routes, configuration, scripts and new helper regression file passed. Scoped `git diff --check` passed.
- Browser, workflow, automated test suites, production build, production environment validation, live database checks and physical-device testing were not run for this update.
- The new helper regression file is ready to run later with `npm run test -- tests/production-review-helpers.test.ts`.
- Existing user-guide verification observations describe the earlier review. The resolved observations listed above are superseded by this change report; they should not be read as remaining confirmed defects.

## Still required before production sign-off

1. Complete the manual checks and record pass/fail with screenshots for failures. The earlier checklist was not proof that all functions work.
2. Run the appropriate automated suites, navigation checks and a production build against a safe test setup. Review failures rather than treating a successful compile as workflow approval.
3. Verify production secrets and database access, private Blob access, HTTPS cookie/session behaviour, scheduler authentication and actual reminder delivery. No credentials were changed here.
4. Verify an Atlas backup can be restored, error monitoring is available and a rollback procedure exists.
5. Rotate any database/authentication credentials previously pasted into chat if you have not already replaced them. Update the application configuration after rotation.
6. Review current dependency security advisories before release. This update did not install dependency upgrades or perform a fresh advisory audit.
7. Check real phone browsers/PWA navigation, PDF page breaks and long tables, large filtered exports, poor networks and repeated clicks. Mobile responsiveness has not been visually certified for every screen in this update.

Deployment remains manual. Do not run a demo seed/reset against production or delete real customer/payment history to prepare for release.
