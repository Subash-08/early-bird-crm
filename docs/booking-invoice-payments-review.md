# Booking, invoice and payment review

Updated 27 November 2026.

## Delivered flow

Owner approves quotation → Sales sends PDF and marks sent → Customer accepts → Record acceptance & open booking → Review billing → Edit invoice draft → Preview saved PDF → Issue invoice → Record payments → Owner verifies → Receipt and balance update.

A retry reuses the booking. If acceptance succeeds and booking creation fails, the accepted quotation offers Create booking for retry. Draft PDF preview does not allocate an invoice number.

The booking page provides Overview, People & billing, Invoice, Payments and Trip. Booking, invoice and payment statuses display together. Changes & cancellation opens the exact booking.

## Connected records

Customer profiles show authorized booking totals, verified receipts, payments awaiting verification, remaining balance, invoice status and refund information. The Customer & trip register displays and exports the same fields, with explicit currency and numeric Excel amounts. Operations cannot access booking finance. Sales enquiry membership alone does not give access to another Sales person's booking finances.

Summary reports count issued invoices and exclude cancelled upcoming departures. Reversed refunds do not count as paid refunds.

## Manual test

Use fictional records and separate Owner and assigned Sales browser sessions.

1. As Sales, open a Sent priced quotation. Select Customer accepted, enter an acceptance note, and Record acceptance & open booking. Check the matching customer, accepted quotation version and total. Reload and confirm one booking and one invoice draft.
2. As Owner, open that booking. Review People & billing. In Invoice change a description, save the draft, then Preview PDF. It should be labelled DRAFT INVOICE and UNISSUED. Confirm preview leaves the invoice unnumbered.
3. Try changing the invoice total away from the agreed booking total. The draft can be saved while you work. Issuing should be blocked with an explanation. Restore the correct total. Issue the invoice and download it. Confirm the invoice number appears once. Check that Sales can view permitted invoice data and cannot edit or issue.
4. As Sales, record a partial payment with received date, method, payer and reference. It should appear as awaiting verification. Received and balance should change only after Owner verification. Verify as Owner and download the receipt.
5. Record another payment. Reject it with a reason. Check the balance. Retry a submitted command and verify it creates no duplicate. Try a repeated transaction reference and a future received date.
6. Open the customer profile and Reports → Customer & trip register. Filter for this customer and compare invoice, received, pending and balance with the booking. Export CSV and Excel using the same filters. Excel amounts should be numeric with a separate currency.
7. Repeat with an unassigned Sales account and Operations account. Confirm they cannot retrieve this booking's money, invoice, receipt or evidence through direct URLs or exports.
8. As assigned Sales, open Changes & cancellation. Request Full cancellation and set the total cancellation fee. Enter reason, customer wording and supplier/service notes. The booking should remain active pending review.
9. As Owner, open the same booking. Review cancellation request, approve it, then record customer confirmation. Confirm Cancelled, retained issued invoice history and the new credit or fee balance. A customer decline must leave the agreement unchanged.
10. Review refunds. Sales submits a refund approval, Owner reviews it, then Sales records Refund paid and Owner verifies. Check refunded and remaining credit. Repeat with a partial refund and ensure excess refunds are rejected.
11. Check a cancelled booking with a payment waiting for review. Owner verification must preserve Cancelled. Owner can record an outstanding agreed cancellation fee within the remaining balance. Ordinary trip invoice editing and issuance are blocked.
12. Check partial cancellation, including one traveller remaining. Unaffected services should remain. Removing all active travellers should require full cancellation. An active trip segment must be resolved first.
13. Repeat the core flow on a narrow phone screen. Check the action buttons, tabs, invoice rows, keyboard, PDF links and navigation.

## Verification

The complete automated suite passed 103 tests across 23 files. TypeScript, lint and production build passed. Automated tests use disposable databases. An independent agent reviewed cross-screen access, cancellation and report/export coverage.

The existing separate-review rule remains in effect for cancellation and refund requests. With one Owner, Sales submits and the Owner reviews. Mixed currencies are displayed separately.

The isolated browser workflow also passed. It checked mobile Sales acceptance and payment submission, Owner draft editing and PDF preview, invoice issuance, payment verification and receipt, full cancellation review/customer confirmation, and the exact booking refund route. The test used disposable accounts and a disposable database on a temporary local port.
