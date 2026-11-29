import { z } from 'zod';
import { indiaInput } from './workspace-time';

const short=z.string().trim().max(300).default('');
const long=z.string().trim().max(10000).default('');
const money=z.string().trim().regex(/^\d{0,9}(\.\d{1,2})?$/,'Use a positive amount with up to two decimals.').default('0');
const isoDate=z.union([z.literal(''),z.iso.date()]).default('');
export const quoteStatuses=['Requested','Needs information','Draft','Approved','Sent','On hold','Accepted','Rejected','Changes requested','Expired','Superseded'] as const;
export const serviceTypes=['Accommodation','Car / transfer','Flight coordination','Train coordination','Bus coordination','Ferry / boat','Activities','Visa / permit assistance','Other'] as const;
export const responsibilities=['Agency arranged','Customer booked','Third-party arranged','Not required'] as const;

export const quoteRequestSchema=z.object({
 enquiryId:z.string().min(1),requestNote:long,requestedDueAt:z.iso.datetime(),
}).strict();

const itineraryItem=z.object({id:z.string(),day:z.number().int().min(1).max(120),date:isoDate,title:short,city:short,pickupWindow:short.optional(),duration:short.optional(),activities:long,transfers:long,stay:short,meals:short,notes:long}).strict();
const stayItem=z.object({id:z.string(),optionId:z.string().default(''),city:short,property:short,checkIn:isoDate,checkOut:isoDate,nights:z.number().int().min(0).max(365).optional(),roomType:short,rooms:z.number().int().min(0).max(99).default(0),occupancy:short,mealPlan:short,extraBed:short,notes:long}).strict();
const transportItem=z.object({id:z.string(),optionId:z.string().default(''),mode:z.enum(['Car','Flight','Train','Bus','Ferry / boat','Other']),responsibility:z.enum(responsibilities),from:short,to:short,date:isoDate,time:short,timeZone:short,provider:short,reference:short,passengers:short,vehicle:short.optional(),details:long,chargeIncluded:z.boolean().default(true)}).strict();
const quoteOption=z.object({id:z.string(),name:z.string().trim().min(1).max(120),description:long,hotel:short,mealPlan:short,priceBasis:z.enum(['Total package','Per person','Per couple']),quantity:z.number().min(.01).max(10000),priceItems:z.array(z.object({name:z.string().trim().min(1).max(120),amount:money}).strict()).max(60).optional(),unitPrice:money,discount:money,taxLabel:short,taxAmount:money,gstMode:z.enum(['Included','Extra','No GST']).optional(),gstRate:z.number().min(0, 'Enter a GST percentage between 0 and 100.').max(100, 'Enter a GST percentage between 0 and 100.').optional(),internalCost:money,notes:long}).strict().superRefine((value,ctx)=>{
 if(['Included','Extra'].includes(value.gstMode || '') && !(Number(value.gstRate)>0))ctx.addIssue({code:'custom',path:['gstRate'],message:'Enter the GST percentage for this package.'});
});
const optionalExtra=z.object({id:z.string(),name:z.string().trim().min(1).max(160),description:long,price:money,priceBasis:z.enum(['Total','Per person','Per unit']),included:z.boolean().default(false)}).strict();

export const quoteContentSchema=z.object({
 title:z.string().trim().max(200).default(''),summary:long,destinations:short,dateScope:z.enum(['Exact','Indicative']),startDate:isoDate.nullable().transform(value => value ?? ''),endDate:isoDate.nullable().transform(value => value ?? ''),dateLabel:short.nullable().transform(value => value ?? ''),
 tripDays:z.number().int().min(1).max(120).optional(),tripNights:z.number().int().min(0).max(365).optional(),
 coverId:z.union([z.uuid(),z.literal(''),z.null()]).transform(value => value ?? '').optional(),
 customSections:z.array(z.object({ id:z.string(), title:short, body:long,
   after:z.enum(['overview','stays','transport','itinerary','terms','pricing']) }).strict()).max(30).optional(),
 hiddenSections:z.array(z.enum(['inclusions','exclusions','cancellation','notes','luggage','fees'])).max(6).optional(),
 luggageNotes:long.optional(),localFees:long.optional(),
 adults:z.number().int().min(0).max(999).default(0),childrenAges:short,infants:z.number().int().min(0).max(99).default(0),services:z.array(z.enum(serviceTypes)).max(serviceTypes.length).default([]),
 itinerary:z.array(itineraryItem).max(120).default([]),stays:z.array(stayItem).max(100).default([]),transport:z.array(transportItem).max(100).default([]),options:z.array(quoteOption).max(12).default([]),optionalExtras:z.array(optionalExtra).max(50).default([]),
 inclusions:z.array(z.string().trim().min(1).max(500)).max(100).default([]),exclusions:z.array(z.string().trim().min(1).max(500)).max(100).default([]),currency:z.string().trim().regex(/^[A-Z]{3}$/).default('INR'),
 showPrices:z.boolean().optional(),advanceAmount:money,advanceDue:short,balanceTerms:long,validUntil:isoDate,cancellationTerms:long,customerNotes:long,internalNotes:long,
}).strict();

export const templateSchema=z.object({id:z.string().optional(),name:z.string().trim().min(2).max(160),destination:z.string().trim().max(300),active:z.boolean().default(true),content:quoteContentSchema,version:z.number().optional()}).strict();

export function minor(value:string){const input=String(value||'0');if(!/^\d{1,12}(\.\d{1,2})?$/.test(input))throw new Error('Use a non-negative amount with at most two decimals.');const [whole='0',decimal='']=input.split('.');const amount=BigInt(whole)*100n+BigInt(decimal.padEnd(2,'0'));if(amount>BigInt(Number.MAX_SAFE_INTEGER))throw new Error('Amount is too large.');return Number(amount);}
export function displayMinor(value:number,currency='INR'){return new Intl.NumberFormat('en-IN',{style:'currency',currency,maximumFractionDigits:2}).format(value/100)}
type QuoteOption = z.infer<typeof quoteOption>;
type OptionPrice = Pick<QuoteOption, 'name' | 'unitPrice' | 'discount' | 'taxAmount' | 'quantity' | 'priceItems' | 'gstMode' | 'gstRate'>;

export function quoteOptionPrice(option: OptionPrice) {
  const items = option.priceItems || [];
  const unitPriceMinor = items.length ? items.reduce((sum, item) => sum + minor(item.amount), 0) : minor(option.unitPrice);
  const discountMinor = minor(option.discount);
  let taxAmountMinor = minor(option.taxAmount);
  const subtotalMinor = Math.round(unitPriceMinor * (items.length ? 1 : option.quantity));
  if(option.gstMode === 'Extra') taxAmountMinor = Math.round(((subtotalMinor-discountMinor) * Number(option.gstRate || 0) / 100) / 100) * 100;
  if(option.gstMode === 'Included' || option.gstMode === 'No GST') taxAmountMinor = 0;
  const totalMinor = subtotalMinor - discountMinor + taxAmountMinor;
  if (!Number.isSafeInteger(totalMinor)) throw new Error('Package price is too large.');
  if (totalMinor < 0) throw new Error(`Option ${option.name}: discount cannot exceed subtotal plus tax.`);
  return { unitPriceMinor, discountMinor, taxAmountMinor, subtotalMinor, totalMinor };
}

export function optionAmounts(option: QuoteOption) {
  const price = quoteOptionPrice(option);
  const internalCostMinor = minor(option.internalCost);
  return { ...price, internalCostMinor, estimatedMarginMinor: price.totalMinor - internalCostMinor };
}

export const starterQuoteTerms = {
  inclusions: ["Services listed in this package, subject to availability."],
  exclusions: ["Services and personal expenses outside the listed package."],
  cancellationTerms: "Cancellation terms will be confirmed before booking.",
};

export function hasPackageWork(content?: Partial<QuoteContent>) {
  if (!content) return false;
  if ([content.itinerary, content.stays, content.transport, content.options, content.optionalExtras, content.customSections].some(rows => rows?.length)) return true;
  const changed = (items: string[] | undefined, defaults: string[]) =>
    Boolean(items?.length && (items.length !== defaults.length || items.some((item, index) => item !== defaults[index])));
  return changed(content.inclusions, starterQuoteTerms.inclusions) ||
    changed(content.exclusions, starterQuoteTerms.exclusions) ||
    Boolean(content.cancellationTerms && content.cancellationTerms !== starterQuoteTerms.cancellationTerms);
}

export function agreedPriceOptions(content?: {showPrices?: boolean; options?: {id: string; name: string; totalMinor?: number}[]}) {
  if (content?.showPrices === false) return [];
  return (content?.options || []).filter(option => Number.isSafeInteger(option.totalMinor) && Number(option.totalMinor) > 0);
}

export function suggestedQuoteServices(input = ""): QuoteContent["services"] {
  const patterns: [QuoteContent["services"][number], RegExp][] = [
    ["Accommodation", /\b(hotels?|stays?|accommodation|houseboats?|resorts?|villas?)\b/i],
    ["Car / transfer", /\b(cars?|cabs?|transfers?|taxis?)\b/i],
    ["Flight coordination", /\b(flights?|airfare)\b/i],
    ["Train coordination", /\b(trains?|railway)\b/i],
    ["Bus coordination", /\bbus(es)?\b/i],
    ["Ferry / boat", /\b(ferr(y|ies)|boats?)\b/i],
    ["Activities", /\b(activities|sightseeing|tours?|excursions?)\b/i],
    ["Visa / permit assistance", /\b(visas?|permits?)\b/i],
  ];
  return patterns.filter(([, pattern]) => pattern.test(input)).map(([service]) => service);
}

export function quoteApprovalIssues(content: QuoteContent) {
  const issues: { section: string; message: string }[] = [];
  const add = (section: string, message: string) => issues.push({ section, message });
  if (!content.title) add("overview", "Add a quotation title.");
  if (!content.destinations) add("overview", "Add a destination.");
  if (!content.adults && !content.childrenAges && !content.infants) add("overview", "Add the traveller count.");
  if (!content.services.length) add("overview", "Choose at least one service.");
  const hasExactDates = content.dateScope === "Exact" && Boolean(content.startDate || content.endDate);
  if (hasExactDates && (!content.startDate || !content.endDate || content.endDate < content.startDate))
    add("overview", "Enter both trip dates in order, or leave them blank.");
  const tripDays = content.tripDays;
  if (tripDays && content.itinerary.some(day => day.day > tripDays))
    add("itinerary", "A day in the itinerary is outside the trip length.");
  if (new Set(content.itinerary.map(day => day.day)).size !== content.itinerary.length)
    add("itinerary", "Give each itinerary day a different number.");
  if (content.services.includes("Accommodation") && !content.stays.length) add("stays", "Add at least one stay.");
  if (content.services.includes("Accommodation")) {
    content.stays.forEach((stay, index) => {
      const label = stay.property ? `Stay ${index + 1} (${stay.property})` : `Stay ${index + 1}`;
      const missing = [!stay.property && "property name", !stay.rooms && "number of rooms", stay.checkOut && !stay.checkIn && "check-in date",
        stay.checkIn && !stay.checkOut && "check-out date"].filter(Boolean);
      if (missing.length) add("stays", `${label} needs ${missing.join(", ")}.`);
      if (stay.checkIn && stay.checkOut && stay.checkOut <= stay.checkIn) add("stays", `${label} must check out after check-in.`);
    });
  }
  if (content.services.some((service) => ['Car / transfer', 'Flight coordination', 'Train coordination', 'Bus coordination', 'Ferry / boat'].includes(service)) && !content.transport.length)
    add("transport", "Add the transport route and who is arranging it.");

  for (const option of content.options) {
    try {
      quoteOptionPrice(option);
    } catch (error) {
      const message = (error as Error).message;
      add("pricing", message.startsWith("Option ") ? message : `${option.name}: ${message}`);
    }
  }
  if (!content.hiddenSections?.includes('inclusions') && !content.inclusions.length) add("terms", "List what is included.");
  if (!content.hiddenSections?.includes('exclusions') && !content.exclusions.length) add("terms", "List what is excluded.");
  if (content.validUntil && content.validUntil < indiaInput(new Date().toISOString()).slice(0, 10)) add("terms", "The valid-until date has passed. Choose today or a later date.");
  if (!content.hiddenSections?.includes('cancellation') && !content.cancellationTerms) add("terms", "Add the cancellation terms.");
  if (content.customSections?.some(section => !section.title && section.body)) add('terms', 'Give each added section a title.');
  const optionIds = new Set(content.options.map((option) => option.id));
  if (content.stays.some((stay) => stay.optionId && !optionIds.has(stay.optionId))) add("stays", "Link each stay to an existing option or to all options.");
  if (content.transport.some((leg) => leg.optionId && !optionIds.has(leg.optionId))) add("transport", "Link each transport leg to an existing option or to all options.");
  if (content.transport.some((leg) => leg.responsibility === "Customer booked" && leg.chargeIncluded))
    add("transport", "Keep customer-booked transport out of the package price.");
  return issues;
}

export function assertApproverReady(content: QuoteContent) {
  const issues = quoteApprovalIssues(content);
  if (issues.length) throw new Error(`Cannot approve yet. ${issues.map(({ message }) => message).join(" ")}`);
}

export type QuoteContent=z.infer<typeof quoteContentSchema>;
export function publicQuoteForRole(q:any,role:string){if(role==='owner')return q;const clean=structuredClone(q);const hide=(content:any)=>{if(!content)return content;content.internalNotes='';for(const option of content.options||[]){delete option.internalCost;delete option.internalCostMinor;delete option.estimatedMarginMinor;}return content};clean.content=hide(clean.content);if(clean.snapshot)clean.snapshot.content=hide(clean.snapshot.content);if(clean.acceptedSnapshot)clean.acceptedSnapshot.content=hide(clean.acceptedSnapshot.content);delete clean.internalCostTotalMinor;delete clean.estimatedMarginTotalMinor;return clean;}
