import { calculateInvoice } from "./invoice-domain";

/** Derive a draft, never mutate an issued invoice or guess GST for legacy quotes. */
export function invoiceFromQuote(option:any,totalMinor:number,description:string,roundTaxToRupee=true) {
 const rate=['Included','Extra'].includes(option?.gstMode)?Number(option.gstRate || 0):0;
 const taxMode=rate>0?"CGST + SGST" as const:"No GST" as const;
 const line=(amount:number)=>({id:crypto.randomUUID(),kind:"Charge" as const,hsnCode:"998552",description,quantity:1,unitPrice:amount/100,gstRate:rate});
 let base=rate?Math.round(totalMinor/(1+rate/100)):totalMinor;
 let totals=calculateInvoice([line(base)],taxMode,0,roundTaxToRupee);
 for(let step=0;step<6 && totals.grandTotalMinor!==totalMinor;step++) {
  base+=totalMinor-totals.grandTotalMinor;
  if(base<0)break;
  totals=calculateInvoice([line(base)],taxMode,0,roundTaxToRupee);
 }
 if(totals.grandTotalMinor!==totalMinor)throw new Error("Check package GST and rounding before creating the invoice draft.");
 return {lines:totals.lines,totals,taxMode,tcsRate:0,totalMinor};
}
export function quoteGstLabel(option:any){
 if(option?.gstMode==='Included')return `Includes ${option.gstRate}% GST. This is the final customer total.`;
 if(option?.gstMode==='Extra')return `${option.gstRate}% GST added. The package total includes this GST.`;
 if(option?.gstMode==='No GST')return 'No GST added to this package.';
 return '';
}
