# Simple Trip coordination

The current screen no longer has Suppliers, Vehicles, Incidents, service arrangements, copy-services buttons, document setup or readiness tabs. These features are deferred. Their existing records and protected backend logic remain for future use; they are not part of the current normal UI.

## Current roles

Owner and Sales are the current operating roles. New coordination only offers active Owners and the assigned active Sales lead. Operations remains optional for a later phase; existing accounts/assignments are preserved and not required. No supplier, vehicle or driver assignment is needed.

## Flow

Customer enquiry → Quotation/package → Owner approval → Customer acceptance → Booking → Invoice/payment review → Choose coordinator → View accepted trip plan → Owner confirms trip completed.

Package change → New quotation version → Edit the package → Send to Owner for review → Owner approves → Record customer acceptance → Existing booking/trip uses the revised package.

If price or confirmed dates change after invoice issue or coordination starts, use Booking changes for approval and customer confirmation first, then make the revised package match. The original quotation and issued invoice remain historical. Do not create another booking for the same changed trip.

## What the page shows

- Booking number, destination, dates and status.
- Coordinator and traveller contact information permitted for that role.
- Stays/room details, transfers and day-wise itinerary from the accepted quotation.
- A warning while a revision is pending; the old accepted plan remains until the new agreement is accepted.
- Owner/Sales links to the accepted quotation, booking and booking changes.
- Owner trip completion with a note and payment attention check. Completion and payment status stay separate.

Operations staff see only assigned trips and a server-allowlisted trip plan. They do not get package prices, invoice/payment fields, passport/PAN, supplier costs or internal notes. They ask the coordinator for changes. Owner and authorized Sales edit the quotation; Owner approves it.

## Manual test

1. Owner opens EB-BK-TEST-13A in Bookings. At review it has total 51,200, no collected payment and a draft invoice. Review billing/tax settings and issue the intended test invoice. A customer payment can be reported by Sales and verified by Owner before travel; use any advance requirement shown.
2. In Trip choose Owner or Sales lead, select User, then Start coordination. The coordinator receives a task/notification. Repeating does not create another release.
3. Open Trip coordination and this booking. Confirm there are no Suppliers/Vehicle/Incidents/service setup tabs and no requirement to attach a supplier or car. Stays/transfers/days should match the accepted package.
4. Sales creates a revised quote with a changed hotel and sightseeing stop, keeping the accepted total and confirmed dates for this test. Save and send for Owner review. Before acceptance the trip should still show the old accepted plan and a pending revision notice.
5. Owner approves; Sales marks sent and records acceptance. Open the same booking and Trip coordination. New hotel/itinerary should appear; booking number, payments and historical invoice stay intact.
6. For a price/date change use Booking changes first because coordination has started. Owner reviews, customer acceptance applies it, then revise the package to match. Resolve the pending change before completing.
7. Owner marks the fictional trip completed with a note. If money remains due/unverified, Open payments or explicitly acknowledge that collection stays open. No automatic receipt is created and the balance remains.
8. Current manual acceptance focuses on Owner and Sales. If you later use a preserved Operations assignment, that role can view only a trip actually assigned to that account. It must not get invoice/payment links or prices. Unassigned staff cannot open the trip by URL.
9. On phone test list → trip detail → quotation/booking links and Back. The sidebar/bottom navigation should remain stable, and content should not overflow the page.

Use fresh or untouched examples if these seeded records have since been changed. No production deployment was performed.


## Verification

The final workflow suite passed 113 tests across 25 files, including role-safe operational data and coordination without supplier/vehicle setup. Build/TypeScript and lint passed. The final live-data visual review encountered a MongoDB connection timeout; isolated Owner/Sales fixture checks verify the screen layout without mutating real records. Existing accounts, payments, suppliers and vehicles were not changed or deleted.

The isolated browser review passed 8 Owner/Sales checks at phone, tablet and desktop widths, with no JavaScript page errors. It confirmed advanced controls are absent and coordinator choices exclude Operations.
