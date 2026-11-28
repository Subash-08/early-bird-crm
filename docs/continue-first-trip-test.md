# Continue the first manual test — Sales revisions, GST and trip completion

## What changed

Sales who can work on the enquiry can create a revised quotation and edit its draft. Operations and unrelated Sales cannot. Owner can also revise/edit. Sales saves, then uses Send to Owner for review. This creates an Owner task and notification; it does not approve or generate an approved PDF. Only Owner approval makes the version shareable. Duplicate editable versions and stale saves remain blocked. Review tasks close on approval.

Trip completion now displays the balance due and money awaiting verification. Open payments lets Owner handle them first. Alternatively, Owner explicitly acknowledges that payment work stays open, enters a completion note and confirms. Server validation requires the acknowledgment for an unpaid/pending manual completion. No payment is automatically entered or verified, and completion does not clear the balance. Cancelled/completed trips, pending package changes and permission checks remain protected.

Invoice mismatch guidance explains that the agreed booking total is the final customer total. It offers the accepted quotation and booking-change links. No test booking amount or tax rate was silently changed.

## Your GST question

Your draft has a taxable charge of INR 55,000 and 5% GST, giving INR 57,750. The booking agreement is INR 55,000. The mismatch is therefore correct.

Choose the customer's actual agreement:

- INR 55,000 including GST: keep the quotation and booking total at INR 55,000. For a single charge, quantity 1, 5% GST, TCS 0 and the current default whole-rupee tax rounding, unit price INR 52,381 gives GST INR 2,619 and total INR 55,000. If invoice-template rounding settings differ, check the calculated grand total and PDF rather than assuming this example. Do not add GST twice.
- INR 55,000 plus GST: the customer's final agreed total is INR 57,750. Record customer agreement before increasing the booking. A quotation that displays one final package total should show INR 57,750, not a second taxable INR 57,750 with GST added again.

Rates here illustrate the 5% already used in your test, not a determination of which taxes apply to an actual trip.

## Continue your current booking

If INR 55,000 was the final agreed total:

1. Owner opens the current booking Invoice tab. Enter the inclusive-tax example above, save, preview, compare the breakdown and issue when the total equals INR 55,000.
2. Sales reports INR 20,000 with reference TEST-FIRST-ADVANCE. Owner verifies it. Received should be INR 20,000 and balance INR 35,000. Reporting without verification must not reduce the balance.
3. Try Mark trip completed. It must show balance INR 35,000. Open payments to record the remaining payment, or explicitly acknowledge keeping collection open if you are testing completion with unpaid money. Use only one outcome for this booking.
4. Normal route: Sales reports INR 35,000 using TEST-FIRST-BALANCE; Owner verifies. Received INR 55,000, balance zero. Choose the coordinator if needed, then simulate completion with an explicit fictional-test note.
5. Check Payments, customer profile, receipts and invoice links. Completion preserves the history.

If INR 57,750 is newly agreed and the invoice is still Draft and coordination has not started:

1. Open the accepted quotation from the booking. Create a revised quote and explain the tax-inclusive final-total correction.
2. Set its single package total to INR 57,750; preserve the correct dates, stays and itinerary. Sales saves, then sends it to Owner for review.
3. Owner reviews and approves. Sales sends the new PDF, marks it sent and records customer acceptance of the new final total.
4. Open the same existing booking. Its number must remain unchanged and its total should become INR 57,750. Previously verified payments must remain. Do not manually create another booking.
5. Revised acceptance can regenerate the invoice draft: reopen it, review tax settings, enter taxable INR 55,000 plus 5% GST, TCS 0, verify final INR 57,750, save, preview and issue.
6. Report and verify INR 20,000 and INR 37,750. Expected received INR 57,750 and balance zero. Complete the fictional trip with a note.

## What to do on Booking changes

This is the alternative when using the link you clicked, and is required first for price/date changes after invoice issue or coordination starts.

1. Use Sales, assigned to this booking. Choose Request a change or cancellation.
2. Change type: Change trip details. Revised booking total: 57750. Effective date: today. Leave dates blank if they are not changing.
3. What changes: Customer final total is INR 57,750, comprising INR 55,000 and INR 2,750 GST. Reason: Customer confirmed the additional tax amount. Do not claim this until testing the fictional customer confirmation.
4. Submit. Owner opens the same request and selects Approve change. The amount should still wait for customer confirmation.
5. Record Customer accepted with a call/message reference. Only then should the new booking total apply.
6. Review the same booking and its balance. If you also need an updated package PDF, revise the linked quotation to match the updated booking total and confirmed dates, get Owner approval and record customer acceptance. Preserve the old issued invoice; use the available invoice correction flow when required.
7. Do not submit both this route and a simultaneous quotation price change. Resolve one pending change before continuing.

## Next full test — dates/hotel change after booking

Use a new Bali enquiry for the same existing customer. Enter 2 adults, 1 room, Bali airport pickup/drop-off, hotel/transfers/sightseeing, and a follow-up. Prepare a package with final total INR 80,000 and dates 10–14 March 2027. Approve, mark sent, accept, create booking and issue the matching invoice. Report and verify INR 30,000.

1. Sales requests Change trip details: final total INR 90,000, dates 17–21 March 2027, reason Better hotel and customer leave changed.
2. Before approval check that total remains INR 80,000, received INR 30,000, balance INR 50,000.
3. Owner approves. Before customer acceptance check that the agreement has not silently applied.
4. Sales records customer acceptance. Expected final total INR 90,000, received INR 30,000, balance INR 60,000, updated dates.
5. Revise the linked package to match the new dates/total/hotel; Owner approves and customer accepts. The booking number stays the same, original documents remain historical and payments remain INR 30,000.
6. Review invoice correction/reissue; a historical issued invoice must not silently change. Record and verify the remaining INR 60,000.
7. Confirm no pending package/change request, then complete the fictional trip. Expected paid total INR 90,000, balance zero.

## Edge checks

- Sales sees Create revised quote on the customer-change quotation; unrelated Sales/Operations cannot call the revision action. Sales approval is denied even through the API.
- Save before requesting Owner review. Repeat review submission does not duplicate the same notification. Editing after submission requires another saved review request.
- A second revision while an editable version exists is blocked; old versions remain readable.
- An invoice with an intentionally wrong final total can be saved as draft but not issued. Cancel edits restores the saved version.
- Customer declines the proposed booking change: existing amount/dates remain. Use a separate B example or separate trip to test this branch.
- Pending verification does not count as received. Rejected/reversed payments do not count as collected. Refunds are not negative payment reports.
- With balance/pending verification, manual completion requires explicit acknowledgment. With zero balance but a pending payment, review still applies. Owner completion does not clear or verify money.
- A cancelled trip cannot be completed. A trip with a pending package/booking change must resolve it first. Double clicks and stale browser saves must not duplicate records.
- On a phone check revised-quote Save/review actions, invoice inputs, payment alert/checkbox and bottom navigation.

Validation: 107 automated tests passed across 24 files; TypeScript, lint and production build passed. Business acceptance using your actual role sessions remains manual. Deployment remains manual.
