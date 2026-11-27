# Test a revised travel package

Use the development database. From the CRM folder run `npm run db:seed-demo` with APP_ENV set to development. An active Owner is needed for the booked example. An active Sales account makes the role checks easier. The seed adds a separate return enquiry for the fictional Ananya customer and skips an existing example on repeat runs. The five destination templates remain available. The seed runs the project index setup first. On an existing installation, setup installs the unique index for numbered invoices before retiring the older sparse index that could block a second unnumbered draft.

| Open | Expected result |
| --- | --- |
| Customers → Ananya & Karthik | The original enquiry and the separate Kerala return trip belong to the same customer. |
| Quotations → EB-Q-DEMO-KERALA | Version 1 included transfers for INR 10,000. Version 2 includes an evening transfer for INR 12,000. The hotel and houseboat cost the customer INR 30,000 in both versions. |
| Bookings → EB-BK-DEMO-KERALA → Invoice | One draft totalling INR 42,000. |
| Same booking → Customer payments | INR 5,000 verified, INR 2,000 waiting for review, INR 37,000 due. |

## One complete run

1. As the Owner, open the accepted version from the booking. Choose **Revise package**. Record the reason, such as adding a private day trip. Open the new draft and add a price item for INR 3,000. Save, preview and approve. The new package total should be INR 45,000.
2. As assigned Sales, download the priced package and record sending it. Check the quotation number, package reference, version, itinerary, item prices and total. The previous PDF should still download with the old total. For another change, choose **Customer asked for changes**, record the reason and repeat the revision.
3. Before accepting, try issuing the invoice. The pending package change should block it. To test abandonment on a separate run, open the agreed version and choose **Keep agreed package**. Later versions should be withdrawn.
4. Record the customer’s acceptance of the new version and enter the confirmation reference. Open the same booking. The draft now has the new package charge. Review descriptions and tax settings. The verified payment stays INR 5,000, so the new balance is INR 40,000. Earlier edited invoice items are archived when the draft is replaced.
5. In **Customer payments**, review the pending INR 2,000. Verify it as the Owner. The balance should be INR 38,000 and a receipt should be available. A second verification should never credit it again. Sales can submit a payment. An unassigned driver should have no access to the invoice, quotation or receipts.
6. As the Owner, issue the draft and download it. The invoice number should be assigned once. Any subsequent package change goes through **Booking changes**. Open the **Trip** tab, start coordination and follow **Open trip details** to arrange services. Test internal driver assignment separately from agency coordination.
7. In **Reports → Customer & trip register**, filter for Ananya. Inspect each enquiry, export CSV and Excel and check the accepted quotation number, package reference and version. Try **All records I can access** as Sales. Summary reports should have on-screen filters only.
8. On a phone, enter and remove a service price, switch tabs, download the PDF and record a reply. Repeat on a tablet in landscape. Check the bottom navigation, legibility and button reach. In the installed production build, go offline, open a new page, then reconnect. Private records and payment submissions should require connectivity.
