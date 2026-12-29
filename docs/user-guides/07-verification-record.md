# EarlyBird CRM Documentation Verification Record

This record is for the person maintaining the guides. It separates current screen inspection, code review and remaining checks. It is not a production acceptance certificate. The user guides contain the working instructions; this record contains their evidence and limits.

## Review method

- Read the supplied documentation instructions and project AGENTS, CONTEXT, README and phase plan.
- Reviewed current route access, server permissions, customer and enquiry rules, quotation lifecycle, bookings, invoices, payments, settlements, vouchers, reports, imports, attendance and activity code.
- Opened a separate built application on local port 3191 with a disposable local MongoDB replica set. Existing .env files and Atlas records were not used.
- Created fictional Owner, Sales and Operations accounts in that disposable database. Checked each session identity through its authenticated response.
- Used the current fictional scenario matrix for screen review. Do not assume those exact relative sample dates match an older live seed.
- Recorded rendered page text, controls, select options and screenshots for lists and detail pages. Checked desktop at 1440 pixels and phone navigation at 390 pixels.
- No application feature code, live records or seed data were changed for this documentation task.

## What has and has not been verified

| Evidence | Meaning |
| --- | --- |
| Screen inspected | The screen was opened in the isolated built app with the stated role. Text and controls were read. |
| Code reviewed | The current UI handler, server permission or rule was read. It is not a claim that every edge case was executed during this task. |
| Access request checked | A specific authenticated request returned the recorded allowed or denied result. |
| Needs verification | The action, device behaviour or deployment dependency was not fully exercised in this documentation review. |

## Features covered

| Area | Guides | Current source |
| --- | --- | --- |
| Navigation and role access | Application, Sales, Operations | src/lib/workspace-access.ts; src/components/crm-app.tsx |
| Accounts and session restrictions | Owner, Common situations | src/server/auth.ts; src/server/crm.ts |
| Customers and private numbers | Owner, Sales, Common situations | src/server/crm.ts; customer-detail-page.tsx; customer-document-numbers.tsx |
| Enquiry team calls and follow ups | Owner, Sales, Common situations | src/lib/domain.ts; src/server/crm.ts; crm-app.tsx |
| Package setup and inline editing | Owner, Sales | quotations.tsx; quote-inline-editor.tsx; src/lib/package-document.ts |
| Templates covers terms and tax | Owner, Sales, Common situations | src/server/quotes.ts; quote-cover.ts; src/lib/quote-domain.ts |
| Approval sharing reply and versions | Owner, Sales, Charts | src/server/quotes.ts; quote-pdf.ts |
| Booking conversion and agreed revisions | Owner, Sales, Common situations | src/server/bookings.ts; src/server/quotes.ts |
| Dates travellers and billing | Owner, Sales, Common situations | bookings.tsx; booking-trip-actions.tsx; src/server/bookings.ts |
| Invoice draft issue print and correction | Owner, Common situations | src/server/invoices.ts; financial-pdf.ts; invoice-document-editor.tsx |
| Receipts review reversal and advance | Owner, Sales, Common situations | src/server/bookings.ts; booking-finance-overview.ts |
| Payment register and totals | Owner, Sales | booking-payments.tsx; src/server/booking-payments.ts |
| Changes refunds cancel and restore | Owner, Sales, Common situations | settlements.tsx; src/server/settlements.ts; src/lib/settlement-domain.ts |
| Coordination and completion | Owner, Sales, Operations | operations.tsx; src/server/operations.ts; booking-trip-actions.tsx |
| Voucher draft issue revision and history | Owner, Sales, Common situations | service-voucher.tsx; src/server/service-vouchers.ts; service-voucher-pdf.ts |
| Combined PDF download area | Owner, Sales, Common situations | bookings.tsx; src/app/api/documents |
| Tasks alerts reminders and unsaved work | All role guides, Common situations | crm-app.tsx; unsaved-edits.ts; reminders.ts; reminder-batches.ts; alert-destination.ts |
| Attendance requests map holidays and periods | Owner, Sales, Operations, Common situations | attendance.tsx; activity-panel.tsx; src/server/attendance.ts; team-activity.ts |
| Report register summary and enquiry export | Owner, Sales, Common situations | reports.tsx; src/server/reports.ts; customer-register.ts; enquiry-export.ts |
| Import customer and enquiry batches | Owner | crm-app.tsx Imports; src/server/imports.ts |
| Mobile navigation installation and offline limits | Application, Operations | crm-app.tsx; pwa-register.tsx; public/sw.js; src/app/manifest.ts |

## Differences found in older plans and current screens

- Older plans say only Owner prepares packages. Current code allows permitted Sales staff to draft and revise while Owner approves.
- Older phase notes describe mandatory supplier, driver, vehicle and readiness steps. The current Trip coordination screen is a simple accepted trip view. Owner manual completion is supported.
- The account form still offers optional Operations capability switches, but their detailed forms are not shown in the current simple operations component.
- Current cover storage supports private Vercel Blob in deployment and private local development files. It is not the old generic Cloudinary upload plan.
- Quotation approvals can store approved data and generate PDFs on download. Some legacy stored binary documents still have their older path.
- Current PWA registration and manifest exist. Older planning text that says installation is only planned is no longer a complete description.
- The current report register export has 33 compact columns, including package reference, quote version and booking finance. The on screen detail view has more fields.
- General self approval remains blocked. Direct Owner date changes, cancellation, refund and restore actions are explicit supported exceptions.

## Application issues observed during the review

- The isolated matrix 15A People & billing screen displays Expected 0 adults even though its accepted package and saved traveller list contain two adults. The demo fixture has no expectedTravellers field and that caption defaults to zero. Check real booking fixtures and that caption in a separate application fix.
- Dedicated booking pages show Back to bookings twice in the inspected desktop screen. This is a small navigation duplication, not a second booking.
- The simple Trip coordination help text still says Start coordination while the current handoff button says Assign coordinator and start. The guides use the actual button label.
- The customer register status filter list still includes some older internal labels and does not include every recent cancellation state. Its rows and the dedicated payment or booking filters should be compared when testing cancellation reporting.
- The import preview displays the first 100 preview rows and provides a batch Import valid rows for review button. It is not a full interactive row by row merge tool.
- Older Operations capability controls and financial supplier entry options remain available in code even though the current normal workflow deliberately avoids supplier and vehicle setup.
- These observations are documented only. No application fixes were made as part of creating the guides.

## Checks still needed before treating the guides as production sign off

- Run each save, approval, payment review, cancellation, refund instalment, refund reversal and restore path on authorised staging records. Screen inspection alone is not full end to end execution.
- Check the issued quotation, invoice, receipt, voucher and adjustment PDFs with real company settings, long content and non English names.
- Check phone location and attendance on real Android and iPhone devices, including denied permission, poor accuracy, holiday work and approved corrections.
- Check the unsaved edits prompt with real Android Chrome and iOS Safari Back, reload and tab changes.
- Check the deployed reminder worker or scheduled job actually runs. Saving a due date does not prove a deployed reminder was sent.
- Verify deployment storage access for cover photos, session settings, backups, restore rehearsal and monitoring separately.
- Confirm tax and statutory invoice correction requirements with the person responsible for the agency accounts. Printable CRM adjustments are not statutory credit notes.
- Decide separately whether a future temporary return of an advance while keeping the full debt should be supported. It is not described as a normal available refund.
- No new request for business scope is needed to use the documented current features. Those listed deployment and unsupported workflow checks remain open.

## Screen inspection record

| Role | Screen checked | Section |
| --- | --- | --- |
| owner | /dashboard | Main screen |
| owner | /enquiries | Main screen |
| owner | /customers | Main screen |
| owner | /quotations | Main screen |
| owner | /bookings | Main screen |
| owner | /operations | Main screen |
| owner | /settlements | Main screen |
| owner | /payments | Main screen |
| owner | /tasks | Main screen |
| owner | /attendance | Main screen |
| owner | /notifications | Main screen |
| owner | /reports | Main screen |
| owner | /package-templates | Main screen |
| owner | /invoice-settings | Main screen |
| owner | /staff | Main screen |
| owner | /imports | Main screen |
| owner | /enquiries | Main screen |
| owner | /quotations | Main screen |
| owner | /quotations | Main screen |
| owner | /bookings | Main screen |
| owner | /bookings | -Peoplebilling |
| owner | /bookings | -Invoice |
| owner | /settlements | Main screen |
| owner | /settlements | -refunds |
| owner | /customers | Main screen |
| owner | mobile More | Main screen |
| sales | /dashboard | Main screen |
| sales | /enquiries | Main screen |
| sales | /customers | Main screen |
| sales | /quotations | Main screen |
| sales | /bookings | Main screen |
| sales | /operations | Main screen |
| sales | /settlements | Main screen |
| sales | /payments | Main screen |
| sales | /tasks | Main screen |
| sales | /attendance | Main screen |
| sales | /notifications | Main screen |
| sales | /reports | Main screen |
| sales | /enquiries | Main screen |
| sales | /quotations | Main screen |
| sales | /quotations | Main screen |
| sales | /bookings | Main screen |
| sales | /bookings | -Peoplebilling |
| sales | /bookings | -Invoice |
| sales | /settlements | Main screen |
| sales | /settlements | -refunds |
| sales | /customers | Main screen |
| sales | mobile More | Main screen |
| operations | /dashboard | Main screen |
| operations | /operations | Main screen |
| operations | /tasks | Main screen |
| operations | /attendance | Main screen |
| operations | /notifications | Main screen |
| operations | /reports | Main screen |
| operations | /operations | Main screen |
| operations | mobile More | Main screen |
| owner | /customers | Main screen |
| owner | /enquiries | Main screen |
| owner | /enquiries | -form |
| owner | /tasks | Main screen |
| owner | /tasks | -form |
| owner | /staff | Main screen |
| owner | /staff | -form |
| owner | /package-templates | Main screen |
| owner | /package-templates | -form |
| owner | /bookings | Main screen |
| owner | /bookings | -Peoplebilling |
| owner | /bookings | -Invoice |
| owner | /bookings | -Payments |
| owner | /bookings | -Documents |
| owner | /bookings | -Trip |
| owner | /bookings | Main screen |
| owner | /bookings | -Peoplebilling |
| owner | /bookings | -Invoice |
| owner | /bookings | -Payments |
| owner | /bookings | -Documents |
| owner | /bookings | -Trip |
| owner | /bookings | -voucher-draft |
| owner | /settlements | Main screen |
| owner | /settlements | -refunds |
| owner | mobile More | Main screen |
| sales | /customers | Main screen |
| sales | /enquiries | Main screen |
| sales | /enquiries | -form |
| sales | /tasks | Main screen |
| sales | /tasks | -form |
| sales | /bookings | Main screen |
| sales | /bookings | -Peoplebilling |
| sales | /bookings | -Invoice |
| sales | /bookings | -Payments |
| sales | /bookings | -Documents |
| sales | /bookings | -Trip |
| sales | /bookings | Main screen |
| sales | /bookings | -Peoplebilling |
| sales | /bookings | -Invoice |
| sales | /bookings | -Payments |
| sales | /bookings | -Documents |
| sales | /bookings | -Trip |
| sales | /bookings | -voucher-draft |
| sales | /settlements | Main screen |
| sales | /settlements | -refunds |
| sales | mobile More | Main screen |
| operations | mobile More | Main screen |

## Access checks

| Role | Request | Result |
| --- | --- | --- |
| owner | /api/crm?scope=imports | 200 |
| owner | /api/crm?resource=customer-search&q=Test | 200 |
| owner | /api/reports?view=register&format=csv | 200 |
| sales | /api/crm?scope=imports | 403 |
| sales | /api/crm?resource=customer-search&q=Test | 200 |
| sales | /api/reports?view=register&format=csv | 200 |
| operations | /api/crm?scope=imports | 403 |
| operations | /api/crm?resource=customer-search&q=Test | 403 |
| operations | /api/reports?view=register&format=csv | 403 |

## Remaining full walkthrough checklist

- Owner creates a customer and enquiry, assigns Sales; Sales receives the correct record and records a call.
- Sales requests and drafts a package; Owner approves; Sales manually shares, records a change and prepares a revision; Owner approves and customer accepts.
- Acceptance creates one booking; People & billing, dates, invoice draft, tax total and issued PDF match the agreement.
- Sales reports a partial payment; Owner verifies; a rejection and a safe reversal change the correct figures exactly once.
- Sales requests a price or date change; Owner reviews; customer confirms; same booking and report values reflect the applied change.
- Owner cancels a paid booking; the refund preview, automatic approval, instalment payouts and final cancellation status agree.
- Owner reverses a cancellation payout, then restores a supported cancellation; original receipts, real payouts and new balance remain traceable.
- Owner assigns coordinator; Sales prepares, issues and revises a voucher; Documents presents current PDFs and history appropriately.
- Owner marks travel complete with a remaining balance; financial work stays open until resolved and separately closed.
- For each role check forbidden records, deep links, downloads, exports, mobile navigation, sign out and deactivation.

## Detailed option inventory

The companion screen option inventory lists the captured labels and select choices for each reviewed role and screen. Read it with the user guides; a control being visible does not prove the action has completed successfully.

## Additional copy control limit

Code review found the older Prepare renamed print copies control under Customers Edit Invoice history. Current scoped Customers requests do not load the invoices used by that block, and the newer customer detail page only offers normal invoice downloads. The guides describe normal downloads and draft copy labels, and do not claim that renamed copies after issue are available from the booking page. This is a documented UI integration gap, not an application change made during this task.

## Review summary

The browser review captured 103 screen records across two isolated passes. The first pass had two selector ambiguities when Payments matched both sidebar and booking tab. The second pass scoped the booking tab navigation and completed with no inspection errors. These were review script issues rather than application save errors.

- Owner, Sales and Operations identities were checked separately. No account credentials are included in these files.
- The packaged DOCX renderer was tried but could not find bundled LibreOffice on Windows. Native Microsoft Word was used to export the guides to PDF for image based layout review.
- Application functionality was reviewed through screens and code. The full list of business actions was not newly executed end to end during this documentation task.

## Automated workflow checks

The current selected workflow test suites were run against isolated temporary databases during documentation review. 10 passed (10) test files. 60 passed (60) tests.

- Suites cover account requests, workspace role access, quotation lifecycle, booking and verified payments, settlements, service vouchers, attendance, administration and reports, operations and list summaries.
- A passing automated test proves its specific checks. It does not replace the remaining physical device, production configuration or full manual review.
