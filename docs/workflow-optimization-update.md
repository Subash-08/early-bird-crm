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
- A newer workspace request ignores obsolete responses and errors. Navigation cleanup invalidates the old request without raising an AbortError. Role checks and private cache rules remain enforced on the server.
- Due reminders use indexed batches and persisted progress so a later run can continue the backlog. Apply database indexes during staging setup.

## Manual checks

1. Open Bookings on desktop and mobile. Confirm the reference and customer are on the first row and a long customer name wraps. Search for a customer in Bookings, Trip coordination and Booking changes.
2. In a disposable demo, open EB-BK-TEST-23A in Refunds. Record a partial payout, then record the balance. Reverse a posted payout through the normal review workflow and confirm the booking returns to Cancellation pending refund.
3. Start a quotation revision on an active booking. Confirm cancellation, then try to share the revision. Restore the booking and review its arrangements and voucher before reusing it.
4. Edit an enquiry or quotation. Use browser Back or the mobile navigation. Keep editing when the confirmation is declined. Save changes and repeat.
5. Open a refund notification and a restored-booking notification. Check the record and its tab. Run the approved staging reminder worker and check that the same task does not produce duplicate alerts.

## Remaining release checks

Use staging to validate the scheduled reminder worker, monitoring and backup restoration. Confirm the actual cover upload storage configuration if enabled. Check the main flows on Android Chrome and iOS Safari. No production deployment or existing booking mutation is part of this change.

## Verification results

- All 127 automated tests passed in 28 files with a serial run using temporary MongoDB on drive D.
- TypeScript, lint and production build passed after the workspace AbortError fix.
- Mobile Chromium displayed a long customer name on booking, quotation, enquiry, trip coordination and booking change detail pages without page overflow at 320 pixels.
- Customer-name search and suppression of outdated request responses passed browser checks.
- Refund notifications opened the exact booking and Refunds tab. Same-booking tab links worked.
- Mobile Chromium browser Back passed for enquiry edits and quotation text still in its inline editor. Declining kept edited values and accepting returned to the list. The Navigation API prevents the browser traversal before the editor unmounts, with popstate and unload fallbacks for other browsers.
- The updated Owner/Sales/Operations browser smoke passed, including mobile navigation, supplier bill review, payment submission, reports, cross-role access rejection, offline status and login outage wording. Run npm run test:smoke after a build. Run npm run test:navigation to repeat draft protection and refund alert tests.

Workspace cleanup no longer calls AbortController.abort. It invalidates the current request, and handlers ignore stale responses and errors. An obsolete network request can finish in the background.

Demo fixture code was updated. Existing development and production databases were not reseeded. Apply indexes with the normal database setup during staging rollout.

## Navigation acceptance follow-up

The final browser pass on 1 December 2026 resolved the two previous verification gaps. Changes in a focused quotation input are now registered as unsaved even before blur. Staging checks on Android Chrome and iOS Safari, scheduler monitoring and backup restoration remain release tasks.
