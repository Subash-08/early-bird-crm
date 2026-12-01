> Current workflow update: Owner and Sales are the active workflow. Supplier, vehicle, incident and driver-execution screens are deferred. Use [Simple Trip coordination](simple-trip-coordination.md) for current trip tests; advanced scenarios below retain historical/backend test coverage.

# Updated demo test guide

The reset installs 45 scenarios, with A and B examples for each: 90 fictional customers and 68 bookings. A uses Kerala package data; B uses Bali package data. Existing user accounts, passwords, agency settings and unrelated records are preserved. Demo invoices and receipts save their document data and generate a PDF on download, avoiding duplicate PDF files in MongoDB. Existing real issued documents remain unchanged. No customer messages are sent. These are examples for testing, not real supplier confirmations.

## What the pages mean

- **Bookings** is the main list of accepted trips. Open a booking for dates, invoice, payments and trip details.
- **Coordination started** means the coordination stage has started. Service confirmations are optional records and have a separate count. It does not mean the customer has not accepted.
- **No optional services recorded** replaces the confusing 0/0 counter. Add service records only when useful, or use Owner completion with a reason when the real trip is complete.
- **Booking changes** shows the same accessible bookings, with request counts. Use it for agreed trip changes, cancellation and refunds. Ordinary edits to contact details or invoice wording are not new change requests. Applied package changes retain the original quotation.
- **Payments** shows verified receipts, amounts awaiting verification, balance due, approved refunds still due, refunds paid and customer credit. It is not a daily cash drawer. Amounts in different currencies are kept separate. Filters apply to both the list and totals. Dates mean booking creation dates.

## Before testing

1. Refresh each logged-in browser. Use your existing Owner, Sales and Operations accounts; passwords have not changed.
2. Search by the quotation or booking number below. Customer names start with Test and the case number. Old demo links may no longer work after replacement.
3. Use A for the normal path and B for rejection, cancellation, invalid input or a second browser. Do not reset during a test session; reset restores the original examples and removes later work linked to them.
4. All examples belong to the first active Sales account. Driver examples use existing active Operations accounts when available. If there are none, they use an external provider. No accounts are silently created.
5. Seeded dates are relative to the day of reset. Some quotations deliberately have no dates, no price, expired validity or incomplete fields. These are intentional test cases.

## One complete customer journey

1. Sales opens **EB-Q-TEST-03A** and edits the itinerary, then saves. Owner reviews and approves.
2. Download the approved package and explicitly mark it sent. Record customer acceptance. Create the booking once.
3. Open the new booking. Confirm travel dates if needed and review travellers and billing details.
4. Owner edits the invoice draft. Compare live preview and PDF. Correct missing company information in Invoice template. Save, then issue only when the total matches the agreed booking.
5. Sales reports a partial payment. Owner verifies it. Check Payments and customer profile. Verify the remaining payment and download receipts.
6. Choose a coordinator if required. Reuse package details; service confirmations are optional. Complete the real trip using the appropriate Owner completion action.
7. For a later change, use Booking changes. Owner reviews, then record customer acceptance before application. Check the updated booking amount, balance and invoice handling. Preserve issued invoice history.

## Scenario checklist

For each row, test both A and B. Booking numbers are present from case 12 onward.

| Case | Starting page | What to do | Expected result |
| --- | --- | --- | --- |
| 01. Quote requested<br>EB-Q-TEST-01A / 01B | Quotations | Sales opens the requested quote and saves a draft. Owner opens the same record. | Both see the saved package; Sales cannot approve. |
| 02. Draft missing details<br>EB-Q-TEST-02A / 02B | Quotations | Owner tries approval, then fills the highlighted missing stay details. | Approval explains the missing section; saving alone does not approve. |
| 03. Draft ready<br>EB-Q-TEST-03A / 03B | Quotations | Owner previews, saves if changed, approves and downloads. | One approved version and a working PDF; no duplicate number on repeat clicks. |
| 04. Approved priced<br>EB-Q-TEST-04A / 04B | Quotations | Download and explicitly mark as sent. | Download alone does not record sending; sent status is visible after confirmation. |
| 05. Approved without price<br>EB-Q-TEST-05A / 05B | Quotations | Preview the package without prices. Try the acceptance/booking action. | No price is printed; a priced revision is required before creating a paid booking. |
| 06. Sent to customer<br>EB-Q-TEST-06A / 06B | Quotations | Record customer acceptance with the displayed package total. | Accepted quote offers booking creation; repeated conversion returns the existing booking. |
| 07. Customer on hold<br>EB-Q-TEST-07A / 07B | Quotations | Review the hold reason and reschedule follow-up. | Package is on hold, with a follow-up; no accidental booking. |
| 08. Customer wants changes<br>EB-Q-TEST-08A / 08B | Quotations | Create a revision, edit sightseeing, save and approve it. | New version preserves the previous agreement and PDF. |
| 09. Customer declined<br>EB-Q-TEST-09A / 09B | Quotations | Review the rejection reason; create a revision only if the customer returns. | Declined quote is not converted to booking. |
| 10. Quote expired<br>EB-Q-TEST-10A / 10B | Quotations | Try sharing or accepting the expired quotation. | Expired terms require a fresh approved revision. |
| 11. Accepted not booked<br>EB-Q-TEST-11A / 11B | Quotations | Create booking, then click conversion again. | One booking, linked to the accepted version. |
| 12. Booked dates pending<br>EB-Q-TEST-12A / 12B; EB-BK-TEST-12A / 12B | Bookings | Open Overview, confirm first travel dates, save and reopen. | Dates appear on booking and linked enquiry; accepted PDF remains historical. |
| 13. Booked unpaid<br>EB-Q-TEST-13A / 13B; EB-BK-TEST-13A / 13B | Bookings | Open Payments; report a partial customer payment. Owner verifies it. | Reported money awaits verification, then received and balance update once. |
| 14. Payment awaiting review<br>EB-Q-TEST-14A / 14B; EB-BK-TEST-14A / 14B | Payments | Choose Awaiting verification. Owner verifies one example and rejects the other with a reason. | Verified money changes balance; rejected money does not. |
| 15. Partly paid<br>EB-Q-TEST-15A / 15B; EB-BK-TEST-15A / 15B | Payments | Open booking and download receipt. Add the remaining payment and verify it. | Partial balance reaches zero; receipt belongs to this booking. |
| 16. Fully paid<br>EB-Q-TEST-16A / 16B; EB-BK-TEST-16A / 16B | Payments | Compare paid booking, customer profile and Payments totals. | Zero due and the same verified amount across screens. |
| 17. Customer overpaid<br>EB-Q-TEST-17A / 17B; EB-BK-TEST-17A / 17B | Payments | Inspect Customer credit and request a refund. | Overpayment appears as credit; it is not treated as new trip income. |
| 18. Refund approved<br>EB-Q-TEST-18A / 18B; EB-BK-TEST-18A / 18B | Booking changes / Refunds | Record an actual refund smaller than the approved refund. | Refund due falls by the amount paid; refund history is retained. |
| 19. Refund partly paid<br>EB-Q-TEST-19A / 19B; EB-BK-TEST-19A / 19B | Booking changes / Refunds | Pay the remaining approved refund. | Refund due becomes zero without deleting the first refund. |
| 20. Refund paid<br>EB-Q-TEST-20A / 20B; EB-BK-TEST-20A / 20B | Booking changes / Refunds | Review the completed refund and try paying it again. | No remaining refund is payable; original receipt and refund history remain. |
| 21. Cancelled no payment<br>EB-Q-TEST-21A / 21B; EB-BK-TEST-21A / 21B | Bookings | Inspect the cancelled trip and try starting coordination. | Cancellation remains final; no payment or trip work is fabricated. |
| 22. Cancelled fee due<br>EB-Q-TEST-22A / 22B; EB-BK-TEST-22A / 22B | Payments | Inspect cancellation fee due; record and verify only that fee. | Balance reflects the retained charge, not the old package price. |
| 23. Cancellation pending refund<br>EB-BK-TEST-23A / 23B | Booking changes / Refunds | Review the unpaid approval in A or the partial payout in B. Record the last payout, or use Undo cancellation. | Final payout marks the trip Cancelled. Undo restores travellers and keeps paid money in history. The old voucher remains historical. |
| 24. Completed without setup<br>EB-Q-TEST-24A / 24B; EB-BK-TEST-24A / 24B | Bookings | Inspect completed trip without service setup. | Owner completion note is visible; unpaid balance is still collectible. |
| 25. Completed with records<br>EB-Q-TEST-25A / 25B; EB-BK-TEST-25A / 25B | Bookings | Inspect completed trip with service records and receipts. | Completion preserves confirmed services and financial history. |
| 26. Coordination no services<br>EB-Q-TEST-26A / 26B; EB-BK-TEST-26A / 26B | Trip coordination | Open trip with no services. Use Owner completion with a reason if appropriate. | No optional services recorded is clear; optional setup does not prevent manual completion. |
| 27. Coordination draft services<br>EB-Q-TEST-27A / 27B; EB-BK-TEST-27A / 27B | Trip coordination | Open an existing draft stay and confirm it with a reference. | Optional service confirmation count changes; booking and payment status stay separate. |
| 28. Coordination confirmed services<br>EB-Q-TEST-28A / 28B; EB-BK-TEST-28A / 28B | Trip coordination | Review confirmed stays, then compare Bookings and Booking changes. | All pages show the same booking stage and consistent service count. |
| 29. Change pending Owner<br>EB-Q-TEST-29A / 29B; EB-BK-TEST-29A / 29B | Booking changes | Owner reviews the submitted change. | Approve moves to customer decision; reject records a reason without applying it. |
| 30. Change pending customer<br>EB-Q-TEST-30A / 30B; EB-BK-TEST-30A / 30B | Booking changes | Sales records customer acceptance or decline. | Only accepted, applied changes alter the agreement; decision remains in history. |
| 31. Change declined<br>EB-Q-TEST-31A / 31B; EB-BK-TEST-31A / 31B | Booking changes | Review the rejected change and submit a corrected request. | Rejected request stays in history and does not silently alter the booking. |
| 32. Change applied<br>EB-Q-TEST-32A / 32B; EB-BK-TEST-32A / 32B | Booking changes | Review applied pickup change and linked booking. | Applied history is visible and original quote remains available. |
| 33. Package revision draft<br>EB-Q-TEST-33A / 33B; EB-BK-TEST-33A / 33B | Quotations / Bookings | Finish the draft revision and use the existing approval/customer decision flow. | Pending revision is clear; do not create a second booking for the same trip. |
| 34. Invoice draft mismatch<br>EB-Q-TEST-34A / 34B; EB-BK-TEST-34A / 34B | Bookings / Invoice | Try issuing the mismatched draft, then correct its total or use an agreed booking change. | Issue is blocked on mismatch; draft save and Cancel edits remain available. |
| 35. Payment rejected<br>EB-Q-TEST-35A / 35B; EB-BK-TEST-35A / 35B | Bookings / Payments | Read the rejected payment and submit a corrected payment with a different reference. | Rejected amount is excluded from collected totals. |
| 36. Payment reversed<br>EB-Q-TEST-36A / 36B; EB-BK-TEST-36A / 36B | Bookings / Payments | Inspect the reversed payment and enter a valid replacement if actually received. | Reversed amount is excluded from collected totals; reversal is not repeated. |
| 37. Driver assigned<br>EB-Q-TEST-37A / 37B; EB-BK-TEST-37A / 37B | Trip coordination | Assigned driver opens the trip; another unassigned driver tries the same link. | Assigned driver sees duty details; unassigned account cannot access private booking data. |
| 38. Driver trip in progress<br>EB-Q-TEST-38A / 38B; EB-BK-TEST-38A / 38B | Trip coordination | Assigned driver updates the ongoing trip, then completes duty. Owner completes booking when appropriate. | Driver duty and overall booking completion remain distinct. |
| 39. Open trip incident<br>EB-Q-TEST-39A / 39B; EB-BK-TEST-39A / 39B | Trip coordination | Review the open delay incident; add resolution. | Incident history is retained and unresolved warning clears only after resolution. |
| 40. Refund request awaiting Owner<br>EB-Q-TEST-40A / 40B; EB-BK-TEST-40A / 40B | Booking changes / Refunds | Owner reviews the pending refund request. | Approval reserves the available customer credit; rejection does not pay money. |
| 41. Refund request declined<br>EB-Q-TEST-41A / 41B; EB-BK-TEST-41A / 41B | Booking changes / Refunds | Inspect rejection and submit a corrected refund request if justified. | Rejected request is visible and excluded from approved refund due. |
| 42. Invoice correction draft<br>EB-Q-TEST-42A / 42B; EB-BK-TEST-42A / 42B | Bookings / Invoice | Open the correction draft, preview, cancel edits, then save an intentional correction. | Previous void invoice remains historical; draft has its own version and only valid totals issue. |
| 43. Partial cancellation<br>EB-Q-TEST-43A / 43B; EB-BK-TEST-43A / 43B | Bookings / People | Review the remaining traveller and applied partial cancellation. | One guest is cancelled; remaining guest and adjusted total stay active. |
| 44. Revised quotation accepted<br>EB-Q-TEST-44A / 44B; EB-BK-TEST-44A / 44B | Quotations | Open versions 1 and 2, then the linked booking. | Version 1 is labelled Older version; version 2 is Accepted and the booking references version 2. |
| 45. Cancellation refund paid<br>EB-BK-TEST-45A / 45B | Booking changes / Refunds | Check the completed payout and historical voucher. Undo only after customer confirmation. | The booking is Cancelled with no refund left. Undo reactivates it and the paid refund still affects its balance. |

## Cross-page and safety checks

1. In Bookings and Booking changes apply the same status, staff and date filters. The matching booking stage must agree. A trip with no request should say No change requests.
2. In Payments test search, 20-row pagination, date range, empty results, pending-only, balance-only and refund/credit-only. Changing filters returns to page 1. Totals cover all matching bookings, not only the visible page.
3. Compare one partial payment, one cancelled refund and one reversed payment with their booking and customer profile. Verified collection excludes rejected/reversed payments; refunds paid are separate. Approved refund due is different from unapproved customer credit.
4. Sales can see only their assigned bookings and financial summary. Operations cannot open Payments or private invoice/refund APIs. Try direct links, not only sidebar visibility. Owner can see all agency records.
5. Try two browsers saving the same record, double-clicking approve/verify, repeating conversion, and changing filters during loading. The app should avoid duplicates and ask for refresh on stale versions.
6. Invoices: test no GST, split GST and IGST; note rows; decimal rounding; blank optional buyer GSTIN; long descriptions; Preview PDF; Cancel edits; dirty-tab warning; mismatch blocking; issued/void invoice history. Use deliberate fictional data and check final totals manually.
7. Quotations: optional dates, hidden price, one package total, long bullets, template edits, saved draft reopening, approved PDF, Older version, revision and rejection. No private internal notes should appear in customer PDFs.
8. Check customer profile, report filters, CSV and Excel after acceptance, payment and cancellation. Exported rows must match role access and chosen filters. Summary reports remain on-screen.
9. On a narrow phone screen check bottom navigation, filters, booking tabs, invoice editor/preview and refund actions. No action should be hidden behind fixed navigation.
10. Existing attendance, staff administration, imports and package-template tests remain in the complete acceptance guide. This reset does not fabricate attendance or alter login accounts. No finite sample set replaces validation, permissions and concurrency tests.

## Reset again only when you want to discard demo test work

From the project folder run `npm run db:seed-demo -- --replace-scenarios`. Requires `APP_ENV=development`. This replaces demo-linked records, including bookings derived from demo enquiries. Unrelated data and accounts remain. Default `npm run db:seed-demo` will not re-add the old fixtures after this matrix is installed. Deployment remains manual.
