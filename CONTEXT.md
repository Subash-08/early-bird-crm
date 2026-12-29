# Current project context

Updated: 4 November 2026

## Current state

Enquiries supports a filtered Excel download across every matching page, with the same search, status, source, lead and India-time last-updated date filters as the list. Exports use the agreed 13 columns, including enquiry creation date, assigned lead, next follow-up and remarks from enquiry notes/next action. Children keeps the saved count/ages text.

Customer form, customer detail and the enquiry Trip tab support the same customer PAN and passport numbers. Booking People separately holds payer PAN and each traveller’s passport number. The customer detail page shows saved trip requirements, follow-up and linked enquiries/quotations with role-scoped history. The list and report show the current booking action instead of a stale Create booking prompt. Invoice settings renders a sample PDF with the issued-invoice renderer and supports previewing unsaved settings.

Reports opens the Customer & trip register for Owner and Sales, with India-time creation-date filters and filtered or all-authorized CSV/XLSX export. Operations keeps its existing summary reports. Overview shows server-counted due and upcoming tasks, active enquiries and quotations, active bookings or assigned trips, and unread alerts. The dashboard and customer record open the exact role-scoped booking. Direct task and trip links do not depend on list pagination. Cloudinary and expanded historical imports are deferred.

The browser package preview and customer quotation/package downloads omit prices. Issued invoices retain billing lines and use the supplied Early Bird Vacations logo as the default. Quotation and invoice PDFs use the measured Letter grid from the agency reference. Sent quotes expose a separate Customer asked for changes action. Issued invoice downloads are available from Bookings, Customer details, and the linked accepted quotation.

The enquiry Activity tab shows the quotation request action beside Status. Quote approval lists the specific hotel and validity details to complete, with links to the right editor section. The browser package preview shows accommodation, meal descriptions, transport, day-by-day activities, extras and terms. Draft and approved package totals share the same calculation.

Newly approved quotes create bookings without payment tracking. The Owner can start coordination without a payment or issued invoice. Invoice generation remains available. Booking changes is the default at `/settlements`; historical payment-tracked bookings still show their legacy records. Operations can copy the accepted option's stays and transport into draft services. The development seed adds five reusable honeymoon templates derived from agency samples. See `docs/booking-operations-and-demo-update.md`.

The sidebar groups role-allowed pages under Travel desk, Daily work and Agency setup. Quote details open at `/quotations/[id]`; Owners manage reusable packages at `/package-templates`. New approved quotations omit advance and balance terms, with any advance handled in Bookings. Quote detail and enquiry detail display booking progress, and quote and enquiry-team alerts open the linked record. See `docs/workspace-and-quotation-test-report.md` for manual checks.

Newly generated quotation PDFs use the invoice-style grid and approval-time agency branding, with a separate detailed package PDF. The Owner can start a booking checklist with either the active booking lead (Owner is the fallback) or Operations staff. Agency-coordinated bookings can link a supplier or customer car without assigning an internal driver. See the rollout checks in `docs/enquiry-workspace-rollout.md`.

Existing enquiries open on a dedicated page. The Quote & package tab checks saved trip details, requests a quote, and opens linked versions. Follow-up inputs and activity history use India time. Staff with draft access can reuse package templates, and approved quotes offer a separate detailed package PDF.

Enquiries now support a lead, creator access, and additional team members, with Start, Trip, and Activity sections. The lead owns the single follow-up, collaborators can update the enquiry, and the Owner retains full access. The enquiry team can prepare quotation drafts; approval, private pricing inputs, and sharing permissions remain protected. See `docs/enquiry-workspace-rollout.md` for checks and remaining work.

Owners and Sales can add and select a customer from inside the enquiry drawer without leaving or clearing the draft. Quick entry uses the existing permission, contact validation and duplicate checks.

**Team & setup → View activity** opens an Owner-only page for the selected team member, with date filters for due tasks, logged completions and contact attempts, driver assignments, and attendance. Sales and Operations have **My attendance** with the same period presets and their own totals. Historical calls and completions without a dated event are not inferred.

The Owner attendance calendar now shows dated overviews and supports named office holidays. Staff can request off-site attendance with work location, hours, reason and an optional reference. Owner approval records off-site work as present without replacing original clock events; request notifications link back to Attendance.

Attendance includes an editable office map with a live radius preview and a staff map with an on-demand location preview. The preview is held in the browser; attendance checks still use a fresh location and the server's saved policy.
Attendance panels and forms adapt to narrow screens, with wide tables scrolling inside their own panels. The shared workspace loading skeleton now follows the mobile header and bottom navigation layout at phone widths.

Enquiry and task usability fixes now keep the selected customer name visible, prefer the active Sales user for new Owner-captured enquiries, label assignment clearly, send an explicit enquiry field allowlist, mark conditional follow-up/task-note requirements and convert Zod validation failures into plain user messages. The implemented role workflow is documented in `docs/enquiry-to-trip-role-workflow.md` with a browser-viewable chart in `docs/enquiry-to-trip-role-workflow.html`.

The complete local workflow covers enquiry, quotation, booking, verified advance, supplier/vehicle coordination, driver assignments, My trips, readiness/private documents, operational PDFs, incidents, collection/custody, gated trip completion, settlement, Owner-managed role transitions, filtered reports and CSV/XLSX exports. The responsive shell now includes fixed independently scrolling navigation and a privacy-safe installable PWA/offline fallback.

The visual system uses deep navy, sea blue, warm sand and coral with DM Sans and Lucide icons throughout the web application. It intentionally differs from the old green demo while keeping the clean, friendly density the user preferred.

The invoice workflow now includes an Owner-only versioned template, booking-specific billing/service addresses, HSN charge and note rows, CGST/SGST/IGST/TCS calculation, financial-year numbering, verified-payment summary, reference-style Letter PDF, optional travel summary, customer invoice history and audited renamed print copies that keep the original invoice number and data. See `docs/invoice-template-and-billing-plan.md` and `docs/invoice-template-manual-test.md`.

The main workspace now has App Router URLs for all 13 feature areas. The persistent desktop/mobile shell stays mounted during navigation, the content area has a route loading state, role-forbidden direct URLs are rejected, and the CRM snapshot API returns feature-scoped data. Query-aligned MongoDB indexes, stale-response protection, adaptive background refresh and deferred feature chunks reduce unnecessary work. See `docs/app-router-and-performance-optimization.md`.

Attendance Phase 1 is now an office-only module at `/attendance`: the Owner configures and monitors attendance but does not clock in, while active Sales and Operations staff can use a mobile-friendly, GPS-validated check-in/out flow. The server owns the timestamp, checks location freshness/accuracy/geofence, records immutable events, prevents duplicate daily sessions, supports Owner-reviewed corrections, in-app correction alerts, daily CSV export and relevant MongoDB indexes. The initial editable office pin is `11.780343, 77.7937358`; Owner must verify it before real use. See `docs/attendance-phase-1.md`. Field/trip attendance, offline writes, biometrics, payroll and tracking remain deliberately deferred.

Primary work queues now use bounded server pagination (10/20/50), server search and important status/assignee/date filters. Customer cards open an authorized `/customers/[id]` page instead of loading all customer history into the directory. Task edits send an explicit schema field allowlist. See `docs/optimization-and-detail-pages-report.md` and `docs/manual-test-with-current-accounts.md`.

## Confirmed business decisions

- Initial users: one Owner, one Sales executive and multiple Operations members.
- Owner and Sales coordinate leads and customer requirements; drivers cannot create quotations or confirm money.
- In-app notifications only; WhatsApp remains manual initially.
- Drivers do not routinely collect money. A future exception is reported to and verified by Owner.
- No fixed group-departure inventory.
- User adds all environment credentials manually.
- Issued invoice snapshots and PDFs are immutable. Renamed print copies are presentation copies, not new invoices.

## Release boundary

Code-level reporting, export, administration, PWA, health and production validation are implemented. External hosting/domain, production secrets, scheduled-job monitoring, Atlas backup/restore rehearsal and Cloudinary activation require the user's selected external accounts. Remaining historical supplier/package/traveller/booking/finance migration requires real source files and an approved accounting strategy; the available Confirmed Pax sheet is empty, so records must not be fabricated. Financial requests submitted by the only Owner require another reviewer; with one Owner, Sales submits for Owner review.

## Verification snapshot

- `npm run typecheck`: passed
- `npm run lint`: passed
- `npm run test`: unit/integration checks include invoice calculation and existing booking/payment regression coverage
- `npm run build`: passed with report, health and manifest routes
- Sample quotation, invoice and driver trip sheet PDFs visually inspected

## Next safe step

Follow `docs/complete-manual-acceptance-guide.md`. `npm run test:smoke` uses a disposable local database and production build on port 3105; it never seeds Atlas. Do not treat external activation gates or unfinished manual business acceptance as complete.

## Priced travel packages and demo walkthrough

New approvals freeze a priced itinerary. Versions retain one quotation number and a related EB-PKG reference. The Owner can revise the package before invoicing, including after customer acceptance. A revised agreement on a booked trip updates the same booking and archives the previous draft invoice and agreement. Issued invoices use Booking changes. New priced bookings track customer payments. Sales submits and the Owner verifies. The Trip coordination page is still needed for shared suppliers, vehicles and incidents. The register has compact CSV and Excel downloads. Summary reports are on screen.

See [Priced package walkthrough](docs/priced-package-walkthrough.md) for sample amounts, setup and role checks. Database setup installs an invoice-number index that supports multiple unnumbered drafts per agency.

A package may be requested with travel dates undecided and approved for sharing without dates, a validity deadline or a price. The Owner controls price visibility. A visible positive offer is required for acceptance and booking. New quotes get editable starter terms, and old drafts can fill empty terms on demand.

New quotation approvals verify PDF rendering and store a document reference instead of PDF bytes. Downloads generate the file from the approved snapshot. Existing binary-backed quotations retain their original download path.

The quotation editor reuses enquiry preferences and supports optional trip length, hotel nights, day pickup and duration, vehicle descriptions and local fees. The Bali demo template is undated and unpriced for Owner review. Quotation covers use private Vercel Blob. MongoDB stores the cover reference and metadata. Set a private store's BLOB_READ_WRITE_TOKEN in each environment that uses cover uploads. Approvals and downloads with a saved cover require access to that store.

Set up the package creates an editable day table plus optional stay and transfer blocks from one action. Reopening setup expands the existing structure without deleting entered rows. The day table prints with repeated headers and supports plain-text bullet and numbered lists in formatted notes.

The editable quotation document uses the same branded layout as preview and keeps native fields for structured values. Tiptap is loaded for the active narrative field. Its supported lists and text marks persist in the existing text fields and render in the quotation PDF. Use npm run db:seed-demo -- --packages-only --replace-bali-template to seed missing demo package templates and refresh only the seeded Bali template.

Quotation template selection starts blank. A different destination requires explicit confirmation and changes only the quotation. Staff are warned before replacing package sections or losing unsaved edits. The current Bali-style PDF opens with quotation and hotel tables and uses Day / Pickup Time, Tour Details, and Meals columns.

The development-only command npm run db:seed-demo -- --reset-quotations replaces all quotations for the configured development agency and their linked booking records in one transaction. Use it only for an agency containing sample records. It reuses the seeded customers and enquiries and rebuilds their quotation links, tasks, and a Kerala booking with invoice and payments.

The quotation editor now uses a single package selling total, removable optional term sections and movable-by-placement custom note boxes. Empty legacy cover references are accepted. Customer PDFs retain legacy approved option data and show one amount for a single-price package.

Quotation PDFs use the Early Bird Chennai letterhead when agency settings supply no address or contact. Development cover uploads use private local files under .earlybird/ when no Blob token is set. MongoDB still stores only the cover reference and metadata. Deployed cover uploads use private Vercel Blob and need BLOB_READ_WRITE_TOKEN. Local cover images are specific to the development computer.

Quotation details place sending, customer replies, revision and booking handoff above the document. Downloading does not mark a version sent. Older copies are labelled Previous version and remain available through customer history. Saving a quote or applying a template while it needs information preserves that status until staff resubmit.

Recording customer acceptance opens the new or existing booking; if the booking request fails, the accepted quote stays available for retry. Bookings link to a focused changes/cancellation screen. Draft invoice proofs use the issued layout with a draft title and do not issue or number a document. Customer payments and cancellation credits are tracked per booking. Payment review preserves cancelled and completed trip status.

Invoice drafts now edit on a ruled invoice document with template-controlled columns, buyer/delivery fields, bank details and totals. Buyer edits persist to booking billing details transactionally with the draft. Inapplicable/zero tax components are omitted from new PDF rendering and positive uniform rates are labelled accurately. Invoice settings can load the supplied reference company/bank details for Owner review before saving; existing settings and tax rates are not silently replaced.

Trip coordination starts on a compact accepted-package overview. Start trip setup creates the checklist and imports structured hotel/transport drafts when available. Supplier costs are collapsed. Customer replies include On hold with a 48-hour follow-up task. Active booked packages can be revised after invoice issue, with price/date changes routed through Booking changes first; accepting a matching revised package preserves the issued invoice and payment history and flags service review.

The normal development demo seed now adds EB-Q-DEMO-HOLD for the sample Aditi customer, with a full Bali package and a single follow-up task. Existing records are preserved on repeat runs. See docs/simple-quotation-to-trip-test.html for a viewable workflow and manual tests anchored to the verified Bali and Kerala booking records.

Booking list entries and create-booking actions open dedicated /bookings/[id] pages. Booking changes has Changes & cancellation and Refunds tabs, with advanced balance/history controls under More options, a single back link and explicit loading/failure states. Optional supplier/service notes no longer block simple change requests.

Invoice drafts use a single input model beside a live read-only preview. Unsaved invoice tab changes require discard confirmation, and page/reload navigation is guarded. The agreed booking total remains the billing authority; draft-vs-booking differences are explicit and restore/booking-change actions are offered. Customer payment reference and proof are optional, with Owner verification and idempotent submission retained.

Draft invoices may be saved with a different total while editing. Issue invoice continues to require the agreed booking total. Only agreed package/booking changes update booking balances.

Invoice Cancel edits is above the input/preview layout. Booking changes explains who acts next and suppresses duplicate requests while one is pending. Refund entry appears when a credit or approved refund exists. Accepted quotation preview shows its selected legacy option; future demo template labels use plain meal names.

Owner can explicitly confirm trip completion with a note without optional coordination records. This records completion method/note and preserves service and financial evidence; standard checklist completion remains available. Booking overview/Trip provide Add confirmed dates for an undated booking, with version/access guards; existing confirmed dates use Booking changes. Quotation dates remain optional.


The application UI now uses Manrope through next/font and a shared official blue/cyan theme in src/app/brand-theme.css. AgencyBrand reuses the supplied logo and official compact mark across the shell and authentication screens. Public browser/PWA icons and offline branding are updated; private data is still excluded from offline caching. Responsive trip cards and shrinking filter controls prevent the tablet overflow found during visual review. See docs/brand-theme-update.md. Recently seeded demo bookings with missing status fields were repaired without resetting other data; future scenario seeds now persist status and have a regression assertion.


Authorized Sales enquiry participants may create quotation revisions; approved documents remain immutable and Owner-only approval is retained. Saved Draft quotations can be explicitly sent for Owner review via quote-review-request, with task/notification and version checks. Manual trip completion now requires explicit acknowledgment when the booking has an outstanding balance or unverified payment, and preserves financial work. Invoice mismatch help distinguishes agreed tax-inclusive total from tax added on top. See docs/continue-first-trip-test.md.


Quotations can now explicitly record GST Included, Extra or No GST with a percentage. One final customer total feeds booking and new draft invoice calculation; legacy unspecified taxes and issued documents remain unchanged. The UI/PDF shows GST treatment. Invoice drafts warn when a GST method has zero GST on charge rows. CRM routes share src/app/(workspace)/layout.tsx with a persistent WorkspaceShell, preserving the sidebar across list/detail navigation; report/history/trip links use client navigation. Owner pending-payment visibility is consistent for completion from Trip coordination. See docs/gst-booking-changes-and-trip-tests.md for current-record findings and manual tests.


Trip coordination is now a simple quotation-derived trip list/detail screen. Supplier, vehicle, incident, service-entry, driver-execution and readiness UI is deferred in src/components/deferred-operations.tsx and not imported by the current app. Existing backend/data remain for later use. The normal operations scope no longer fetches these catalogues/details. Assigned Operations staff receive an explicit allowlist of operational quotation fields, with no commercial/identity fields. Package editing stays in quotation revisions; Owner completes trips with existing payment acknowledgment. Direct agency coordination creates one review-plan task. See docs/simple-trip-coordination.md.


Current staffing focus is Owner and Sales. The booking coordinator selector offers only active Owners or the assigned active Sales lead and submits direct simple coordination. Operations selection is no longer part of the current UI. Existing Operations accounts/assignments/backend permissions are retained for later use and are not silently deactivated.

## Summary data audit — 28 November 2026

Quotation/booking list cards now aggregate all matching role-scoped records server-side. Quotation preparation, information/change requests, non-expired ready PDFs and accepted-without-booking counts replace misleading page-local metrics. Booking coordination metrics exclude terminal bookings; pending-payment review counts bookings rather than transactions. Booking and quotation searches include customer names/phones/emails, missing authorized quotation customer names are loaded with minimal projection, and booking rows/creation actions show customer names. Accepted booking actions are limited to 10 displayed rows with a full count and obey relevant search/staff/travel-date filters; booking-status filters hide the unbooked queue.

Payments labels clarify verified gross receipts, booking-creation dates and all-page totals; Other customer credit excludes reserved approved refunds. Summary Reports streams all matching booking finance history through the shared finance helper instead of capped/cached sums, retains historical issued totals, excludes deferred operations metrics, counts only open tasks, and distinguishes full departure count from earliest-100 list. Request ordering prevents stale summary filter responses. Dates use India day boundaries. Overview notes accepted quotations awaiting booking. See docs/summary-data-review.md and tests/list-summary-flow.test.ts. No deployment, real-data mutation or reseed performed.
## Quotation draft GST save

The editable quotation workspace removes known calculated snapshot fields from older stored drafts. Approval and revision also normalize stored inputs while keeping strict validation of new submissions. The demo matrix stores editable data for new drafts and preserves calculated totals on approved snapshots. Draft save feedback is a dismissible toast, and failed saves keep the entered values in the editor.

## Confirmed travel date changes

Trip cards distinguish the booking travel window from the agreed itinerary length. The date-change link opens the existing review flow, with the current dates prefilled for eligible submitters. Change history and printable adjustments show the previous and proposed or accepted dates. Customer acceptance updates the booking and linked enquiry travel dates transactionally. The accepted quotation snapshot remains historical.

The Owner can update confirmed travel dates directly from Booking or Trip coordination with a reason and customer confirmation reference. The date-only update applies immediately, records previous and new dates in Booking changes, syncs the linked enquiry and notifies the assigned team. Assigned Sales must still request changes to confirmed dates. A pending change or package revision must be resolved first.

## Travel service voucher

Booking → Trip holds the customer service voucher with a shortcut from Trip coordination. Owner and assigned Sales can edit the draft, preview its PDF, and issue after confirming services. Partial payment stays in Payments. Issued voucher versions use immutable snapshots and the reference-derived A4 renderer. Changes use a new revision of the same voucher number. Cancelled or completed bookings keep issued history available.

Booking changes displays recent issued service voucher versions, plus a review prompt if the booking changed after issue. Refunds distinguishes asking for approval from recording an actual refund payment and explains zero-credit, tracking-off, closed and single-Owner states. The existing refund approval policy remains in effect.

Booking changes uses an underline for section navigation and separate styles for actions. Refund approvals display due dates and outstanding instalments. Voucher drafts explain that their default passenger counts come from active booking travellers and can differ from the accepted package.

Voucher drafts suggest the accepted adult count when a booking roster is empty or contains just its lead adult. After a traveller cancellation the suggestion uses the active roster. Existing drafts can adopt the suggested counts explicitly. The Trip tab labels the manual coordinator assignment as a handoff and explains its separate role from voucher preparation.

Booking Documents groups the accepted quotation, original issued invoice and latest issued voucher. It labels old vouchers during a booking change or cancellation and offers a Trip link for revision. Booking detail derives verified receipts from the visible payment history and labels reversed entries and original receipts as historical.

## Booking cancellation and document access

Booking Documents uses the exact quotation linked to the authorised booking and checks the approved PDF record. Matrix quotation titles use the destination, and new fixtures start with two travellers. Booking Overview and Payments offer direct links to cancellation and refunds. Full cancellation stops travel when the customer confirms, blocks unverified receipts first, and stays pending until verified customer credit and approved refunds are settled. Finalisation is recorded with the refund transaction. Existing issued documents remain historical.

## Direct Owner cancellation, refunds and restoration

Owner can record a customer-confirmed cancellation, approve a refund or post an actual payout directly. These audited actions are separate from Sales submissions and retain the normal review policy for other transactions. Undo restores the previous booking price and traveller flags from cancellations that captured them. It retains actual payouts, withdraws any unused approved refund, recalculates the advance from net receipts, and asks the team to reconfirm trip arrangements and review the voucher. Existing records without restoration details and financially closed bookings cannot be restored directly.

Owner cancellation previews and confirms the refund from verified receipts less recorded payouts and the agreed fee. The cancellation transaction reserves any unapproved portion of that amount, and the screen opens Refunds. Existing cancellation credit can be set up from Refunds without cancelling again. Only actual posted payouts finalize paid cancellations.

## Mobile interface review

The cancellation refund preview wraps at narrow widths and its confirmation controls respect the mobile navigation. More uses a native dialog and restores focus. The workspace search is shown on searchable lists. The enquiry customer picker supports keyboard selection and retry. The invoice charges preview explains horizontal scrolling. Business rules and demo fixtures are pending separate approval.

## Workflow and performance follow-up

See docs/workflow-optimization-update.md for the approved cancellation, quotation, reminder, demo and mobile workflow changes. Booking lists skip unused financial history, and record lists show role-scoped customer names alongside references.

Workspace AbortError correction uses request identity and ignores stale completions. Final automated suite passed 127 tests. Dedicated native Back warning acceptance still needs follow-up, as documented in workflow-optimization-update.md.

Navigation acceptance follow-up passed in mobile Chromium for enquiry and quotation Back, refund notification links, and the full role smoke. See npm run test:navigation and docs/workflow-optimization-update.md. Physical-device/staging checks remain.

Booking dates now distinguish the selected travel duration from the package duration. The date editor offers an explicit package-length return-date suggestion, counting arrival as Day 1. Existing longer travel windows are preserved until the user saves a correction. Booking secondary text uses darker colours and medium weight.

Sidebar readability update uses 14px bold dark labels, stronger icons, darker group labels and a bordered blue selected item in the active brand stylesheet.


Documentation only update

Role based Word user guides now live in docs/user-guides with an application guide, Owner, Sales, optional Operations, common situations, eight workflow charts and a separate verification record. Browser and Markdown copies and a Word-only ZIP are included. Review used current code plus 103 screen records in isolated fictional Owner/Sales/Operations sessions, desktop and phone navigation. Selected workflow regression checks passed 60 tests across 10 suites. No application feature code, live database, seed or deployment was changed. The verification record distinguishes screen/code checks from remaining manual and production verification. It records the matrix expected-adult caption mismatch, duplicate booking back controls, stale coordinator wording, legacy report status choices, deferred Operations capability UI, and the renamed print-copy control not integrated with current scoped customer pages. Do not treat those observations as fixes or a production sign off.

## Production review fixes

See docs/production-fixes-and-manual-checks.md. Fixed expected-traveller fallback and future matrix fixtures, duplicate booking Back link, coordinator help, report display/filter status aliases including pending refunds, misleading optional Operations switches, and Owner print-copy controls in current booking/customer screens. Customer quote-summary queries now project only required fields. Newly issued invoices retain a small issue-time print context. Private API no-store headers and safe infrastructure/duplicate errors were added to affected routes. Production validation now uses the actual Vercel Blob cover storage requirement. No live seed, environment edit or deployment was performed. New helper tests were added but not run; manual/browser/workflow and production verification remain separate from static checks. Earlier guide findings are superseded only for the fixes listed in the new report.
