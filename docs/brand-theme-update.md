# Early Bird Vacations theme update

## Design choice

The interface now uses the official logo's blue and cyan, with a light blue workspace and white panels. Bright cyan is used for accents and selection markers. Darker blue is used for primary buttons and readable labels; pale blue alone is unsuitable for small text or white button text. Manrope replaces DM Sans across the application interface and inherited form controls. Existing document/PDF print typography and issued document data are preserved.

| Use | Colour |
| --- | --- |
| Primary action | #173dab |
| Heading / brand ink | #14275c |
| Cyan accent | #00ace7 |
| Workspace | #f4f8fd |
| Panel | #ffffff |
| Body text | #1e2c43 |
| Supporting text | #52637a |
| Border | #d8e3ef |

## Changes

- White sidebar with the official full logo, blue active state, stronger labels and compact account footer.
- Official bird symbol beside page headings, with the full logo on login, account request and activation screens. The supplied PNG and existing official symbol are reused; the logo is not redrawn.
- New browser favicon, Apple touch icon and standard/maskable PWA icons derived from the official symbol, with suitable padding.
- Updated browser title, installed-app name, theme colour and offline branding. Service worker static cache version changes so public branding assets refresh. Private CRM data remains outside the offline cache.
- One shared brand stylesheet for dashboard, lists, filters, buttons, tables, booking screens, payments, quotation workspace, staff and attendance. Reduced heavy gradients and shadows, consistent corners and clearer content boundaries.
- Mobile controls use comfortable touch heights and 16px form text to avoid input zoom. Filters can shrink within narrow columns; trip cards wrap at tablet widths. Quotation detail grids and template controls also stay within phone screens. Phone bottom navigation and safe-area spacing are retained.
- Success, hold, warning and cancellation indicators retain distinct semantic colours.
- Fixed missing status fields in the recently generated demo-booking fixtures. Only missing statuses on demoMatrix records were filled; business workflows and unrelated bookings were not changed. Added a seed regression check.

## Verification and its limits

Production build, TypeScript and lint checks passed. The complete workflow suite passed: 106 tests across 24 files, using two workers after parallel local database startup contention.

A read-only visual harness uses isolated Chrome sessions and server query results for representative records. It does not sign in through real accounts, submit forms or verify production authorization. Authentication/RBAC regression tests remain separate. Check results and screenshots are under tmp/brand-review, tmp/brand-review-operations, tmp/brand-review-sales and tmp/brand-review-auth. The completed review recorded 88 screen/viewport checks: 49 Owner list/invoice checks, 18 Operations checks, 13 Sales phone checks, 4 phone detail checks and 4 login/activation checks. Final results had no page-level horizontal overflow or JavaScript page errors. Checks covered loaded screens, global font and phone sidebar visibility. Wide document/table previews retain their own horizontal scrolling when needed. It does not replace testing every open menu, every long field or every physical device.

## Review manually

1. Refresh localhost:3000. If the old design remains, restart the development server and reload.
2. Check the sidebar, page heading symbol, login, activation and browser tab icon. Verify the official logo stays sharp and is not stretched.
3. Check dashboard, enquiries, customers, quotation editor, booking invoice/payment tabs, Booking changes, Payments, reports, staff and attendance with your normal data.
4. On your phone, test bottom navigation and More, filters, calendar/date controls, dialogs, long package text and invoice editing. Buttons should remain reachable above the bottom bar.
5. Review required/disabled inputs, validation messages, held/cancelled/overdue states and keyboard focus. Check contrast with your screen brightness and browser zoom.
6. Download an existing quotation and invoice to confirm print layouts and saved document data remain as intended. This update does not revise approved documents.
7. For an installed PWA, reopen it after deploying to receive updated public assets. Some platforms retain the old installed icon until the shortcut is re-added.

Deployment remains manual. No new runtime packages or credentials are required.
