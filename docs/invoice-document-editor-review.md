# Invoice document editor review

The Owner now edits billing name, address, phone, buyer GSTIN, delivery address, invoice rows and supply information within the ruled invoice layout. Company, bank, footer and display choices come from Invoice template. Save the invoice before PDF preview or issue.

Invoice settings provides Load company details from reference invoice. This fills the supplied company's GSTIN, bank, contact and address for review. The Owner must save to apply them. The reference address differs from the more recent quotation address, so no saved settings were overwritten. Tax rates are entered explicitly in charge rows and Tax and print settings. A zero rate calculates zero GST. Inapplicable/zero tax rows are omitted from newly rendered PDFs. CGST, SGST and IGST labels use the actual rate when all charge rows use one rate. Existing issued PDF copies retain their original content.

Manual checks

1. As Owner, open Invoice template. Load reference details if appropriate, review the address, GSTIN and bank account, save and refresh the booking.
2. Open a draft Invoice. Edit the buyer name/address, delivery address and package description directly in the document. Save and reload. Preview PDF and compare.
3. Select No GST. The PDF should omit CGST, SGST, IGST and TCS when zero.
4. Choose the applicable GST method and enter a rate. Check split CGST/SGST or IGST. Enter TCS if applicable. Keep the final total equal to the accepted booking.
5. Hide or show invoice columns and signatures from Invoice template. Refresh the booking and compare the document and PDF.
6. As Sales, confirm invoice edits remain Owner-only. Try a cancelled booking, simultaneous edits and stale save. Existing safeguards should block the inappropriate action.
7. Issue once, download, and check buyer/company/amount fields. Use the correction workflow for an issued invoice.
8. On a phone, edit buyer fields and use the horizontally scrollable invoice table. Check save and PDF actions.

Verification

The full suite passed 103 tests. Production build, TypeScript and lint passed. The generated no-tax PDF was rendered and inspected, with assertions that CGST, IGST and TCS labels were absent. An additional booking integration check covers inline payer persistence, stale saves and Sales denial.

## Updated input and live preview

The invoice now has one set of input fields with a read-only live preview beside it. On smaller screens the preview follows the inputs. All draft amounts use the same calculator.

A draft may be saved while its total differs from the booking. Issuance is blocked until the invoice matches the agreed booking amount. Received and agreed booking balance refer to the booking's saved agreement. They change through the package/booking-change workflow and Owner payment verification.

Booking tab switches ask before discarding unsaved invoice work. Refresh/close and navigation links also warn while dirty. Save invoice draft preserves work. Discard edits restores the last saved values.

Payment reference and evidence are optional. Owner verification still controls whether a payment counts as received. Provided evidence and duplicate references keep their existing validation.

Check manually

1. Open EB-BK-2026-0002, Invoice. Change the price to 45339.84. Check the row, taxable amount and grand total in the live preview change together. Compare them to the separately labelled agreed booking balance.
2. Save this work-in-progress draft, leave the tab and return. The saved draft should reappear. Issue must remain blocked until totals match the agreement.
3. Make an unsaved edit and select Payments. Cancel the discard prompt and confirm the edit stays. Repeat and confirm discard, then return to Invoice and verify saved values.
4. Restore the correct agreed amount or open Booking changes if the customer agreed to a new price. Preview saved PDF and check issuance.
5. Record a payment without a reference or attachment. It should submit for Owner verification. Verify it and compare received/balance on the booking and customer profile.
6. Check decimal quantities and prices, zero/invalid quantities, add/remove charge and note rows, GST/TCS changes, phone layout and unsaved navigation.

## Price changes and cancel edits

Cancel edits is now above the input panel and restores the last saved draft. Previously saved changes remain until edited and saved again. Issued invoices use the correction workflow.

Changing billing text or redistributing charge rows does not require changing the quotation when the final agreed total stays the same. A different agreed total must be recorded in a revised quotation before invoice issue; after invoice issue or coordination starts, apply the booking change before accepting a matching revised package.

Booking changes is used for date/price changes, partial cancellations and whole-trip cancellations. With one Owner, assigned Sales submits and Owner reviews, then staff records customer confirmation. Pending requests suppress duplicate submission. Refund recording becomes available when customer credit or an approved unpaid refund exists.

The old Kerala sample has two alternatives: breakfast at INR 49,340, or breakfast and dinner at INR 52,750. Their difference is INR 3,410. Accepted quotation preview shows the chosen alternative. New seed labels use plain meal names.
