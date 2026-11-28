# Booking, payments and demo update — 28 November 2026

## What changed

- Pending confirmation and the older Operations released display as Coordination started. Stored business statuses remain compatible. This is separate from the customer's acceptance and payment status.
- Trip coordination shows No optional services recorded when there are none. Otherwise it shows how many optional service records are confirmed.
- Bookings, Trip coordination, customer profiles and Booking changes use the same booking-stage label. Filters cover coordination, trips in progress, completed trips and cancellations. Older coordination statuses match the same filter.
- Bookings is the main accepted-trip list. Page KPI counts are explicitly for that page. Completed/cancelled records do not count as active coordination.
- Booking changes keeps the same accessible bookings as Bookings and shows the number of change requests and requests awaiting action. Ordinary billing/contact edits do not become a change request. Use requests for customer-agreed package changes and cancellation; refunds remain linked to the booking.
- New Payments sidebar page at /payments shows verified receipts, pending verification, balances due, approved refunds due, refunds paid and customer credit. Owner sees agency bookings; Sales sees their assigned bookings; Operations is denied. Filter by customer/booking/destination, booking creation date, staff or financial condition. Totals cover all matching records, separated by currency; 20 bookings are returned per page. Refresh picks up payments recorded in another session.
- Added booking indexes for Owner and assigned-Sales creation-date queries. Payments calculates from verified payment and posted refund history and excludes rejected/reversed payments. Search text is escaped; invalid dates/pages return a useful error.
- Demo financial documents retain saved document data and generate their PDFs on download. Existing binary financial documents still work. No batch of duplicate demo PDF files is uploaded to MongoDB.

## Data replaced and verified

The configured development database now has 44 paired scenarios, 88 demo customers and 66 bookings. Three old demo bookings and their linked sample data were replaced. Accounts, passwords, agency settings, attendance and unrelated records were preserved. Old demo URLs can stop working. Search the new test numbers instead.

Examples span requested/draft/approved/sent/held/declined/expired/accepted/revised quotations; unknown dates; hidden prices; invoice draft mismatch and corrections; unpaid/partial/full/overpaid/pending/rejected/reversed payments; approved/partial/full/pending/rejected refunds; full and partial cancellation; manual completion; optional services; driver assignments; open incidents; and booking change review/customer decisions. Each scenario has A and B records. This is a broad workflow test set, not a claim that every possible input or concurrency case is represented by a sample row.

## Verified

- Full suite: 106 tests passed across 24 files.
- Production build and TypeScript checks passed; lint passed.
- Replacement tested repeatedly against an isolated MongoDB replica, including preservation of unrelated data and scoped financial totals.
- Read-only check against the configured database passed: 88 demo customers, 66 bookings, 66 payment-register bookings and two pending-payment examples. Version history and pending-change counts matched.
- Browser testing across all real role sessions remains a manual acceptance step. Deployment has not been performed.

## What to check manually first

1. Refresh your existing role sessions. Open Bookings and Booking changes with identical filters; their booking stages should agree. Open a change request and inspect its history.
2. Open Payments as Owner, then Sales. Compare totals with a partly paid booking and a refunded booking. Operations must not have this page or financial API access.
3. Search Test 14A / EB-BK-TEST-14A for a payment awaiting review. Verify it, refresh Payments and check the customer profile.
4. Search EB-Q-TEST-03A for the complete draft → approval → sent → customer acceptance → booking journey.
5. Search EB-BK-TEST-12A to confirm pending travel dates. Search EB-BK-TEST-34A for an invoice mismatch and EB-BK-TEST-33A for a pending package revision.
6. Search EB-BK-TEST-29A for Owner change review and EB-BK-TEST-30A for a customer decision. Use A/B for accepted/rejected alternatives.
7. Download an invoice and receipt from a seeded booking. Check that they match the saved customer, booking and totals.
8. Use docs/demo-scenario-matrix.html for all 44 cases, the end-to-end journey, role checks and phone checks. Open it in a browser; the Markdown version is also available.

## Reset command

Only when you want to discard demo-linked test changes, use npm run db:seed-demo -- --replace-scenarios. It requires APP_ENV=development. Avoid editing demo records while resetting them. To verify without modifying data use npx tsx --env-file=.env.local scripts/check-demo-scenarios.ts.
