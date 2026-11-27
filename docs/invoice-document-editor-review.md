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
