import { expect,it } from "vitest";
import { invoiceFromQuote,quoteGstLabel } from "../src/lib/quote-invoice";
import { quoteOptionPrice } from "../src/lib/quote-domain";
const option={name:"Package",unitPrice:"55000",quantity:1,discount:"0",taxAmount:"0",priceItems:[]};
it("adds GST once and transfers a final tax-inclusive agreement to invoice",()=>{
 const extra={...option,gstMode:"Extra" as const,gstRate:5};
 expect(quoteOptionPrice(extra).totalMinor).toBe(5775000);
 const invoice=invoiceFromQuote(extra,5775000,"Package");
 expect(invoice.totals.taxableMinor).toBe(5500000);expect(invoice.totals.totalGstMinor).toBe(275000);expect(invoice.totals.grandTotalMinor).toBe(5775000);
 expect(quoteGstLabel(extra)).toContain("GST added");
});
it("extracts included tax without increasing the customer total under both rounding settings",()=>{
 for(const total of [5500000,5775000])for(const round of [true,false]){
  const invoice=invoiceFromQuote({gstMode:"Included",gstRate:5},total,"Package",round);
  expect(invoice.totals.grandTotalMinor).toBe(total);expect(invoice.totals.totalGstMinor).toBeGreaterThan(0);
 }
 expect(invoiceFromQuote({gstMode:"Included",gstRate:5},5500000,"Package").totals.taxableMinor).toBe(5238100);
 expect(quoteOptionPrice({...option,gstMode:"Included",gstRate:5}).totalMinor).toBe(5500000);
});
it("keeps unspecified historic tax amounts compatible and leaves no-GST drafts untaxed",()=>{
 expect(quoteOptionPrice({...option,taxAmount:"1250"}).totalMinor).toBe(5625000);
 for(const value of [{},{gstMode:"No GST",gstRate:0}]){
  const invoice=invoiceFromQuote(value,5500000,"Package");
  expect(invoice.taxMode).toBe("No GST");expect(invoice.totals.totalGstMinor).toBe(0);
 }
});
