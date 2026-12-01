# CRM workflow and performance update

## Customer names

Booking, quotation, trip coordination, booking changes, payments and Overview use the customer name near the reference where the role can already see it. Enquiry details keep the customer first. Names wrap on narrow screens. Operations gets the permitted trip lead from its assigned trip rather than the customer directory.

## Workflow fixes

- Reversing a posted cancellation payout reopens the refund and keeps travel stopped.
- A cancelled trip or trip pending refund pauses quotation revision approval, sending and customer replies. The original accepted quote remains available. An increased price must leave enough customer credit for existing refund commitments.
- Overview shows pending cancellations in Refunds instead of active trips. Refund and restore notifications open the related record.
- Unsaved enquiry and quotation edits show a confirmation when leaving the editor.
- Demo matrix 23A is waiting for its first cancellation payout, 23B has a partial payout, and 45A/B show a completed payout. Demo voucher history and cleanup use demo booking IDs. Review the matrix before resetting disposable demo data.

## Performance

- Booking lists skip payment and invoice histories. The detail page still loads both, with independent reads running together.
- Booking detail reuses the page's name lookup. Customer-name search runs in the scoped list queries. Quotation summary reads run concurrently.
- A newer workspace request cancels the obsolete browser request. Role checks and private cache rules remain enforced on the server.
- Due reminders use indexed batches and persisted progress so a later run can continue the backlog. Apply database indexes during staging setup.

## Manual checks

1. Open Bookings on desktop and mobile. Confirm the reference and customer are on the first row and a long customer name wraps. Search for a customer in Bookings, Trip coordination and Booking changes.
2. In a disposable demo, open EB-BK-TEST-23A in Refunds. Record a partial payout, then record the balance. Reverse a posted payout through the normal review workflow and confirm the booking returns to Cancellation pending refund.
3. Start a quotation revision on an active booking. Confirm cancellation, then try to share the revision. Restore the booking and review its arrangements and voucher before reusing it.
4. Edit an enquiry or quotation. Use browser Back or the mobile navigation. Keep editing when the confirmation is declined. Save changes and repeat.
5. Open a refund notification and a restored-booking notification. Check the record and its tab. Run the approved staging reminder worker and check that the same task does not produce duplicate alerts.

## Remaining release checks

Use staging to validate the scheduled reminder worker, monitoring and backup restoration. Confirm the actual cover upload storage configuration if enabled. Check the main flows on Android Chrome and iOS Safari. No production deployment or existing booking mutation is part of this change.
