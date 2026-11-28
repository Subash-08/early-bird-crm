# GST, booking changes, trip coordination and navigation review

## What changed

- The quotation document editor now has GST in this price: Included in the total, Add GST to this price, No GST, or legacy Not specified. For a taxable choice enter GST %. The final customer total is shown before saving. GST is calculated once; prices added on top use whole-rupee GST rounding in the quotation.
- New bookings and accepted pre-issue/pre-coordination package revisions build invoice drafts from the saved GST choice. Included GST is extracted; extra GST is included in the final agreement. Draft calculations respect the invoice template's tax rounding. Invoice tax method initially uses CGST + SGST for explicit GST and remains editable; Owner must check tax method, place of supply and buyer/company details before issue. Existing approved quotations and issued invoices are not silently changed.
- The package preview and generated PDF show whether the final total includes GST. Hidden-price documents continue to omit price information. Old packages with no explicit GST choice keep their old behavior.
- GST-method-selected with zero calculated GST now produces a draft warning. Selecting a GST method does not itself set a positive GST rate on charge rows.
- One shared Next.js workspace layout now owns the app shell. Bookings, customer, enquiry, quotation, staff activity and other CRM routes retain the sidebar on client navigation. Fixed full reload links in trip details, Reports and previous quotation versions. Route-level duplicate loading screens were removed; the shell still shows content loading states. URLs remain unchanged.
- Owner trip completion from Trip coordination receives its pending-verification total too. Financial summaries are not exposed to Operations.

## GST examples

| Entered price | GST choice | Rate | Final customer total | Draft taxable amount |
| --- | --- | --- | --- | --- |
| 57,750 | Included | 5% | 57,750 | 55,000 |
| 55,000 | Add GST | 5% | 57,750 | 55,000 |
| 55,000 | Included | 5% | 55,000 | 52,381 with current whole-rupee rounding |
| 57,750 | No GST | 0 | 57,750 | 57,750 |

These are examples for the selected 5% rate, not advice on which tax applies to a real trip. If you enter 57,750 and select Add GST, the final total will exceed 57,750. Use Included when 57,750 is the final agreement.

## What the invoice links do

Open agreed quotation opens the quotation currently linked to this booking. Clicking does not alter it, approve a revision or change money. An editable new version is needed to change an approved quote. Before invoice issue/coordination, acceptance of a revised package can update this same booking and draft invoice. After issue/coordination, apply any price/date change through Booking changes before matching a revised package to the updated terms. Terminal/closed booking restrictions remain.

Request agreed price change opens this booking's Booking changes page. Clicking does not change money. Assigned Sales submits a request; a different Owner reviews; the customer's confirmation is recorded; only an applied request changes the booking agreement. Issued invoices and original quotations remain historical.

A 57,750 booking with a 55,000 invoice draft often needs the missing 5% on its charge row, not another price request. Check tax method, GST rate, TCS and calculated grand total first. The current test booking has moved past that draft state, as noted below.

## Read-only check of existing examples

At the time checked:

- EB-BK-2026-0004: Trip completed, agreement 57,750, received 57,750, balance 0, invoice Issued, no booking change requests. The issued invoice has CGST + SGST selected but its charge rate and GST amount are zero. Matching the grand total does not prove GST was itemized. No issued document or test transaction was altered by this update. Verified payments prevent ordinary invoice voiding; do not delete payment history to edit it. Use fresh records to test the new GST behavior.
- EB-BK-TEST-44B: Bali, Ready for coordination, total 54,350, received 0, invoice Draft, no requests. Use this for the booking-change test.
- EB-BK-TEST-13A: Munnar and Alleppey, Ready for coordination, total 51,200, received 0, invoice Draft, coordination not started. Use this to start coordination.
- EB-BK-TEST-37A: coordination started, total 53,600, invoice Issued and a sample driver assignment. Use this for optional driver/privacy checks.

## Test 1 — fresh GST quotation through invoice

1. Sales creates a fresh enquiry for an existing test customer: Munnar and Alleppey, 2 adults, 1 double room, hotel/private car/sightseeing, Kochi airport pickup and drop-off, unknown travel dates and a follow-up tomorrow. Request a quote and use the Kerala template.
2. In the document Package price enter 57,750. Select GST included in the total, rate 5. Expected final total remains 57,750. Save and send to Owner for review.
3. Owner reviews, approves and downloads the PDF. Check the final total and Includes 5% GST note. Sales marks sent and records customer acceptance.
4. Open the same resulting booking Invoice tab. Expected taxable 55,000, GST 2,750, grand total 57,750. Review tax method/place of supply and billing details. Do not add GST to 57,750 a second time.
5. Save/preview and compare the PDF before issue. Report and verify 20,000: balance 37,750. Verify another 37,750: balance 0.
6. Repeat with another enquiry or draft: enter 55,000, choose Add GST, rate 5. Expected final quote and invoice total 57,750. Preview/save only if you do not need another booking.
7. Edge checks: Included with missing/zero rate should show validation; hidden price should not print amount/GST pricing text; a legacy Not specified quote should not invent a GST rate; No GST should add no GST. Try a wrong invoice total: issuing remains blocked.

## Test 2 — Booking changes using EB-BK-TEST-44B

Use existing Owner and assigned Sales sessions. Do not use the already completed first test trip for this normal active-trip test.

1. Owner and Sales open EB-BK-TEST-44B in Bookings. Confirm starting total 54,350, received 0, balance 54,350. If the record has since changed, use the values displayed or an untouched paired example.
2. Sales opens Changes & cancellation, then Request a change or cancellation.
3. Choose Change trip details. Enter revised booking total 59,350, effective date today. Leave date changes blank. Description: Upgrade Bali hotel. Reason: Customer requested a better hotel. Submit for review.
4. Expected status Pending review. Booking amount stays 54,350. A second pending request should be blocked.
5. Owner opens the same request and chooses Approve change, adding a review note. Expected Awaiting customer. The old agreement still remains until customer confirmation.
6. Sales records Customer accepted with reference TEST-44B-CUSTOMER-YES. Expected Applied. Booking total 59,350, received 0, balance 59,350. Open printable adjustment and check the old/new amounts.
7. Refresh Bookings, Booking changes and the customer profile. The request count/history appears and stages agree. Old quotation remains historical; ordinary invoice edits do not become extra change requests.
8. Review the invoice draft and set its charge/tax settings to the revised final agreement before issuing. A booking change does not silently rewrite issued PDFs. If the detailed package also needs the hotel change, create a revised quotation matching the applied terms, obtain Owner approval/customer acceptance and keep this same booking.
9. Alternative branch using EB-BK-TEST-44A: submit a pickup-only change keeping its displayed amount/dates. Owner rejects it. Amount/dates stay unchanged and rejection stays in history. Alternatively Owner approves and customer declines; again no application.
10. Other checks: Owner cannot approve their own request; unrelated Sales/Operations are denied; stale approval/repeated acceptance cannot apply twice; cancelled/closed restrictions hold. A completed trip with no requests correctly displays No change requests; this is not a list of all field edits.

## Test 3 — Start Trip coordination using EB-BK-TEST-13A

1. Owner opens EB-BK-TEST-13A. Check the accepted package, dates, travellers and billing details. Review the draft invoice at its displayed 51,200 final total and issue it using the intended test tax settings. Starting coordination before the required invoice/review should be blocked.
2. Sales may report a test 20,000 advance, reference TEST-13A-ADVANCE; Owner verifies it. Expected balance 31,200. Follow any mandatory advance rule or explicit Owner exception shown; reported/unverified money does not count as verified advance.
3. Owner opens the booking Trip tab. Who will coordinate? Choose Owner or Sales lead, then choose the assigned Sales lead User. Select Start service checklist.
4. Expected Coordination started and a coordinator task/notification. The booking now appears in Trip coordination. Starting again should not duplicate coordination setup.
5. Open it in Trip coordination. Trip overview reuses the accepted quotation's stays, transfers and daily plan. No need to type the itinerary again.
6. The page now shows the coordinator, travellers, stays, transfers and daily plan from the accepted quotation. Suppliers, Vehicles, Incidents, service entry and setup/checklist tabs are deferred and no longer shown. There is no separate registry to maintain for these package details.
7. For a hotel, transfer or itinerary change, open the linked quotation, create a revised version, edit it, save and request Owner review. Owner approves and customer accepts. The same booking's accepted package is updated. Price/date changes after invoice issue or coordination still need Booking changes first; keep the revised quotation consistent with those applied terms.
8. If Operations staff are assigned, their browser shows only assigned trips and operational package fields. Prices, invoice/payment data and internal notes are excluded. Staff contact the Owner/Sales lead for changes rather than editing a second itinerary.
9. Complete the real or fictional test trip using Owner Mark trip completed and a completion note. With 31,200 due, first use Open payments or explicitly acknowledge collection remains open. Completion must retain the due amount. Supplier/vehicle/service setup is not needed for the simple Owner-confirmation route.
10. Check customer profile, Payments, Bookings and change history after completion. Do not treat Completed as Paid. Existing advanced records are retained for later; they are not deleted or required by the simple UI.

## Navigation and phone checks

Open the 44B booking → Back to bookings → another booking → View accepted quotation → previous version / quotation list → Reports record links. The sidebar should stay mounted, its scroll position should remain and only the main content should load. Direct reloads still load the app normally. On phones verify bottom navigation, More, tax selector, filters and booking tabs. Wide document/table previews may scroll inside their panel.

## Verification

113 automated tests passed across 25 files, including GST arithmetic/rounding, booking creation, booking-change review/cancellation/refunds, Operations permissions/scheduling and financial history. Additional linked profile/completion checks passed after the final warning update. A read-only browser check confirmed the same sidebar and document survived five booking/quotation/list navigations. Build/TypeScript and lint checks were run. Phone GST controls passed with no page overflow or JavaScript errors. Five navigation checks preserved the same sidebar and browser document. Trip coordination was subsequently simplified as described above; its role/layout checks are included in the handover. The read-only browser harness supplies server query results and does not replace authentication/production manual acceptance. No real booking totals, payments or issued PDFs were changed. Deployment remains manual.
