from pathlib import Path
import json, re, html, zipfile, textwrap
from datetime import datetime
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image, ImageDraw, ImageFont

ROOT=Path('D:/AI/earlybird-travel-crm')
OUT=ROOT/'docs/user-guides'
ASSET=OUT/'assets'
ASSET.mkdir(parents=True,exist_ok=True)
docs=[]
def guide(key,title,intro):
 d={'key':key,'title':title,'intro':intro,'sections':[]};docs.append(d);return d
def section(d,title,paragraphs=None,bullets=None,table=None,diagram=None,screenshot=None):
 s={'title':title,'paragraphs':paragraphs or [],'bullets':bullets or []}
 if table:s['table']=table
 if diagram:s['diagram']=diagram
 if screenshot:s['screenshot']=screenshot
 d['sections'].append(s);return s
def workflow(d,title,when,who,where,need,steps,after,next_,check):
 s=section(d,title);s.update({'when':when,'who':who,'where':where,'need':need,'steps':steps,'after':after,'next':next_,'check':check});return s

g=guide('01-start-here','EarlyBird CRM Application Guide',
 'Use this guide to understand the whole agency process. The CRM keeps customer requests, approved packages, booking details and customer money together. Start with this guide, then open the guide for your role.')
section(g,'Choose your guide',table=[['Guide','Use it for'],['Owner Guide','Staff access, approvals, invoices, verified payments, changes, refunds and agency setup.'],['Sales Guide','Customer calls, enquiries, follow ups, package drafts, sharing and assigned bookings.'],['Optional Operations Guide','Assigned trip information, personal tasks and attendance.'],['Common Situations Guide','What to do when dates, prices, payments or travel plans change.'],['Workflow Charts','Eight simple charts showing the handoff between people.'],['Verification Record','Screen checks, source references, coverage and checks still needed.']])
section(g,'What the application helps you do',bullets=[
 'Keep one customer record and add a separate enquiry for each new trip.',
 'Know who should call the customer next and when.',
 'Build a travel package from an enquiry, a saved template or a new day by day plan.',
 'Keep the version the Owner approved and the customer accepted.',
 'Use one booking for dates, people, invoice, payments, the trip and customer PDFs.',
 'See money received, money still due and refunds separately from trip progress.',
 'Keep previous documents and recorded decisions when plans change.',
 'Use Owner and Sales for daily work. Operations is optional.'])
section(g,'Who does what',table=[['Work','Owner','Sales','Operations'],['Customers and enquiries','All agency records','Permitted customer and enquiry records','No customer directory'],['Quotation drafts and revisions','Prepare and approve','Prepare permitted drafts and request review','No access'],['Bookings and customer PDFs','All permitted agency bookings','Bookings assigned to Sales','Trip information only'],['Invoice editing and issue','Owner only','View available invoice','No access'],['Customer payment','Record and verify','Submit for verification','No normal payment screen'],['Booking changes','Review requests and direct supported actions','Submit assigned booking requests','Contact coordinator'],['Attendance','Monitor staff and review requests','Own attendance','Own attendance'],['Accounts and agency setup','Owner only','No access','No access']])
section(g,'The full customer journey',diagram='full',bullets=[
 'Customer stores the contact. Enquiry stores what this person wants for this trip.',
 'A follow up stores the next action and its due time.',
 'The quotation is the travel package and any customer price. The Owner approves it.',
 'Staff download and share it manually, then record that it was sent.',
 'Customer acceptance of a priced approved package opens or creates one booking.',
 'The Owner edits and issues the invoice. Staff record actual customer payments for Owner verification.',
 'The Owner can choose a coordinator. Confirm services outside the CRM before issuing the voucher.',
 'The Owner marks travel complete. Remaining payments and refunds stay open.'])
section(g,'Choose the right page',table=[['Page','Use it for'],['Overview','Your next work, open enquiries, quotations, active bookings, refund work and unread alerts.'],['Enquiries','Capture requests, record calls, assign a lead and team, set follow ups and start a quotation.'],['Customers','Contact details and the customer history across enquiries, quotations, bookings, tasks and invoices.'],['Quotations','Build, review, share, revise and record customer replies.'],['Bookings','Accepted trip details with Overview, People & billing, Invoice, Payments, Trip and Documents tabs.'],['Trip coordination','View started trips and the agreed itinerary. It is not a supplier or vehicle entry page in the current simple screen.'],['Booking changes','Requests, customer decisions, applied changes, cancellation, refunds and financial history.'],['Payments','Find booking balances, payments awaiting verification, credits and refunds.'],['Tasks','Dated work queue and calendar.'],['Attendance','Staff check in, check out, requests, or the Owner attendance overview.'],['Notifications','Personal assignment, reminder and decision alerts.'],['Reports','Filtered customer and trip register downloads and on screen summaries.'],['Package templates','Owner maintains reusable travel packages.'],['Invoice template','Owner maintains company, bank and invoice print settings.'],['Team & setup','Owner manages accounts, roles, activity and follow up rules.'],['Import data','Owner previews and imports customers and enquiries from CSV or Excel.']])
section(g,'Find work on desktop and phone',bullets=[
 'Desktop uses the left navigation. Select the page name, then select a record.',
 'Owner and Sales phone navigation shows Overview, Enquiries, Tasks, Bookings and More.',
 'Use More for the other permitted pages, account identity and Sign out.',
 'Operations has its own smaller navigation. Hidden pages are not part of that role.',
 'Check your name and role before updating a record. A booking number plus customer name helps identify the correct trip.',
 'Use search, available filters, Rows, Previous and Next. A visible page is only part of a larger result set.',
 'Follow up times and activity times are shown in India time where labelled IST. A flight or transfer may also have its own local time zone.'])
section(g,'What moves automatically',table=[['Action','What the CRM does','What you still do'],['Save an enquiry follow up','Creates or updates linked follow up work for its lead','Make the call and record the result.'],['Request quotation','Copies available enquiry and customer details into a draft request','Review copied details and complete the package.'],['Use template','Copies its package sections into this quotation','Check the destination, prices, dates and availability.'],['Approve quotation','Keeps an approved version for PDF download','Actually share the PDF with the customer.'],['Record customer acceptance','Starts the booking handoff and reuses an existing booking where applicable','Check people, dates, invoice and payment details.'],['Verify payment','Updates received and balance figures and creates the receipt record','Confirm the real money reached the agency.'],['Create service voucher','Suggests available trip, stay, travel and passenger details','Fill confirmed references, times and contacts.'],['Apply booking change','Records an adjustment and updates the affected booking values','Revise package or voucher content when it needs to reflect the change.'],['Cancel with refund due','Stops trip work and prepares remaining refund work','Send the money outside the CRM and record each payout.'],['Mark trip completed','Records travel completion','Finish any remaining payment or refund work.']])
section(g,'Read the three statuses separately',bullets=[
 'Quotation status tells you whether the package is being prepared, approved, sent or accepted.',
 'Booking status tells you whether coordination has started, travel has finished or cancellation is in progress.',
 'Payment status tells you whether verified money covers the agreed amount.',
 'A payment awaiting verification does not reduce the balance. A reversed payment stays in history but does not count as received.',
 'Ready for coordination means a coordinator can be chosen. It does not mean suppliers are confirmed.',
 'Cancellation pending refund means travel has stopped and a payout is still owed.',
 'Previous version is an older quotation kept for reference. Use the latest agreed version for current work.'])
section(g,'Save and share safely',bullets=[
 'Select Save draft or the page save button. Typing alone is not a saved record.',
 'If asked about unsaved edits, stay and save or confirm that you want to discard them.',
 'Downloading a quotation does not mark it sent. Use Mark as sent after manual sharing.',
 'Issued documents and approved quotation versions remain in history. Use revisions for changes.',
 'A service voucher is the latest confirmed travel instruction. It does not replace an agreed package change.',
 'Use Bookings then Documents to download the accepted quotation, issued invoice and latest voucher together.',
 'The CRM records payments and refunds. It does not transfer money, book tickets, confirm hotel stock or send WhatsApp messages for you.',
 'Keep an internet connection when saving. An offline notice does not mean private CRM data can be edited offline.'])
section(g,'Simple terms',table=[['Term','Meaning'],['Enquiry','One request for a trip.'],['Lead','The person responsible for the next customer follow up.'],['Team member','An added person who can help with that enquiry.'],['Quotation','The proposed travel package sent for customer agreement.'],['Version','A new copy in the same quotation history after changes.'],['Booking','The accepted trip record.'],['Invoice','The customer bill issued by the Owner.'],['Verified payment','Money the Owner has checked and accepted in the CRM.'],['Credit','Money received above the amount currently owed.'],['Refund approval','An amount reserved to return to the customer.'],['Refund payment','Money actually sent back and recorded.'],['Service voucher','Confirmed travel instructions and references.'],['PAN and passport number','Optional document numbers kept in permitted customer or traveller fields.'],['GST and TCS','Tax settings used in the package or invoice. The Owner must check which settings apply.']])

o=guide('02-owner-guide','EarlyBird CRM Owner Guide',
 'Use this guide to manage the agency from a new enquiry to trip completion. The account role is owner. In these guides, Admin means the Owner who manages access and approvals. Sales can prepare work, but Owner approvals and verified money remain your responsibility.')
section(o,'Your daily starting point',bullets=['Open Overview and work through due tasks, open quotations, accepted packages awaiting booking, refunds to finish and unread alerts.','Select the actual record before acting. Summary counts may cover more records than those shown on the current page.','Use Payments for agency customer balances by currency. Use Reports for filtered work and customer records.'],screenshot='owner-dashboard')
workflow(o,'Invite a team member','A new staff member needs an account.','Owner','Team & setup','Name, email and intended role.',[
 'Select Invite team member.','Enter Name and Email.','Choose Role as sales or operations. Choose owner only when this person should have Owner authority.','Select Save changes.','Use Copy link and send the one time activation link privately.','Ask the person to set a password and sign in.'],
 'The activation link expires after 24 hours and works once. The invited account becomes usable through activation.','The invited person creates their password.','Do not share activation links in a group. If the link expires, create a new password reset link from the account.')
workflow(o,'Review an account request','Someone used the sign in screen to request access.','Owner','Team & setup then the pending account','Confirm the person and their intended role.',[
 'Open Manage account for the person.','Check Name and Email.','Choose the correct Role.','Change Status from pending to active.','Select Save changes.'],
 'The approved person can sign in with the password they chose when requesting access.','The staff member signs in.','A pending or inactive person cannot read CRM data. A login password alone does not grant access.')
workflow(o,'Change a role or stop access','A person changes duties or leaves.','Owner','Team & setup then Team account','Replacement staff member when existing work needs to move.',[
 'Open the staff account.','Choose the new Role or inactive Status.','If shown, choose Move customers and open work to or Move active trips to.','Select Save changes.','Check the replacement person can see the transferred work.'],
 'The server applies role restrictions and revokes sessions on protected account changes. The last active Owner is protected.','The replacement person reviews their tasks.','You cannot demote or deactivate your own account from this form. Check open work before deactivating staff.')
workflow(o,'Reset a staff password','A staff member cannot sign in.','Owner','Team & setup then the account','Confirm the request is from the correct person.',[
 'Open the account.','Select Create password-reset link.','Select Save changes.','Copy the generated link privately to the person.'],
 'The person can set a new password through the time limited link.','The staff member activates the new password.','The Owner does not need to know the staff password. Expired or used links need a new link.')
workflow(o,'Review team activity and follow up rules','Check work and attendance for a period.','Owner','Team & setup','Team member and date period.',[
 'Select View activity beside the person.','Choose Today, Last 7 days, This month or Custom dates.','For custom dates, select From and To, then Apply dates.','Review tasks due, completed tasks, contact attempts, connected calls, assignments and attendance.','Return to Team & setup.','Under Follow-up rules, set Contact within (hours) and Escalate overdue after (hours).','Select Save rules.'],
 'Activity shows the selected period. Follow up rules set the default contact deadline and Owner escalation timing.','Owner reviews overdue work with the responsible person.','Use a period of at most 93 days. Task due dates, logged completions and logged calls measure different events. Earlier unlogged activity is not invented.')
workflow(o,'Create or reuse a customer','A person contacts the agency.','Owner or permitted Sales','Customers or Add customer inside a new enquiry','Customer name. Phone, email and other details when available.',[
 'Search for the name or contact number first.','Open an existing customer if it is the same person.','For a new person, select Add customer.','Enter Name, Phone, Email, Language, Address and Notes as known.','Add optional PAN or Passport number only when needed.','Review a duplicate warning before confirming a separate record.','Select Save changes.'],
 'A contact record is stored. This does not by itself create an enquiry or booking.','Owner or Sales adds the trip enquiry.','An Indian number can be entered without +91. International numbers need their country code. Names alone do not prove that two people are the same.')
workflow(o,'Capture and assign an enquiry','A customer asks about a trip.','Owner or permitted Sales','Enquiries then New enquiry','Customer, Source, Lead and contact clock. Add known trip details.',[
 'Choose Customer or use Add customer without leaving the enquiry.','Choose Source and the destination or place.','Choose Lead for the next follow up.','Add Team members if more people need to help.','Use Start for the basics and Trip for travel details.','Set the next action and follow up if another contact is needed.','Select Save changes.'],
 'The enquiry is saved with its creator, lead and team. Assignment and due follow up work become visible to the relevant staff.','Sales follows up and fills remaining details.','Only Owner or the enquiry creator can change its lead or remove team members. Other permitted team members can help but cannot take over every assignment action.')
workflow(o,'Record a call and the next step','A call or contact attempt took place.','Owner or permitted Sales','Open enquiry then Update follow-up','Call outcome, changes discussed and any new deadline.',[
 'Choose Status and Call outcome.','Select Log this contact attempt and complete the current follow-up when recording a real attempt.','Enter the next action and a new Next follow-up if needed.','For On hold, add a reason and review date. For Lost, add a reason.','Select Save changes.','Use Activity to read recorded changes and contact attempts.'],
 'The contact attempt is logged. Completing the old follow up without a new date clears that old follow up.','The lead performs the next action.','Do not reuse an old date when logging a call on an enquiry on hold. Quote requested and Quote sent come from quotation actions, not an ordinary status selection.')
workflow(o,'Start a quotation','Enough information exists to describe a proposed package.','Owner or permitted Sales','Enquiry then Quote & package','At least the information named in the quotation request checklist.',[
 'Open Quote & package.','Read any missing details shown.','Complete the required enquiry details. Leave undecided travel dates in the appropriate undecided mode.','Select Request quotation.','Add the request note and Owner due date if needed.','Open the linked quotation workspace.'],
 'Available customer, travellers, destination, service and travel preferences prefill the request.','Owner or the enquiry team prepares the package.','Opening a request is not approval. Reuse the active quotation instead of repeatedly making the same request.')
workflow(o,'Build the travel package','Create an editable itinerary and package.','Owner or permitted Sales','Quotation workspace then Edit','Trip days, nights, stays, transfers and confirmed package content.',[
 'Use Set up the package.','Enter Trip days, Trip nights, Number of stays and Number of transfers.','Select Create package.','Click document text or table cells to enter details in the final style layout.','Fill the trip overview, day plan, stays and transport sections.','Use text formatting for bold, italic, bullets or numbered lists where supported.','Add optional notes or extra sections where needed.','Select Save draft.'],
 'One saved draft contains the overview, itinerary, hotels, transport, activities and terms used by preview and PDF.','Sales sends for review or Owner checks the package.','Dates are optional. If one hotel date is entered, enter the matching date. Hotel property and room details remain required when accommodation is included. Save before switching away.')
workflow(o,'Apply a template and add a cover','Reuse an existing package without rebuilding it.','Owner or permitted Sales','Quotation workspace then Package templates','An appropriate template and an optional cover photo.',[
 'Choose a template.','Select Use template.','Confirm replacement and a different destination only if intended.','Review every copied section and change the details for this customer.','Choose a cover photo from the computer or phone if wanted.','Use Remove photo if it is not needed.','Select Save draft.'],
 'The template is copied into this quotation. Later edits here do not edit the saved template.','The package preparer checks and saves.','A template does not confirm hotel availability or live rates. A cover unavailable message means the image store cannot be reached; the text can still be edited.')
workflow(o,'Set one price and its tax meaning','Show a package total or prepare an unpriced proposal.','Owner with permitted Sales draft work','Editable package price and Package price settings','One package total, currency and the correct GST choice.',[
 'Enter the package total in the editable package price section.','Choose GST in this price as included, added to the price, no GST, or not yet specified as appropriate.','When GST applies, enter GST %.','Check Final customer total.','If you do not want to share a price, turn off Show price in the customer PDF.','Select Save draft.'],
 'The displayed final customer total becomes the agreement amount if the priced version is accepted.','Owner approves and Sales shares.','An unpriced or hidden price package can be shared, but it cannot be accepted for booking until a visible positive price is approved and shared. Do not add GST a second time to an already tax inclusive final total.')
workflow(o,'Approve or return a quotation','The package is ready for review.','Owner','Quotation workspace','Complete required fields and reviewed customer terms.',[
 'Open Preview and read the whole document.','Use any Before approving this quotation message to find missing fields.','Check passenger count, itinerary, included services, terms, dates if entered and any visible price.','Check the real PDF proof where offered.','Select Approve & generate PDF when correct.','If information is missing, use Ask for more information and give a clear note instead.'],
 'Approval keeps a fixed approved version and prepares its PDF. Returning it keeps the reason for the team to address.','Sales downloads and shares the approved PDF, or completes the missing details.','A required field error should be corrected at the named section. PDF failure is not a reason to approve another duplicate; use Retry PDF when offered.')
workflow(o,'Record sharing and the customer reply','An approved package is shared and the customer responds.','Owner or permitted Sales','Quotation workspace','Sharing channel and time; reply reference or reason.',[
 'Select Download quotation PDF.','Share it manually outside the CRM.','Select Mark as sent and record the sharing details.','Choose Customer accepted, Customer wants changes, Customer needs time or Customer declined.','Record the customer reference or reason.','Follow the booking handoff after a valid priced acceptance.'],
 'The quote status and follow up work reflect the reply. A valid acceptance opens the new or existing booking.','Owner or Sales reviews the booking or prepares a revision.','Download alone never changes Sent status. A quote with a validity date that has expired needs a current version before acceptance.')
workflow(o,'Revise a package','The customer or Owner wants package changes.','Owner or permitted Sales drafts then Owner approves','Quotation workspace','Reason and exact requested changes.',[
 'Select Create revised quote.','Enter the reason and edit the new version.','Select Save draft.','Sales uses Send for Owner review; Owner reviews and approves.','Share the new approved PDF and record the customer decision again.','Open the same booking after a booked customer accepts the new agreement.'],
 'The quotation number remains linked through versions. Previous versions stay available. Matching accepted revisions update the same booking.','Owner or Sales checks booking, invoice and voucher for affected details.','Price or date changes after invoice issue or coordination need the booking change process first. Revised sharing is paused during cancellation. Existing refund promises can block a conflicting new price.')
workflow(o,'Open or create the booking','A customer accepted a priced approved quotation.','Owner or assigned Sales','Accepted quotation or Bookings','Accepted version and its final customer total.',[
 'Use the booking handoff after Customer accepted.','If no booking exists, select Create booking.','If one exists, select Open booking.','Review the customer, accepted quote, dates and booking total on Overview.','Open People & billing to finish people and billing details.'],
 'One booking links the accepted package, invoice, receipts, voucher and later adjustments.','Owner issues the invoice when ready and Sales follows up.','Repeated Create booking requests should reuse the booking. A separate enquiry for a separate trip can legitimately lead to another booking.')
workflow(o,'Collect billing and traveller details','Prepare real people and billing information.','Owner or assigned Sales','Booking then People & billing','Payer name, known travellers and billing information.',[
 'Check Payer name, Phone and Email.','Fill Billing address, Service / delivery address, Place of supply and Buyer state code as needed.','Enter GSTIN or Payer PAN only when required.','Use Add traveller for known names.','Choose each traveller type and one Lead.','Add optional passport numbers, other available traveller details and notes.','Add payment deadlines or coordinator notes when needed.','Select Save booking details.'],
 'Billing and traveller details remain linked to this booking. They inform invoices and voucher suggestions.','Owner checks the invoice.','Do not invent names just to match a count. Compare the accepted package count with the actual travellers before issuing a voucher.')
workflow(o,'Confirm or correct travel dates','The customer confirms the trip window.','Owner; assigned Sales can add initial dates','Booking Overview or Trip then Travel dates','Departure and return dates. For an Owner correction, reason and customer confirmation.',[
 'Select Add confirmed dates or Update confirmed dates.','Enter Departure date and Return date.','Use Use N-day package dates if the trip window should match the itinerary length.','For changed confirmed dates, add Reason for date change and Customer confirmation reference.','Select Save confirmed dates or Save new dates.','Review the duration message and any voucher revision warning.'],
 'The booking dates update. Direct Owner date changes appear in Booking changes history.','Coordinator checks the trip and voucher.','Arrival day is Day 1. Four package days from 7 May end on 10 May. A longer overall travel window is allowed for separate travel, but does not add extra agency service days.')
workflow(o,'Edit and issue the invoice','A booking needs its customer bill.','Owner','Booking then Invoice','Correct billing details, charge rows and tax settings.',[
 'Edit the invoice input fields beside Live invoice preview.','Use Charge rows for billable amounts and Note rows for travel text.','Enter HSN/SAC, Description, Quantity, Unit price and applicable GST %.','Review Tax, delivery and print settings.','Confirm the Grand total equals the agreed booking total.','Select Save invoice draft.','Select Preview PDF and check the printed details.','Select Issue invoice when the saved draft is correct.'],
 'The issued invoice gets its invoice number and fixed print snapshot. It appears in the booking, Documents and customer history.','Sales can share the issued invoice and follow up payment.','Cancel edits discards unsaved input. A mismatched draft can be saved while editing, but cannot be issued. Editing an invoice does not change the agreed booking price.')
workflow(o,'Correct an issued invoice and print copies','An issued bill has an allowed correction or needs another print label.','Owner','Booking then Invoice','Correction reason or the required print labels.',[
 'Read the issued invoice actions.','Use print copies only to change the copy label of the same invoice data.','For an allowed correction, enter the reason and use the void and correction action.','Review and issue the correction draft only when the server permits it.','For agreed price or trip changes, open Booking changes instead.'],
 'The original issued document remains in history. Copy labels do not create another customer charge.','Owner checks the new document before sharing.','Voiding is blocked when verified payment, an applied change or started coordination makes the simple correction unsafe. The CRM printable adjustment is not a statutory tax credit note.')
workflow(o,'Record and verify customer money','The customer reports or sends a payment.','Owner records or reviews; Sales submits','Booking then Payments','Actual amount, received time, method and payer. Reference and evidence are optional for normal customer payment.',[
 'Select Record payment.','Enter the real Amount, Received date and time, Method and Payer name.','Add Transaction reference or Payment note if useful.','Submit the payment record.','Review the payment and the real bank, UPI or cash receipt.','Use the displayed Verify or Reject action with a reason.','Check Received, Awaiting verification, Balance due and Receipt.'],
 'Only verified, unreversed customer payments count as received. A rejected submission remains in history.','Sales follows up the remaining balance.','The receipt records verified money. It is not a bank transfer. Resolve suspicious duplicate references instead of entering a second receipt.')
workflow(o,'Reverse a mistaken payment','A verified payment was entered incorrectly.','Owner','Booking then Payments','Reversal reason and a check of affected refunds or allocations.',[
 'Find the verified payment.','Open Reverse verified payment.','Enter the reversal reason.','Select Record reversal.','Check the payment now says Reversed and review the new balance.'],
 'The original payment and reversal remain in history. Reversed money no longer counts as received.','Owner reviews balance and any affected coordination or refund work.','Existing credit, refunds or linked allocations may block reversal until resolved. Do not treat a blocked reversal as a completed one.')
workflow(o,'Review all payments and set an optional advance','See outstanding customer money across bookings.','Owner or assigned Sales for the permitted register; Owner for advance settings','Payments or Booking then Payments','Filters or an optional minimum advance and reason.',[
 'Open Payments.','Set Customer or booking, booking creation dates, Assigned to and Show as needed.','Select Apply filters.','Read totals by currency and open the booking that needs work.','In that booking, use Set minimum advance only when an advance rule is needed.','Enter the required amount and reason and save.'],
 'The register totals cover all matching bookings across pages. An advance rule can control when coordination should start.','Owner chooses the coordinator when ready.','Payments date filters use booking creation, not individual payment dates. Received and Refunded are separate figures. Never add different currencies together.')
workflow(o,'Apply a reviewed booking change','A confirmed trip needs another total, dates or partial cancellation.','Assigned Sales submits; a different Owner reviews','Booking changes then the booking','Change type, new total, effective date, description and reason.',[
 'Ask assigned Sales to select Request a change or cancellation.','Review the requested change and any affected travellers or services.','Enter the review reason and select Approve change or reject it.','After approval, record Customer accepted or Customer declined with a reference.','Read the Applied change and its printable adjustment.','Revise the package or voucher where their content needs to match.'],
 'A confirmed applied change updates the agreement values and keeps the old quotation and invoice history.','Coordinator and Owner review affected documents and money.','With one Owner, general price changes use Sales request then Owner review. The Owner cannot self approve that request. Direct Owner date update, cancellation and refunds have separate supported actions.')
workflow(o,'Cancel a trip directly','The customer confirms cancellation.','Owner','Booking Overview then Cancel trip, or Booking changes','Agreed cancellation fee, reason and customer reference.',[
 'Open Cancel trip.','Enter Agreed cancellation fee.','Review Verified payments, Already refunded and Refund due.','Add Reason for cancellation and Customer confirmation reference.','Confirm the cancellation, fee and shown refund.','Select Confirm cancellation or Confirm cancellation & set up refund.','If Refunds opens, send money outside the CRM and record the payout there.'],
 'Trip work stops. No refund due leads to Cancelled. Money still owed leads to Cancellation pending refund until the last payout.','Owner records the actual refund payments.','Pending payments and open requests may need resolution first. Issued invoices and vouchers stay as history. Cancellation does not itself send money.')
workflow(o,'Approve and record a refund','An applied change, cancellation or overpayment leaves customer credit.','Owner directly; Sales can submit requests for review','Booking changes then Refunds; also Open refunds from the booking','Available credit or approved refund, amount, reference, method and actual payout time.',[
 'Check Credit available to approve and Approved and unpaid.','Select Approve refund if the available credit has not already been reserved.','Enter the amount, reference, reason and optional Refund due date.','Confirm the approval and save.','Send the money outside the CRM.','Select Record refund payment.','Choose the approval when needed and enter the actual payout details.','Confirm that the money was sent and save.'],
 'Refunds can be recorded in instalments. The remaining approved amount stays open. A final cancellation refund completes cancellation.','Owner checks the remaining refund due and customer balance.','Do not refund the same approval twice. With a customer balance still due and no credit, returning part of a receipt while keeping the whole debt is not a supported normal refund.')
workflow(o,'Undo a cancellation','The customer asks to resume a cancelled trip.','Owner','Booking changes then Trip changes & cancellation','Reason, customer agreement and the stored original booking details.',[
 'Select Undo cancellation when offered.','Read the restore warning.','Enter the reason and customer confirmation reference.','Confirm the customer agreed to resume.','Select Restore booking.','Review the resulting balance, dates, traveller list and coordination.','Reconfirm services and revise the voucher before sharing.'],
 'The saved agreement and travellers are restored. Real payouts remain in history and reduce the net amount still held. Unpaid refund approvals are withdrawn through history entries.','Owner restarts necessary coordination and collects any renewed balance.','Older cancellations without original restore details cannot use Undo. A financially closed booking must first be reopened. Reversing a paid cancellation refund can reopen refund work.')
workflow(o,'Start coordination and issue a voucher','Someone is ready to manage the accepted trip and services are being confirmed.','Owner chooses coordinator; Owner or assigned Sales prepares voucher','Booking then Trip','Coordinator, confirmed travel dates and confirmed service details.',[
 'Read Trip from the accepted quotation.','Choose Trip coordinator as Owner or assigned Sales.','Select Assign coordinator and start when work is ready.','If the advance is not met, provide the required Owner reason.','Select Create service voucher when services are actually confirmed.','Review the suggested guest, dates, passenger counts, hotels and itinerary.','Enter confirmed flight, hotel, itinerary and meeting point rows as applicable.','Select Save voucher draft.','Check the draft proof and confirm the included services were checked.','Select Issue voucher.'],
 'Coordination adds the trip to Trip coordination and creates review work. Voucher issue keeps a numbered fixed version. Invoice issue or partial payment alone does not issue a voucher.','Sales shares the latest issued voucher.','No supplier or vehicle directory setup is required for this simple workflow. Resolve pending package changes and confirm dates before voucher issue. Saving a voucher does not change the quotation.')
workflow(o,'Revise a voucher and download customer documents','Confirmed travel instructions change or the customer needs the PDFs.','Owner or assigned Sales','Booking then Trip or Documents','Correct confirmed information.',[
 'For a changed voucher, select Create revised voucher.','Edit times, references, contacts or the appropriate rows.','Save and check the revision.','Issue the revised voucher after confirmation.','Open Documents.','Use Download quotation, Download invoice and Download latest voucher as available.','Share the latest current documents manually.'],
 'A new voucher version keeps the same voucher number and preserves earlier issued copies. Documents brings the three customer PDFs together.','The person sharing confirms the correct versions.','A changed agreed hotel, service, price or date needs the agreement process first. Cancelled or stale vouchers are shown as historical or needing review, not current instructions.')
workflow(o,'Complete travel and close money separately','The trip has finished.','Owner','Booking Overview or Trip; later Booking changes then More options then Balance review','Completion note and awareness of outstanding money.',[
 'Select Mark trip completed.','Review any unpaid balance or payment awaiting verification.','Confirm remaining payment work should stay open if that warning is shown.','Enter Completion note.','Select Confirm trip completed.','Continue payment and refund work as needed.','For final financial closure, open Balance review and resolve all blockers.','Enter Closing note and select Close financial settlement only when complete.'],
 'Trip completed records travel completion. Financial closure locks further money changes until an audited Owner reopen.','Owner finishes outstanding financial work.','Optional supplier setup is not required for manual Owner completion. Trip completion does not mark the balance paid. Use Reopen settlement with a reason if a later correction is required.')
workflow(o,'Create reusable package and invoice templates','Avoid entering the same package or company details again.','Owner','Package templates or Invoice template','Reusable package data or verified company, tax and bank details.',[
 'In Package templates, select New template or open an existing template with Edit.','Name the template and build its package structure.','Remove customer names, references and private notes before saving reusable content.','Keep Active enabled only for templates ready to reuse.','In Invoice template, fill company and bank details and choose the printed fields.','Use Refresh PDF preview and Open sample PDF.','Select Save new template version.'],
 'Package templates become starting points for new quotes. New invoice settings affect later draft and issued snapshots; old issued invoices keep their original snapshot.','Owner checks the next quotation or invoice before use.','Load company details from reference invoice requires Owner review before saving. Print copy labels are labels, not separate invoices.')
workflow(o,'Use reports and enquiry exports','Review work or download a customer list.','Owner; Sales sees its permitted records','Reports or Enquiries','Correct date meaning, filters and export scope.',[
 'In Reports, open Customer & trip register.','Choose Created period, custom dates, Stage, Status, Source, Lead, Destination or Search.','Select Apply filters.','Choose Export as Filtered records or All records I can access.','Select CSV or Excel.','Use Summary reports for on screen pipeline, workload, departures and Owner money totals.','For the short enquiry sheet, open Enquiries, set filters and use its Excel download.'],
 'Downloads follow the selected scope and role access. Summary reports have no Excel or CSV controls.','Owner uses the results for follow up and review.','Created filters and enquiry Last updated filters measure different dates. One customer with several enquiries can appear more than once in the register. Export totals are not a unique customer count.')
workflow(o,'Import customers and enquiries','Bring existing contacts and enquiries into the CRM.','Owner','Import data','CSV or XLSX, at most 500 rows and 2 MB.',[
 'Select Choose an Excel or CSV file.','Choose the worksheet and Import as Customers only or Customers + enquiries.','Check Default country code.','Use Match columns to map the source fields.','Select Preview import.','Review the warnings before proceeding.','Select Import valid rows for review only when the batch is suitable.','Review the imported customer and enquiry details before making them active work.'],
 'Imported work stays Needs review and does not start normal reminders until reviewed.','Owner corrects and activates the imported records.','The current import screen does not give a full per row merge editor. Correct a problematic source file before importing. Historical invoices, payments and bookings are not imported by this screen.')
workflow(o,'Manage attendance and office rules','Review daily staff attendance and requests.','Owner','Attendance','Correct office pin, policy and any review note.',[
 'Choose Attendance date or use previous day, next day or Today.','Filter staff and read Daily attendance.','Use Mark as holiday, Update holiday or Remove holiday for the selected date.','Review Requests to review and enter an Owner note as appropriate.','Select Approve or Reject after checking the request.','In Office attendance rules, place the pin on the map and set the radius and rules.','Select Save attendance rules.','Use Download CSV for the selected attendance overview.'],
 'Staff see approved corrections or off site attendance separately from original clock events. Owner monitors attendance rather than checking in.','Staff reviews the result in My attendance.','A pin inside the office circle is not enough when location accuracy is too poor. Keep real accuracy checks; use a reviewed attendance request when GPS fails.')
section(o,'Invoice template options',bullets=[
 'Company fields include legal business name, invoice title, phone, email, GSTIN, PAN, state, state code and registered address.',
 'Bank fields include bank name, account name, account number, IFSC and account type.',
 'Print fields include invoice prefix, number digits, authorised signatory, copy labels, footer note and payment terms.',
 'Visibility switches control delivery address, buyer GSTIN, bank details, HSN/SAC, quantity, unit price, GST rate, tax breakdown, TCS, payment summary, receiver signature and authorised signature.',
 'Round tax to rupee changes invoice calculation according to the saved setting. Verify the real PDF before issue.',
 'Logo and signature image controls are subject to size limits. Avoid adding unrelated personal document images.'])
section(o,'Extra financial options already present',bullets=[
 'Booking changes then More options contains Balance review and Financial history.',
 'Financial history can contain supplier bills, payments, supplier credit, expected and received recovery, refund approvals, payouts, approved expenses and linked reversals.',
 'These are separate obligations. Supplier credit is not cash and supplier recovery does not pay the customer refund automatically.',
 'General entries need a different Owner to review them. With one Owner, Sales submits and Owner reviews.',
 'Some supplier or expense entries need linked service or expense records from earlier features. Those creation screens are not part of the current simple Trip coordination page.',
 'For your normal workflow, use customer Payments and Refunds. Do not enter the same money again as another financial event.'])

s=guide('03-sales-guide','EarlyBird CRM Sales Guide',
 'Use this guide for calls, enquiries, package preparation and bookings assigned to you. Start with Overview and Tasks. Keep a clear next action. The Owner approves customer packages, issues invoices and verifies money.')
section(s,'What you can see',bullets=[
 'Owner sees all agency work. Sales customer access follows permitted ownership, created records and linked enquiry or booking work.',
 'You can work on enquiries where you are the lead, creator or an active added team member.',
 'Quotation preparation can follow that enquiry team. Bookings and service vouchers require the assigned Sales lead. Being a quotation collaborator does not give you every booking.',
 'You do not manage accounts, agency rules, invoice templates, saved package templates or imports.',
 'Owner private cost and margin notes are not part of Sales or customer documents.',
 'If a record disappears after reassignment or account changes, ask the Owner instead of using an old download link.'])
workflow(s,'Start your workday','You have signed in.','Sales','Overview, Tasks and Notifications','Your own name and Sales role.',[
 'Check the signed in identity.','Open Overview and read due or overdue tasks.','Open the enquiry or booking linked to the next task.','Use Notifications for assignments or review decisions.','Return to Tasks to update completed or rescheduled work.'],
 'Your queue shows permitted work. Reading an alert does not complete the task.','You contact the customer or prepare the requested work.','If there is no assigned work, ask the Owner to check Lead and team membership.')
workflow(s,'Create a new trip enquiry for a customer','A new or existing customer asks about a trip.','Sales','Enquiries then New enquiry','Customer, Source, Lead and known request details.',[
 'Search Customer.','Select the existing person or use Add customer and save their name and contact.','Enter destination and Source.','Choose Lead and add Team members if needed.','Keep Travel date type as Unknown, Flexible or Month when exact dates are not known.','Add known travellers, budget and services in Trip.','Set the next action and follow up.','Select Save changes.'],
 'The enquiry and its next follow up are saved. The Owner can see it without being added as a team member.','The lead makes the next call.','Use a new enquiry for a new trip by the same customer. Do not create another customer just because the destination changed.')
workflow(s,'Collect details during a call','You speak to the customer or try to reach them.','Permitted enquiry Sales member','Open enquiry then Start, Trip and Update follow-up','Actual call result and customer requirements.',[
 'Check contact details and destination in Start.','In Trip, add adults, children and ages, infants, date preference and budget.','Add services, who arranges them, hotel preference, rooms, pickup, drop off and special requirements.','Choose Call outcome as Connected, No answer or Call back.','Select Log this contact attempt and complete the current follow-up when appropriate.','Enter a new next action and date if another call is needed.','Select Save changes.','Read Activity to confirm the saved changes.'],
 'A real contact attempt is recorded and follow up work is updated.','The responsible lead follows the new date.','Do not leave a meaningless status update in place of a real call record. On hold needs a reason and review date. Lost needs a reason.')
workflow(s,'Share the enquiry work','Another Sales person should help.','Sales creator can change the lead; other permitted members have narrower team edits','Enquiry then Start','Active Owner or Sales colleague.',[
 'Check whether you created this enquiry.','Change Lead only if you are the creator or ask the Owner to do it.','Use Add team member for colleagues who need to help.','Select Save changes.','Tell the lead who is responsible for the next call.'],
 'Permitted added members can work on the enquiry. A lead change moves lead follow up responsibility.','The chosen lead checks the assignment and next task.','A collaborator cannot remove existing team members or change Lead without the required creator permission. Operations is not an enquiry lead.')
workflow(s,'Prepare a quotation draft','The customer wants a proposed package.','Permitted enquiry Sales member','Enquiry then Quote & package','Request checklist details and a clear request note.',[
 'Open Quote & package.','Complete the missing request details shown.','Select Request quotation and send the request.','Open the quotation workspace.','Use a template or Set up the package then Create package.','Edit the branded document with the day plan, stays, transport and terms.','Select Save draft.','Select Send for Owner review when it is ready.'],
 'The Owner can review the saved package. Sales cannot approve it.','Owner approves or asks for more information.','Undecided dates are allowed. Do not invent travel dates to pass validation. Templates and enquiry details are starting points that still need checking.')
workflow(s,'Fix missing information','The Owner returned the package.','Permitted Sales member','Quotation marked Needs information','Owner note and the missing details.',[
 'Read the Owner note.','Edit the requested parts of the document.','Select Save draft.','Use the displayed resubmit action to send it back for review.'],
 'Saving preserves the returned state until it is resubmitted.','Owner checks the updated package.','Check the named field or approval checklist. Repeated Save draft alone does not send the package back for approval.')
workflow(s,'Send the approved package','The quotation is approved and its PDF is ready.','Permitted Sales member','Quotation workspace','Correct approved version and sharing channel.',[
 'Select Download quotation PDF.','Check the PDF and share it manually with the customer.','Select Mark as sent.','Record the sharing time and channel.','If shared again later, use Record a resend.'],
 'The CRM records the manual sharing action and updates related follow up work.','You ask the customer for their decision.','Sent means staff recorded sharing. It is not a WhatsApp delivered or read receipt.')
workflow(s,'Record the customer decision','The customer replies to a shared package.','Permitted Sales member','Quotation workspace','Reply and reference or reason.',[
 'Choose Customer accepted, Customer wants changes, Customer needs time or Customer declined.','Enter the reply date, channel and reference or reason.','For acceptance, check the exact agreed priced version.','Save the reply.','If accepted, follow Open booking or Create booking.'],
 'Acceptance links to one booking. Needs time keeps a review follow up. Changes requested opens the revision route.','You prepare changes or continue with the booking.','A hidden or missing price cannot be used for acceptance and booking. The Owner must approve and share a priced revision first.')
workflow(s,'Make a revised quotation','The customer wants another hotel, activity or other package change.','Permitted Sales member drafts then Owner approves','Quotation workspace','Specific reason and replacement details.',[
 'Select Create revised quote.','Write the reason for the change.','Edit the new version and save the draft.','Select Send for Owner review.','After approval, download and share the new version.','Record sending and the customer reply again.'],
 'The old version stays as Previous version when replaced. A booked accepted revision uses the same booking.','Owner reviews any effect on invoice, money, dates and voucher.','After invoice issue or coordination, changed price or dates need Booking changes first. Do not create a second booking to work around a mismatch.')
workflow(s,'Update booking people and initial dates','An accepted trip needs confirmed details.','Assigned Sales lead','Booking then People & billing, Overview or Trip','Payer details, known traveller names and initial confirmed travel dates.',[
 'Open the assigned booking.','In People & billing, add billing contact and real traveller names.','Choose one Lead traveller.','Add optional document numbers only when needed.','Select Save booking details.','If travel dates have never been set, use Add confirmed dates and save them.','For changed dates already confirmed, use Request a date change.'],
 'The booking stores the people and dates for later documents.','Owner reviews the invoice or requested date change.','Adding optional PAN or passport numbers is not required just to draft a package. Do not overwrite the agreement by editing a voucher date only.')
workflow(s,'Report a customer payment','The customer says they have paid.','Assigned Sales lead','Booking then Payments','Amount, time, method and payer.',[
 'Select Record payment.','Enter the actual amount, received time, method and payer.','Add a reference or payment note if available.','Submit it for Owner verification.','Check the pending entry remains visible.','After the Owner verifies, check the receipt and balance.'],
 'The amount stays Awaiting verification until Owner review.','Owner verifies or rejects.','Do not describe a pending submission as a paid booking. Sales cannot verify or reverse a payment.')
workflow(s,'Request a booking change or cancellation','The agreed trip needs a new total, new dates or cancellation.','Assigned Sales lead','Booking changes then the booking','Customer request, revised amount or fee, effective date and reason.',[
 'Select Request a change or cancellation.','Choose Change trip details, Cancel part of trip or Cancel entire trip.','Enter the revised total or cancellation fee.','Add proposed dates when relevant.','For partial cancellation, choose the affected active traveller or service.','Write What changes? and Why is this change needed?','Send the request for Owner review.','After approval, record Customer accepted or Customer declined with the confirmation reference.'],
 'Only a reviewed and customer accepted change is applied. Previous agreement and invoice remain in history.','Owner checks money and coordinator checks the revised package or voucher.','One pending change must be resolved before another. Cancelling all travellers uses full cancellation. A completed trip cannot be fully cancelled.')
workflow(s,'Help with refunds','A booking has customer credit or an approved refund.','Assigned Sales lead submits; Owner reviews','Booking changes then Refunds','Amount, related refund, reference and reason.',[
 'Check available credit and the approved unpaid refund.','Use the available refund request action.','Enter the amount and reference.','Submit for Owner review.','For an actual payout request, enter it only after money has been sent.','Wait for Owner review before treating it as posted.'],
 'Requests and recorded payouts remain separate. A rejected refund request does not pay money.','Owner approves and posts supported financial actions.','No credit means the normal refund route is unavailable. Ask Owner to review the agreement or cancellation rather than changing the invoice price alone.')
workflow(s,'Coordinate a trip and prepare the voucher','The Owner assigned you as coordinator or asked you to prepare confirmed instructions.','Assigned Sales lead','Booking then Trip or Trip coordination','Actual confirmed travel instructions.',[
 'Read the accepted trip details and current booking dates.','Check hotel, transport and itinerary details with the relevant providers outside the CRM.','Open Service voucher and select Create service voucher.','Check guest name, contacts and Adult, Child and Infant counts.','Fill only applicable flight, hotel, itinerary and meeting point rows.','Add travel requirements, emergency contact, office contact and important notes.','Select Save voucher draft and review the proof.','Confirm the included services and select Issue voucher.','Share the latest issued version from Trip or Documents.'],
 'The voucher is a numbered confirmed instruction document. Owner approval is not a separate step for voucher issue.','You or Owner creates a voucher revision if confirmed instructions change.','Do not change the agreed hotel, service or price only in a voucher. Get the package or booking change agreed first. Resolve pending changes before issuing.')
workflow(s,'Use your tasks and alerts','Work is assigned, due, waiting or finished.','Sales','Tasks and Notifications','Accurate due time and work note.',[
 'Open the task from the queue or calendar.','Choose To do, In progress, Waiting, Done or Cancelled.','Add a Work note when waiting, completing, cancelling or rescheduling.','Select Save changes.','Open Notifications for new work or decisions.'],
 'Task updates remain in activity. A linked follow up task also keeps the enquiry next action in step.','The responsible person follows the saved action.','You can create your own task. Only Owner assigns an ordinary task to another person. Transfer an enquiry follow up by reassigning its enquiry, not the task alone.')
workflow(s,'Use your attendance','Start work, finish work or report a missing clock entry.','Sales','Attendance','Device location permission and a fresh accurate location.',[
 'Use Show my location to check the office circle and your reading.','Select Check in when starting work.','Select Check out when leaving.','For a missed entry, choose Request a correction.','For company work elsewhere, choose Request off-site attendance and enter date, times, work location and reason.','Select Send for Owner review.','Use My attendance and Period to review your saved days.'],
 'Clock events or reviewed attendance requests are stored. An approved request is shown separately.','Owner reviews requests; you check the result.','Location preview does not record attendance. Browser permission alone does not fix poor GPS accuracy. Work requests need a clear reason, not invented coordinates.')
workflow(s,'Download records and see the customer history','You need a work report or the customer PDFs.','Sales for permitted records','Enquiries, Reports, Customers or Booking Documents','Correct filters and record.',[
 'Use enquiry filters and the enquiry Excel download for the short follow up list.','Use Reports then Customer & trip register for CSV or Excel.','Choose Filtered records or All records I can access.','Open Customers then the customer for enquiries, quotations, bookings, tasks and invoices.','Open Booking then Documents for the accepted quotation, issued invoice and latest voucher.'],
 'Results and downloads follow your access, not the whole agency.','You share only the necessary current customer documents.','The report may show several enquiries for one customer. Summary reports have no export controls. Never treat an old downloaded file as proof of current permission or status.')
section(s,'Actions reserved for Owner',bullets=['Activate accounts, change roles, manage package templates, invoice templates and imports.','Approve quotations, issue or void invoices and change invoice charge rows.','Verify, reject or reverse customer payments and set minimum advance.','Choose the trip coordinator or approve an early start exception.','Approve general booking changes and directly cancel or restore trips.','Directly approve and record refunds, close or reopen financial settlement.','Approve attendance requests, set holidays and change office attendance rules.'])

p=guide('04-optional-operations-guide','EarlyBird CRM Optional Operations Guide',
 'Operations is an optional role. The main current process uses Owner and Sales. Use this guide only when the Owner has assigned you a trip. Your current trip screen is for viewing shared travel details, while your tasks and attendance can be updated.')
section(p,'Your available pages',table=[['Page','Use'],['Overview','Your tasks, assigned trips and unread alerts.'],['Trip coordination','Trips released and assigned to you.'],['Tasks','Your own work queue and calendar.'],['Attendance','Your own check in, check out, requests and history.'],['Notifications','Updates addressed to you.'],['Reports','Restricted workload and trip information, without the customer register or agency finance.']])
workflow(p,'Find and read an assigned trip','The Owner has given you trip work.','Assigned Operations member','Overview or Trip coordination','An active account and an assigned released trip.',[
 'Check the signed in name and Operations role.','Open your trip from Overview or Trip coordination.','Read the coordinator, traveller names and permitted contact.','Read the day plan, stays, transport and dates.','Contact the coordinator for missing information or requested changes.'],
 'You see the permitted trip information without invoice or payment details.','Owner or Sales updates agreed details and confirms arrangements.','No trips assigned means no released trip currently matches your assignment. The current simple trip screen does not offer supplier, vehicle, incident or trip progress entry forms.')
workflow(p,'Update your task','Your assigned work is in progress, delayed or complete.','Operations member for their own tasks','Tasks','A work note and accurate due time.',[
 'Open the task in the work queue or calendar.','Choose the correct Status.','Enter a Work note for waiting, completing, cancelling or moving the due time.','Select Save changes.'],
 'The task and its activity record update.','Owner or coordinator reviews work when needed.','Do not use Done to confirm a whole booking is complete. Only the Owner has the current simple trip completion action.')
workflow(p,'Record attendance or request attendance away from office','You start work, leave or do company work at another place.','Operations member','Attendance','Location permission, or a clear attendance request.',[
 'Use Show my location when checking the office circle.','Select Check in at the start of work.','Select Check out when finished.','For a missing time, choose Request a correction.','For off site company work, choose Request off-site attendance.','Fill the date, work times, location and reason and send for Owner review.','Review the Owner decision and your attendance period history.'],
 'The CRM records accepted clock events or approved requests.','Owner reviews exceptions.','Do not mark attendance on someone else account. A location inside the circle can still be rejected for poor accuracy.')
section(p,'Optional permissions in Team and setup',bullets=[
 'The Owner account form still lists Edit trip notes, Update trip timings, Attach expense evidence and Submit logistics requests.',
 'These permission checks exist in older server actions. Their detailed forms are not exposed by the current simple Trip coordination screen.',
 'Do not expect selecting a permission to add an editing button to your current trip page.',
 'Ask the Owner or Sales coordinator to record a needed change. Do not use a shared Owner account.'])
section(p,'Information you cannot access',bullets=['Customer directory and enquiries.','Quotation workspace, prices, internal cost and margin.','Booking invoice and customer payment screens.','Payer billing details, PAN, passport numbers or payment evidence.','Booking changes, refunds, imports, templates and staff administration.','Another person attendance history or tasks outside your permissions.'])
section(p,'Phone use and connection',bullets=['Use the bottom navigation and More for the permitted pages.','Check the account identity in More. Use Sign out when finished on a shared phone.','An offline warning means you should reconnect before saving. Private CRM records are not made available for offline editing.','If a task or trip is no longer available, contact the coordinator. It may have been reassigned or access may have changed.'])

c=guide('05-common-situations','EarlyBird CRM Common Situations Guide',
 'Use this guide when the normal customer to trip flow changes. Find the situation, use the named page and check the result. Trip status, invoice history and real money are separate records.')
cases=[
('The same customer wants another trip','Use the same Customers record. Open Enquiries then New enquiry and select that person. Store this new destination and request in its own enquiry.','The customer history can show several enquiries and bookings. The register has one row per enquiry, so the name can repeat.'),
('Two customers have the same name','Compare contact details and the actual person. Review the duplicate warning. Confirm a separate record only when it is a different person or a deliberate separate contact.','No automatic merge should be assumed. A name match is not a reliable identity check.'),
('Travel dates are not decided','Keep the enquiry date mode Unknown, Flexible or Month. In the quotation use the undecided or flexible date choice and Day 1, Day 2 instead of invented dates.','Dates and validity are optional for quotation sharing. The booking needs real dates before voucher issue.'),
('The quotation has no price','Owner can hide price in the customer PDF. Approve and share the package for discussion. Later create and share a priced revision for customer acceptance.','A hidden or absent price cannot create the agreed booking amount.'),
('The hotel dates are only partly filled','Leave both dates empty when undecided. If check in is entered, enter check out too. Check out must be later.','Hotel property and room count are still required when accommodation is included.'),
('The customer wants more time','After recording sharing, choose Customer needs time. Enter the reason and save. Review the created follow up rather than repeatedly sending the same PDF.','The hold decision has its own review work. It is not acceptance.'),
('The customer wants package changes','Use Customer wants changes, give the reason and Create revised quote. Edit, save, send for Owner review, approve, share and record the reply again.','The old approved PDF stays unchanged. Use the new accepted version for current booking work.'),
('The customer declines','Choose Customer declined and enter the reason. Do not mark the booking complete or record a payment just to close the enquiry.','If a booking already exists, handle its cancellation and money through Booking changes.'),
('The quote is expired','If it has a validity deadline that passed, create a current reviewed version before acceptance. Confirm rates and availability again.','An absent validity date is different from a past validity date.'),
('The revised package already has a booking','Continue on the same booking. Before invoice issue and coordination, accepted revisions can update the agreement and draft. Later price or date changes need Booking changes first.','A revised package with unchanged permitted price and dates can update the booked trip after approval and acceptance. Check invoice and voucher review notices.'),
('An invoice with GST differs from the quote','Check the final agreed customer total. If 57,750 includes 5 percent GST, a taxable base of 55,000 plus GST is 57,750. Do not add GST again to 57,750.','Save the draft and inspect the preview. Issue is blocked while the grand total differs from the booking. Use a reviewed agreed price change only if the customer agreed to pay a different total.'),
('Only the invoice description needs changing','For an unissued draft, Owner edits the description or Note row, keeping the final amount correct. Cancel edits discards unsaved input.','After issue the original is fixed. Simple void and correction is restricted; otherwise use the proper adjustment route. Editing invoice text is not a booking change by itself.'),
('The Owner wants a new confirmed date directly','Open Booking Overview or Trip then Update confirmed dates. Enter both dates, reason and customer reference and Save new dates.','The direct update appears in Booking changes history. Assigned Sales requests changes to existing dates instead.'),
('Seven travel days are shown for a four day plan','Check whether extra days are separate customer travel. If not, open the booking date editor and use Use 4-day package dates, then save with the required confirmation.','A four day package starting 7 May ends on 10 May. A longer window does not generate extra itinerary days automatically.'),
('A payment is waiting for verification','Owner checks the actual money and verifies or rejects the submission. Sales waits for that result.','The pending amount stays separate from Received. A payment screenshot does not confirm money.'),
('A customer pays twice or overpays','Owner verifies only actual receipts. Check duplicate references. If the actual received amount exceeds the agreement, review customer credit and the Refunds tab.','Do not add a false invoice row to use up credit. Keep extra credit and approved refund due separate.'),
('A verified receipt was wrong','Owner opens Reverse verified payment, enters a reason and records reversal. Review affected allocations or refunds if blocked.','The receipt remains historical and Reversed. A failed or blocked reversal does not change the balance.'),
('The customer asks for 10000 back and will pay later','The normal refund screen requires customer credit or an approved refund. If the full agreed trip amount is still owed and there is no credit, the current normal refund route does not support returning part of an advance while keeping the same debt.','Do not lower the agreement falsely or reverse a real payment to imitate a payout. This needs a separately approved business rule before it can be offered.'),
('The trip is cancelled after a partial payment','Owner uses Cancel trip and reviews the cancellation fee and refund due. Confirm cancellation and set up the refund. Record each actual payout in Refunds.','Travel stops immediately. Cancellation pending refund changes to Cancelled after the last owed payout. The customer balance and cancellation fee remain traceable.'),
('The cancellation fee is greater than the amount received','Check and agree the fee. The remaining agreed fee can still be owed. No customer refund is due if nothing remains refundable.','Owner can record a remaining cancellation fee payment where allowed. Cancelled does not mean all money work is resolved.'),
('Only part of the trip is cancelled','Assigned Sales requests Cancel part of trip and selects affected active travellers or services. Enter the revised total, explanation and reason. Owner reviews, then customer confirmation applies it.','Cancelling all active travellers must use full cancellation. Keep unaffected travel and records in place.'),
('A refund is paid in two instalments','Approve the total refund once. After the first real payout, use Record refund payment for that amount. Record the second payout later against the remaining obligation.','The unpaid approved balance stays visible. Do not approve the same money again for each instalment.'),
('A paid refund is reversed','Use the reviewed financial reversal process, not a new customer receipt. Check the reopened refund balance.','A cancellation that again owes a payout must show Cancellation pending refund. Trip work stays stopped.'),
('The customer resumes after a cancellation','Owner selects Undo cancellation when available. Record the reason and customer agreement, restore, then review money, dates, service confirmations and voucher.','Real payouts stay in history and may create a new amount to collect. Undo is not an automatic supplier rebooking.'),
('Pickup time or hotel confirmation number changes','If it is only a confirmed instruction inside the agreed promise, revise the service voucher. Add the real reference, time and contact, save and issue the new version.','If the promised hotel, included service, dates, price or pickup window changes, use the agreement change process first. Voucher editing does not sync back into the quotation.'),
('The package says two adults but the booking has one saved name','Check the expected group and the actual travelling people. Add the second known traveller in People & billing or check the voucher suggested counts before issue.','Do not invent names. Voucher counts can use the accepted adults when only the lead has been saved, but staff must still verify the real group.'),
('A PDF is unavailable','Check the record and role access. Wait for a successful approval or issue. Owner uses Retry PDF for a failed quotation when offered. Check saved cover availability.','An old link, unavailable cover storage or missing approved snapshot can stop download. Do not treat a visible download button as proof the downloaded content is correct.'),
('The latest voucher is marked for review','Open Trip, resolve pending booking or package changes, create a revised voucher and check it against the accepted package and current booking dates.','Old issued versions stay in history. Cancelled vouchers must not be shared as current travel instructions.'),
('The trip is finished but the customer still owes money','Owner uses Mark trip completed and acknowledges remaining payment work with a completion note.','The trip status can be complete while the balance remains due. Financial closure is a separate Owner review.'),
('A save says the data is outdated','Keep a copy of the unsaved text if needed. Refresh the record, read the latest change, then reapply the intended update.','Another save or background action may have changed the record. Repeated clicks with the old version do not safely overwrite it.'),
('The staff member is inactive or reassigned','Owner opens Team & setup, chooses the correct role or replacement and saves. Reopen the record as the new responsible person.','Previously downloaded files may still exist on a device. They do not prove current access.'),
('Location permission is allowed but check in fails','Allow location for the exact site and enable device location. Try fresh precise GPS on a phone outdoors. Compare the reported accuracy with Maximum GPS accuracy.','A location marker inside the radius can still be too approximate. Increasing office radius alone does not improve the reported accuracy.'),
('A clock entry was missed or staff worked away from office','Staff uses Attendance then Request a correction or Request off-site attendance. Enter date, times, reason and off site place if applicable. Owner reviews it.','Approval is shown separately and original clock events remain in history. The normal location route is not replaced with invented coordinates.'),
('A report seems to repeat customers or money','The register is organised around enquiries and linked trips, not unique names. Check enquiry, booking and invoice numbers, export scope and date filters.','Payments totals cover all matching bookings by currency. Page rows, a customer count and an enquiry count are different measures.'),
('The app is offline or a request fails','Reconnect before saving. Read the error, use the shown Retry or Refresh control, then check whether the original action saved before repeating a financial entry.','No saved success means you must verify the result. PWA installation does not provide offline private records or automatic offline payment syncing.')]
for title,act,check in cases:section(c,title,paragraphs=[act],bullets=['Check the result. '+check])
section(c,'Where changes appear',table=[['You change','Where to do it','Where to check it'],['Customer contact','Customers or allowed customer edit','Customer profile. Earlier issued PDFs keep their saved copy.'],['Enquiry need or next action','Enquiry Start, Trip or Update follow-up','Enquiry Activity, Tasks and relevant register.'],['Unapproved package content','Quotation draft','Saved preview and approval checklist.'],['Approved package content','New quotation version','Version history, accepted booking after approval and acceptance.'],['Confirmed booking dates','Owner direct date edit or reviewed request','Booking, Booking changes and voucher review warning.'],['Draft invoice fields','Owner Invoice editor','Saved draft proof. This does not change the agreed booking total.'],['Customer money received','Booking Payments then Owner verification','Booking, Payments, register and receipt.'],['Refund payout','Booking changes Refunds','Remaining approved refund, booking balance and financial history.'],['Actual hotel reference or contact','Voucher draft or revision','Latest issued voucher and Documents.'],['Trip completion','Owner Mark trip completed','Trip status. Outstanding finance remains open.']])

workflow(g,'Sign in or request access','You are joining or returning to the agency workspace.','All staff roles','The agency sign in page','Your own activated email account and password.',[
 'Enter Email and Password, then select Sign in.','If you do not have an account, use the account request option on the sign in page.','Enter your name, email and matching passwords and submit the request.','Wait for the Owner to choose your role and activate the account.','After signing in, check your own name and role before opening work.'],
 'An active staff account reaches its permitted workspace. A new request remains pending until Owner activation.','Owner reviews a new request; returning staff starts from Overview.','Use a password of at least 12 characters. Use the same site address each time. localhost and 127.0.0.1 do not share site cookies. Sign out deliberately on shared devices.')
workflow(o,'Create and manage tasks and alerts','Work needs a responsible person and due time.','Owner','Tasks or Notifications','Task name, active assignee, due time and work note.',[
 'Select New task.','Enter Task, Assigned to and Due date & time.','Choose Status and add a Work note.','Select Save changes.','Open an existing task to complete it, reschedule it or set Waiting with a reason.','Use the calendar month arrows or the work queue to find tasks.','Open Notifications to read an alert and visit the linked work.'],
 'The task is stored and assignment or reschedule alerts are created. A linked enquiry follow up is kept in step.','The assigned person does the work and updates the task.','Opening an alert does not complete a task. The calendar shows the tasks loaded for the current list filters and page; use the queue and search for more records.')
section(o,'Quotation details available in the editor',bullets=[
 'Overview has title, destinations, optional travel dates, date preference, adults, children and ages, infants, summary and included service types.',
 'Each day has day number, optional date, place, pickup or time window, duration, title, activities, transfers, stay, meals and notes. Use Add day, Duplicate or Remove where needed.',
 'Each stay has city, property, optional paired dates, nights, room category, rooms, occupancy, meal plan, extra bed and stay notes.',
 'Each transport leg has mode, responsibility, from, to, optional date, local time, time zone, vehicle, provider, booking reference and details. Customer booked services stay outside the agency package price.',
 'Terms include inclusions, exclusions, currency, optional validity, cancellation terms, vehicle and luggage conditions, locally paid fees and customer notes. Fill empty terms supplies editable starting text.',
 'The branded document supports removing optional term sections, restoring them and adding named note sections at a chosen position. Delete section removes a custom note section.',
 'Owner only internal notes remain private. Keep real customer terms in the customer facing sections.'])
section(o,'Office attendance rule meanings',table=[['Rule','Why it is used'],['Office pin and radius','Defines the area where office check in is allowed. The pin is not a live staff tracker.'],['Maximum GPS accuracy','Rejects an overly approximate reading. An accuracy of 500 m means the device cannot place the user precisely enough for a smaller threshold.'],['Maximum location age','Rejects an old reading. A fresh location is requested for each check in and check out.'],['Work starts and grace minutes','Decides whether the arrival is late. Approval of a correction is displayed separately from lateness.'],['Work ends','Sets the normal end of the workday used by attendance rules. It does not press Check out for the person.'],['Working days and holidays','Separates normal office days from planned days off. Staff who actually work on a day off can submit a request.']])
section(o,'Report download fields',paragraphs=['Customer & trip register uses a compact export while its on screen detail view can show more information.'],bullets=[
 'Contact and trip: serial number, customer name, contact number, enquiry date, destination, travel dates, adults, children and ages, infants, assigned person and source.',
 'Work status: enquiry stage, booking status, next follow up, next action, booking number, services, last updated and remarks.',
 'Document links: quotation number, package reference, version, invoice number and invoice status.',
 'Booking money: currency, agreed amount, payments tracked, received verified, awaiting verification, balance due, other credit, approved refund due and refund paid.',
 'The short enquiry export has 13 columns: S.No., Enquiry date, Customer name, Contact number, Adults, Children, Travel dates, Destination, Source, Assigned to, Status, Next follow-up (IST) and Remarks.'])
section(o,'Voucher tables and optional sections',bullets=[
 'Header: optional voucher number before first issue, guest name, destination, travel from and to, phone, email, adults, children and infants. No. of Pax adds those counts.',
 'Flight details: movement, airport, airline, flight number, date, time, terminal and gate.',
 'Hotels: city, hotel, nights, rooms, room type or meal plan, check in and out, confirmation number and booked by.',
 'Itinerary: day, date, time, program and transfer type. Airport meeting point: airport, representative, contact and meeting point.',
 'Use Add row, Move up or Remove within a table. Leave an irrelevant table empty. Each table supports up to 120 rows.',
 'Travel requirements, emergency contact, office contact, operations contact and important notes hold confirmed practical instructions.',
 'When the suggested counts are right, Use suggested passenger counts can restore them. Confirm booking dates rather than overriding them only in the voucher.',
 'A saved, checked draft is required before issue. A revision keeps its voucher number, gets a new version and keeps earlier PDFs.'])

# Normalise instruction labels to the current exact controls.
for document in docs:
 for part in document['sections']:
  for field,value in list(part.items()):
   if isinstance(value,str):part[field]=value.replace('Send for Owner review','Send to Owner for review')
   elif isinstance(value,list) and field in ['steps','bullets']:part[field]=[x.replace('Send for Owner review','Send to Owner for review')if isinstance(x,str)else x for x in value]
for part in s['sections']:
 if part['title']=='Fix missing information':part['steps'][3]='Select Resubmit information, add the update note and select Resubmit.'

f=guide('06-workflow-charts','EarlyBird CRM Workflow Charts',
 'Use these charts to see who acts next. A decision that needs review returns to the person named in the chart. The charts show the normal current workflow and the main supported alternatives.')
chart_data={
 'full':('Customer to completed trip',['Customer contact','Enquiry and follow up','Package draft','Owner approval','Manual sharing and reply','Accepted priced booking','Invoice and verified payments','Confirmed voucher and travel','Owner marks trip completed'],['Customer changes their mind: revise or use Booking changes.','Outstanding payment or refund remains open after travel finishes.']),
 'owner':('Owner work',['Review assigned work','Check package draft','Approve or ask for details','Review accepted booking','Issue invoice and verify money','Choose coordinator','Manage changes or refunds','Confirm trip completion','Close finances when ready'],['Owner directly updates confirmed dates, cancels, refunds or restores where permitted.','General booking change requests need a different Owner reviewer; with one Owner, Sales submits.']),
 'sales':('Sales work',['Open tasks or enquiry','Call and collect details','Set next follow up','Draft package or revision','Send for Owner review','Share approved PDF','Record customer decision','Complete assigned booking data','Prepare voucher and follow up'],['Customer wants changes: return to a revised draft and Owner review.','Sales reports money; Owner verifies it.']),
 'revision':('Quotation changes',['Record requested changes','Create revised quote','Edit and save new version','Sales sends for review','Owner approves','Share and mark as sent','Record customer acceptance','Update same booking'],['Before booking: the accepted priced version can create one booking.','After invoice issue or coordination: price or date changes use Booking changes first.','Cancellation pauses revised sharing; original history remains.']),
 'invoice':('Booking invoice and money',['Accepted priced package','Open one booking','Check people and billing','Owner edits invoice draft','Check total and PDF','Owner issues invoice','Record customer payment','Owner verifies receipt','Review balance and refunds'],['Wrong invoice total: correct tax base or get the new agreement reviewed.','Pending, rejected and reversed receipts do not count as verified received money.']),
 'cancel':('Cancellation refund and undo',['Customer confirms cancellation','Owner checks fee and receipts','Confirm cancellation','Refund due means stop travel','Record each real payout','Last refund completes cancellation','Optional customer asks to resume','Owner uses Undo cancellation','Review money and reconfirm travel'],['No refund due: booking can become Cancelled immediately.','Reversing a cancellation payout can reopen refund work.','Undo keeps real payouts in history and may create a renewed balance.']),
 'voucher':('Coordination and voucher',['Accepted booking','Owner chooses coordinator','Read agreed trip plan','Confirm real included services','Create voucher from suggestions','Check counts dates and references','Save and issue voucher','Share latest issued version','Revise instructions if needed'],['Preparing a voucher does not require full customer payment.','Issue needs booking dates, service confirmation and no unresolved package change.','Changed agreed service or price: update agreement before voucher.']),
 'tasks':('Tasks and notifications',['Assign enquiry or task','CRM creates relevant alert','Staff opens linked record','Do the actual work','Save result or call attempt','Set next action and due time','CRM updates task','Staff completes with work note','Owner reviews overdue work'],['Reading an alert does not complete work.','An overdue alert depends on the reminder worker running.','On hold and waiting need a clear reason and a next review.'])}
for key,(title,nodes,notes) in chart_data.items():section(f,title,diagram=key,bullets=notes)

v=guide('07-verification-record','EarlyBird CRM Documentation Verification Record',
 'This record is for the person maintaining the guides. It separates current screen inspection, code review and remaining checks. It is not a production acceptance certificate. The user guides contain the working instructions; this record contains their evidence and limits.')
section(v,'Review method',bullets=[
 'Read the supplied documentation instructions and project AGENTS, CONTEXT, README and phase plan.',
 'Reviewed current route access, server permissions, customer and enquiry rules, quotation lifecycle, bookings, invoices, payments, settlements, vouchers, reports, imports, attendance and activity code.',
 'Opened a separate built application on local port 3191 with a disposable local MongoDB replica set. Existing .env files and Atlas records were not used.',
 'Created fictional Owner, Sales and Operations accounts in that disposable database. Checked each session identity through its authenticated response.',
 'Used the current fictional scenario matrix for screen review. Do not assume those exact relative sample dates match an older live seed.',
 'Recorded rendered page text, controls, select options and screenshots for lists and detail pages. Checked desktop at 1440 pixels and phone navigation at 390 pixels.',
 'No application feature code, live records or seed data were changed for this documentation task.'])
section(v,'What has and has not been verified',table=[['Evidence','Meaning'],['Screen inspected','The screen was opened in the isolated built app with the stated role. Text and controls were read.'],['Code reviewed','The current UI handler, server permission or rule was read. It is not a claim that every edge case was executed during this task.'],['Access request checked','A specific authenticated request returned the recorded allowed or denied result.'],['Needs verification','The action, device behaviour or deployment dependency was not fully exercised in this documentation review.']])
section(v,'Features covered',table=[['Area','Guides','Current source'],['Navigation and role access','Application, Sales, Operations','src/lib/workspace-access.ts; src/components/crm-app.tsx'],['Accounts and session restrictions','Owner, Common situations','src/server/auth.ts; src/server/crm.ts'],['Customers and private numbers','Owner, Sales, Common situations','src/server/crm.ts; customer-detail-page.tsx; customer-document-numbers.tsx'],['Enquiry team calls and follow ups','Owner, Sales, Common situations','src/lib/domain.ts; src/server/crm.ts; crm-app.tsx'],['Package setup and inline editing','Owner, Sales','quotations.tsx; quote-inline-editor.tsx; src/lib/package-document.ts'],['Templates covers terms and tax','Owner, Sales, Common situations','src/server/quotes.ts; quote-cover.ts; src/lib/quote-domain.ts'],['Approval sharing reply and versions','Owner, Sales, Charts','src/server/quotes.ts; quote-pdf.ts'],['Booking conversion and agreed revisions','Owner, Sales, Common situations','src/server/bookings.ts; src/server/quotes.ts'],['Dates travellers and billing','Owner, Sales, Common situations','bookings.tsx; booking-trip-actions.tsx; src/server/bookings.ts'],['Invoice draft issue print and correction','Owner, Common situations','src/server/invoices.ts; financial-pdf.ts; invoice-document-editor.tsx'],['Receipts review reversal and advance','Owner, Sales, Common situations','src/server/bookings.ts; booking-finance-overview.ts'],['Payment register and totals','Owner, Sales','booking-payments.tsx; src/server/booking-payments.ts'],['Changes refunds cancel and restore','Owner, Sales, Common situations','settlements.tsx; src/server/settlements.ts; src/lib/settlement-domain.ts'],['Coordination and completion','Owner, Sales, Operations','operations.tsx; src/server/operations.ts; booking-trip-actions.tsx'],['Voucher draft issue revision and history','Owner, Sales, Common situations','service-voucher.tsx; src/server/service-vouchers.ts; service-voucher-pdf.ts'],['Combined PDF download area','Owner, Sales, Common situations','bookings.tsx; src/app/api/documents'],['Tasks alerts reminders and unsaved work','All role guides, Common situations','crm-app.tsx; unsaved-edits.ts; reminders.ts; reminder-batches.ts; alert-destination.ts'],['Attendance requests map holidays and periods','Owner, Sales, Operations, Common situations','attendance.tsx; activity-panel.tsx; src/server/attendance.ts; team-activity.ts'],['Report register summary and enquiry export','Owner, Sales, Common situations','reports.tsx; src/server/reports.ts; customer-register.ts; enquiry-export.ts'],['Import customer and enquiry batches','Owner','crm-app.tsx Imports; src/server/imports.ts'],['Mobile navigation installation and offline limits','Application, Operations','crm-app.tsx; pwa-register.tsx; public/sw.js; src/app/manifest.ts']])
section(v,'Differences found in older plans and current screens',bullets=[
 'Older plans say only Owner prepares packages. Current code allows permitted Sales staff to draft and revise while Owner approves.',
 'Older phase notes describe mandatory supplier, driver, vehicle and readiness steps. The current Trip coordination screen is a simple accepted trip view. Owner manual completion is supported.',
 'The account form still offers optional Operations capability switches, but their detailed forms are not shown in the current simple operations component.',
 'Current cover storage supports private Vercel Blob in deployment and private local development files. It is not the old generic Cloudinary upload plan.',
 'Quotation approvals can store approved data and generate PDFs on download. Some legacy stored binary documents still have their older path.',
 'Current PWA registration and manifest exist. Older planning text that says installation is only planned is no longer a complete description.',
 'The current report register export has 33 compact columns, including package reference, quote version and booking finance. The on screen detail view has more fields.',
 'General self approval remains blocked. Direct Owner date changes, cancellation, refund and restore actions are explicit supported exceptions.'])
section(v,'Application issues observed during the review',bullets=[
 'The isolated matrix 15A People & billing screen displays Expected 0 adults even though its accepted package and saved traveller list contain two adults. The demo fixture has no expectedTravellers field and that caption defaults to zero. Check real booking fixtures and that caption in a separate application fix.',
 'Dedicated booking pages show Back to bookings twice in the inspected desktop screen. This is a small navigation duplication, not a second booking.',
 'The simple Trip coordination help text still says Start coordination while the current handoff button says Assign coordinator and start. The guides use the actual button label.',
 'The customer register status filter list still includes some older internal labels and does not include every recent cancellation state. Its rows and the dedicated payment or booking filters should be compared when testing cancellation reporting.',
 'The import preview displays the first 100 preview rows and provides a batch Import valid rows for review button. It is not a full interactive row by row merge tool.',
 'Older Operations capability controls and financial supplier entry options remain available in code even though the current normal workflow deliberately avoids supplier and vehicle setup.',
 'These observations are documented only. No application fixes were made as part of creating the guides.'])
section(v,'Checks still needed before treating the guides as production sign off',bullets=[
 'Run each save, approval, payment review, cancellation, refund instalment, refund reversal and restore path on authorised staging records. Screen inspection alone is not full end to end execution.',
 'Check the issued quotation, invoice, receipt, voucher and adjustment PDFs with real company settings, long content and non English names.',
 'Check phone location and attendance on real Android and iPhone devices, including denied permission, poor accuracy, holiday work and approved corrections.',
 'Check the unsaved edits prompt with real Android Chrome and iOS Safari Back, reload and tab changes.',
 'Check the deployed reminder worker or scheduled job actually runs. Saving a due date does not prove a deployed reminder was sent.',
 'Verify deployment storage access for cover photos, session settings, backups, restore rehearsal and monitoring separately.',
 'Confirm tax and statutory invoice correction requirements with the person responsible for the agency accounts. Printable CRM adjustments are not statutory credit notes.',
 'Decide separately whether a future temporary return of an advance while keeping the full debt should be supported. It is not described as a normal available refund.',
 'No new request for business scope is needed to use the documented current features. Those listed deployment and unsupported workflow checks remain open.'])

def diagram(key):
 title,nodes,notes=chart_data[key];W=1620;cols=3;cellw=480;cellh=100;gapx=45;gapy=60;rows=(len(nodes)+2)//3;H=60+rows*(cellh+gapy)
 im=Image.new('RGB',(W,H),'white');draw=ImageDraw.Draw(im);font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',25)
 for i,node in enumerate(nodes):
  r,c=divmod(i,cols);x=45+c*(cellw+gapx);y=30+r*(cellh+gapy)
  draw.rounded_rectangle((x,y,x+cellw,y+cellh),radius=13,fill='#EDF5FF',outline='#1763A6',width=3)
  lines=textwrap.wrap(str(i+1)+'  '+node,29)
  for n,line in enumerate(lines):draw.text((x+20,y+18+n*30),line,font=font,fill='#17324D')
  if c<2 and i<len(nodes)-1:
   ay=y+cellh//2;draw.line((x+cellw+5,ay,x+cellw+gapx-6,ay),fill='#1763A6',width=4);draw.polygon([(x+cellw+gapx-6,ay),(x+cellw+gapx-18,ay-8),(x+cellw+gapx-18,ay+8)],fill='#1763A6')
  elif i<len(nodes)-1:
   # Numbered reading order continues on the next line without crossing other boxes.
   draw.text((x+15,y+cellh+10),'Continue at '+str(i+2),font=font,fill='#385D80')
 im.save(ASSET/(key+'.png'))
for key in chart_data:diagram(key)

def hyperlink(p,text,target):
 h=OxmlElement('w:hyperlink');h.set(qn('r:id'),p.part.relate_to(target,'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',is_external=True))
 r=OxmlElement('w:r');pr=OxmlElement('w:rPr');c=OxmlElement('w:color');c.set(qn('w:val'),'135FA6');pr.append(c);r.append(pr);t=OxmlElement('w:t');t.text=text;r.append(t);h.append(r);p._p.append(h)

def label(doc,key,value):
 p=doc.add_paragraph();p.paragraph_format.space_after=Pt(4);p.paragraph_format.keep_with_next=key in ['When to use','Who','Open','Have ready','After saving','Next person'];p.add_run(key+'  ').bold=True;p.add_run(value)

def build(d):
 doc=Document();sec=doc.sections[0];sec.page_width=Inches(8.27);sec.page_height=Inches(11.69)
 sec.top_margin=Inches(.65);sec.bottom_margin=Inches(.65);sec.left_margin=sec.right_margin=Inches(.7)
 for name in ['Normal','Title','Subtitle','Heading 1','Heading 2','Heading 3']:
  st=doc.styles[name];st.font.name='Arial';st.font.color.rgb=RGBColor.from_string('000000')
  st._element.get_or_add_rPr().rFonts.set(qn('w:hAnsi'),'Arial')
 for st in doc.styles:
  for el in list(st._element.iter(qn('w:pBdr'))):el.getparent().remove(el)
 norm=doc.styles['Normal'];norm.font.size=Pt(10.5);norm.paragraph_format.line_spacing=1.08;norm.paragraph_format.space_after=Pt(6)
 toc=doc.styles.add_style('Guide Contents',1);toc.base_style=norm;toc.font.size=Pt(9.5);toc.paragraph_format.line_spacing=1;toc.paragraph_format.space_after=Pt(0)
 for name,size in [('Title',27),('Heading 1',16),('Heading 2',12)]:
  st=doc.styles[name];st.font.size=Pt(size);st.font.bold=True;st.paragraph_format.space_before=Pt(15);st.paragraph_format.space_after=Pt(7)
 doc.core_properties.author='EarlyBird Vacations';doc.core_properties.title=d['title'];doc.core_properties.subject='Role based workflow and user instructions'
 logo=ROOT/'public/earlybird-vacations-logo.png'
 if logo.exists():doc.add_picture(str(logo),width=Inches(1.9))
 doc.add_paragraph(d['title'],'Title');doc.add_paragraph(d['intro'])
 p=doc.add_paragraph('Guide contents');p.runs[0].bold=True
 for i,s in enumerate(d['sections'],1):
  p=doc.add_paragraph(style='Guide Contents');h=OxmlElement('w:hyperlink');h.set(qn('w:anchor'),f'guide_section_{i}');r=OxmlElement('w:r');t=OxmlElement('w:t');t.text=f'{i}. {s["title"]}';r.append(t);h.append(r);p._p.append(h)
 doc.add_page_break()
 for si,s in enumerate(d['sections'],1):
  heading=doc.add_heading(s['title'],1);start=OxmlElement('w:bookmarkStart');start.set(qn('w:id'),str(si));start.set(qn('w:name'),f'guide_section_{si}');end=OxmlElement('w:bookmarkEnd');end.set(qn('w:id'),str(si));heading._p.insert(0,start);heading._p.append(end)
  for p in s['paragraphs']:doc.add_paragraph(p)
  for key,lab in [('when','When to use'),('who','Who'),('where','Open'),('need','Have ready')]:
   if key in s:label(doc,lab,s[key])
  if 'steps'in s:
   for i,step in enumerate(s['steps'],1):
    p=doc.add_paragraph(f'{i}. {step}');p.paragraph_format.left_indent=Inches(.14);p.paragraph_format.first_line_indent=Inches(-.14);p.paragraph_format.space_after=Pt(3)
   for key,lab in [('after','After saving'),('next','Next person'),('check','If something is wrong')]:label(doc,lab,s[key])
  for b in s['bullets']:doc.add_paragraph(b,'List Bullet')
  if 'table'in s:
   rows=s['table'];t=doc.add_table(rows=0,cols=len(rows[0]));t.style='Light Shading Accent 1'
   for ri,row in enumerate(rows):
    cells=t.add_row().cells
    for ci,text in enumerate(row):
     cells[ci].text=str(text)
     for p in cells[ci].paragraphs:
      for r in p.runs:r.font.size=Pt(9.5);r.font.color.rgb=RGBColor.from_string('000000');r.bold=ri==0
     if ri==0:
      shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E7EFF8');cells[ci]._tc.get_or_add_tcPr().append(shade)
    trpr=t.rows[-1]._tr.get_or_add_trPr();cant=OxmlElement('w:cantSplit');trpr.append(cant)
    if ri==0:rep=OxmlElement('w:tblHeader');trpr.append(rep)
  if 'diagram'in s:
   doc.add_picture(str(ASSET/(s['diagram']+'.png')),width=Inches(6.85))
  if s.get('image'):
   shape=doc.add_picture(str(ASSET/s['image']),width=Inches(2.65 if 'mobile' in s['image'] else 6.7));shape._inline.docPr.set('descr','Application screen with fictional review records');doc.add_paragraph(s.get('caption',''),'Caption')
 footer=sec.footer.paragraphs[0];footer.alignment=2
 r=footer.add_run('EarlyBird CRM  |  ');r.font.size=Pt(8);r.font.color.rgb=RGBColor.from_string('555555')
 field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
 doc.save(OUT/(d['key']+'.docx'))
 # Readable sources and browser companion, with identical core instructions.
 md=['# '+d['title'],'',d['intro'],''];parts=['<h1>'+html.escape(d['title'])+'</h1><p>'+html.escape(d['intro'])+'</p><nav><a href="index.html">All guides</a> · <a href="'+d['key']+'.docx">Open Word document</a></nav>']
 for s in d['sections']:
  md+=['## '+s['title'],''];parts+=['<section><h2>'+html.escape(s['title'])+'</h2>']
  for p in s['paragraphs']:md+=[p,''];parts+=['<p>'+html.escape(p)+'</p>']
  for key,lab in [('when','When to use'),('who','Who'),('where','Open'),('need','Have ready')]:
   if key in s:md+=[f'**{lab}** {s[key]}',''];parts+=['<p><b>'+lab+'</b> '+html.escape(s[key])+'</p>']
  if 'steps'in s:
   md += [f'{i}. {x}'for i,x in enumerate(s['steps'],1)]+[''];parts+=['<ol>'+''.join('<li>'+html.escape(x)+'</li>'for x in s['steps'])+'</ol>']
   for key,lab in [('after','After saving'),('next','Next person'),('check','If something is wrong')]:md+=[f'**{lab}** {s[key]}',''];parts+=['<p><b>'+lab+'</b> '+html.escape(s[key])+'</p>']
  if s['bullets']:md+=['- '+b for b in s['bullets']]+[''];parts+=['<ul>'+''.join('<li>'+html.escape(b)+'</li>'for b in s['bullets'])+'</ul>']
  if 'table'in s:
   rows=s['table'];md+=['| '+' | '.join(row)+' |'for row in [rows[0],['---']*len(rows[0]),*rows[1:]]]+[''];parts+=['<div class="table"><table>'+''.join('<tr>'+''.join(('<th>'if i==0 else'<td>')+html.escape(str(x))+('</th>'if i==0 else'</td>')for x in row)+'</tr>'for i,row in enumerate(rows))+'</table></div>']
  if 'diagram'in s:md+=[f'![{s["title"]}](assets/{s["diagram"]}.png)',''];parts+=['<img alt="'+html.escape(s['title'])+'" src="assets/'+s['diagram']+'.png">']
  if s.get('image'):md+=[f'![Screen example](assets/{s["image"]})',''];parts+=['<img alt="Screen example" src="assets/'+s['image']+'">']
  parts+=['</section>']
 (OUT/(d['key']+'.md')).write_text('\n'.join(md),encoding='utf-8')
 (OUT/(d['key']+'.html')).write_text(page(d['title'],''.join(parts)),encoding='utf-8')

def page(title,body):return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+html.escape(title)+'</title><style>body{font:17px/1.6 Arial,sans-serif;color:#172e4b;background:#f3f7fc;margin:0}main{max-width:970px;margin:auto;padding:30px 24px;background:white}h1{font-size:32px}h2{font-size:23px;color:#111;margin-top:34px}section{margin:26px 0}li{margin:8px 0}a{color:#135fa6}nav{padding:16px;background:#edf5ff}.table{overflow:auto}table{border-collapse:collapse;width:100%;font-size:15px}td,th{padding:10px;border:1px solid #d1dbea;text-align:left;vertical-align:top}th{background:#e7eff8}img{max-width:100%;height:auto}@media print{body{background:white}main{padding:0}nav{display:none}h2{break-after:avoid}tr,img{break-inside:avoid}}</style></head><body><main>'+body+'</main></body></html>'

# Add small, genuinely inspected screenshots without overwhelming the instructions.
for d,key,file in [(g,'Find work on desktop and phone','sales-mobile-more.png'),(o,'Your daily starting point','owner-dashboard.png')]:
 src=ROOT/'output/user-guide-review'/file
 if src.exists():
  im=Image.open(src);im=im.crop((0,0,im.width,min(im.height,844 if 'mobile' in file else 1000)));target='screen-'+file;im.save(ASSET/target)
  # Screen kept in a separate section so it does not split a step list.
  section(d,'Screen example',paragraphs=['Example using fictional review accounts. Your records and counts will differ.'])['image']=target

inv=[]
for folder in ['user-guide-review','user-guide-review-extra']:
 pth=ROOT/'output'/folder/'screen-inventory.json'
 if pth.exists():inv.append(json.loads(pth.read_text(encoding='utf-8')))
screen_rows=[['Role','Screen checked','Section']]
for item in inv:
 for ss in item['screens']:screen_rows.append([ss['role'],ss['route'].split('/demo%')[0],ss.get('suffix','') or 'Main screen'])
section(v,'Screen inspection record',table=screen_rows)
access_rows=[['Role','Request','Result']]
for item in inv[:1]:
 for cc in item['checks']:
  if 'status'in cc:access_rows.append([cc['role'],cc['path'],str(cc['status'])])
section(v,'Access checks',table=access_rows)
section(v,'Remaining full walkthrough checklist',bullets=[
 'Owner creates a customer and enquiry, assigns Sales; Sales receives the correct record and records a call.',
 'Sales requests and drafts a package; Owner approves; Sales manually shares, records a change and prepares a revision; Owner approves and customer accepts.',
 'Acceptance creates one booking; People & billing, dates, invoice draft, tax total and issued PDF match the agreement.',
 'Sales reports a partial payment; Owner verifies; a rejection and a safe reversal change the correct figures exactly once.',
 'Sales requests a price or date change; Owner reviews; customer confirms; same booking and report values reflect the applied change.',
 'Owner cancels a paid booking; the refund preview, automatic approval, instalment payouts and final cancellation status agree.',
 'Owner reverses a cancellation payout, then restores a supported cancellation; original receipts, real payouts and new balance remain traceable.',
 'Owner assigns coordinator; Sales prepares, issues and revises a voucher; Documents presents current PDFs and history appropriately.',
 'Owner marks travel complete with a remaining balance; financial work stays open until resolved and separately closed.',
 'For each role check forbidden records, deep links, downloads, exports, mobile navigation, sign out and deactivation.'])

# A compact per-screen option inventory supplements the explanatory workflows.
inventory_lines=['# Current screen option inventory','','Exact visible controls captured in isolated browser review. Repeated record buttons are shortened. This is evidence, not an extra role permission grant.','']
for item in inv:
 for ss in item['screens']:
  inventory_lines+=['## '+ss['role']+' '+ss['route']+' '+ss.get('suffix',''),'']
  seen=set()
  for c0 in ss.get('controls',[]):
   val=c0.get('label') or c0.get('text')
   if not val or val in seen:continue
   seen.add(val);inventory_lines+=['- '+re.sub(r'\s+',' ',val)+((' — '+', '.join(c0['options']))if c0.get('options')else'')]
  inventory_lines+=['']
(OUT/'screen-option-inventory.md').write_text('\n'.join(inventory_lines),encoding='utf-8')
section(v,'Detailed option inventory',paragraphs=['The companion screen option inventory lists the captured labels and select choices for each reviewed role and screen. Read it with the user guides; a control being visible does not prove the action has completed successfully.'])

section(g,'Install and use the mobile shortcut',bullets=[
 'Where your browser offers installation, use Install app or the browser Add to Home Screen option.',
 'The installed shortcut uses the same account, permissions and live server. It is not a separate staff account.',
 'Use the normal mobile navigation. You still need a working connection to read private data and save updates.',
 'Notifications in this guide are in app alerts. Do not assume a phone push notification is sent.'])
section(s,'Check who can act on a quotation',bullets=[
 'Permitted enquiry creators and team members can prepare quotation drafts, apply a template, send a draft for review and create a revision.',
 'Mark as sent, resending, recording the customer decision and Resubmit information are limited to Owner or the quotation assigned Sales person.',
 'If you helped draft the package but do not see those reply or sharing controls, ask the assigned Sales person or Owner to do that step.',
 'A quotation team role does not grant access to a booking assigned to another Sales person.'])
for part in s['sections']:
 if part['title']=='Use your attendance':
  part['steps']=[x.replace('Select Send to Owner for review.','Select Send for Owner review.') for x in part['steps']]
section(o,'Check tax details before invoice issue',bullets=[
 'For a GST invoice, the company template needs a valid 15 character GSTIN, seller state and two digit state code.',
 'Enter the place of supply for the invoice. Check CGST plus SGST or IGST according to the actual transaction.',
 'Check the saved tax settings and grand total against the final customer amount. Zero or irrelevant tax components are omitted in current PDF rendering.',
 'Do not change the booking total just to hide an invoice calculation error. Get the real agreed change reviewed if the customer amount changes.'])

# Add verified field limits that explain common issue blockers.
for part in o['sections']:
 if part['title']=='Create or reuse a customer':
  part['steps'][2]='Select New customer on Customers, or Add customer inside an enquiry.'
  part['steps'][3]='Enter Full name, Phone, Email, Language, Address and Notes as known.'
 if part['title']=='Correct an issued invoice and print copies':
  part['title']='Correct an issued invoice'
  part['when']='An issued bill needs an allowed correction.'
  part['need']='A clear correction reason.'
  part['steps']=['Open the issued invoice in the booking.','Open Void and create a correction draft when offered.','Enter Correction reason.','Select Void invoice.','Review the replacement draft and issue it only when correct.','Use Booking changes instead for an agreed price or trip change.']
  part['after']='The original invoice stays in history and an allowed correction creates a new draft.'
  part['check']='Voiding is blocked when verified payment, an applied change or started coordination makes the simple correction unsafe. Set Print-copy labels on the draft or Invoice template before issue. Copy labels do not create another customer charge.'
section(o,'Invoice copy labels and older copy controls',bullets=[
 'Set Print-copy labels in the invoice draft or Invoice template before issue. The labels print the same invoice number and saved data.',
 'Older code also has Prepare renamed print copies and Create printable PDF inside the Customers edit panel Invoice history.',
 'The current separate Customers list does not load that panel invoice history, and the newer customer detail page does not expose that renamed copy control. Use the normal invoice download for now; the older copy route needs a separate UI review.',
 'Do not issue another invoice merely to give the same customer a second labelled print copy.'])
section(v,'Additional copy control limit',paragraphs=['Code review found the older Prepare renamed print copies control under Customers Edit Invoice history. Current scoped Customers requests do not load the invoices used by that block, and the newer customer detail page only offers normal invoice downloads. The guides describe normal downloads and draft copy labels, and do not claim that renamed copies after issue are available from the booking page. This is a documented UI integration gap, not an application change made during this task.'])
section(o,'Checks before voucher issue',bullets=[
 'The booking must be active, with no unresolved booking or package change blocking issue.',
 'Guest name and destination are required, and the passenger total must be at least one.',
 'Voucher travel from and to must equal the confirmed booking dates.',
 'Add at least one meaningful flight, hotel or itinerary program. Any filled hotel row needs its hotel name.',
 'Save the latest draft and confirm the included services were checked. If the booking changed meanwhile, reload and review before issuing.',
 'Voucher dates and passenger edits affect the voucher only. They do not silently edit the booking or accepted quotation.'])
section(v,'Review summary',paragraphs=[f'The browser review captured {sum(len(x["screens"]) for x in inv)} screen records across two isolated passes. The first pass had two selector ambiguities when Payments matched both sidebar and booking tab. The second pass scoped the booking tab navigation and completed with no inspection errors. These were review script issues rather than application save errors.'],bullets=[
 'Owner, Sales and Operations identities were checked separately. No account credentials are included in these files.',
 'The packaged DOCX renderer was tried but could not find bundled LibreOffice on Windows. Native Microsoft Word was used to export the guides to PDF for image based layout review.',
 'Application functionality was reviewed through screens and code. The full list of business actions was not newly executed end to end during this documentation task.'])

testlog=ROOT/'output/user-guide-review/workflow-tests.txt'
if testlog.exists():
 text=re.sub(r'\x1b\[[0-9;]*m','',testlog.read_text(encoding='utf-8',errors='replace'))
 result=re.search(r'Test Files\s+([^\n]+)\n\s*Tests\s+([^\n]+)',text)
 if result:section(v,'Automated workflow checks',paragraphs=['The current selected workflow test suites were run against isolated temporary databases during documentation review. '+result.group(1).strip()+' test files. '+result.group(2).strip()+' tests.'],bullets=[
 'Suites cover account requests, workspace role access, quotation lifecycle, booking and verified payments, settlements, service vouchers, attendance, administration and reports, operations and list summaries.',
 'A passing automated test proves its specific checks. It does not replace the remaining physical device, production configuration or full manual review.'])

for d in docs:build(d)
(OUT/'guide-content.json').write_text(json.dumps(docs,ensure_ascii=False,indent=2),encoding='utf-8')
links='<h1>EarlyBird CRM User Guides</h1><p>Start with the application guide, then open your role guide. Word copies are editable. Browser copies show the same instructions and visual workflow charts.</p><ol>'
for d in docs:links+='<li><b>'+html.escape(d['title'])+'</b><br><a href="'+d['key']+'.docx">Word document</a> · <a href="'+d['key']+'.html">Read in browser</a></li>'
links+='</ol><p><a href="screen-option-inventory.md">Screen option inventory</a></p>'
(OUT/'index.html').write_text(page('EarlyBird CRM User Guides',links),encoding='utf-8')
print('Created '+str(len(docs))+' Word documents in '+str(OUT))
