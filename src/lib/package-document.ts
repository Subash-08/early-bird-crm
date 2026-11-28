import { quoteGstLabel } from "./quote-invoice";
import { minor, displayMinor, quoteOptionPrice, type QuoteContent } from "./quote-domain";

export function packageText(text = "") {
  const number = String.raw`\d[\d,]*(?:\.\d{1,2})?`;
  const currency = String.raw`(?:₹|\$|€|£|\b(?:INR|USD|EUR|GBP|AED|SGD|IDR|THB|MYR|JPY|AUD|CAD|Rs\.?)(?=\s|\d))`;
  return text
    .replace(new RegExp(`${currency}\\s*${number}(?:\\s*/-)?|(?<![\\d,])${number}\\s*(?:/-|${currency})`, "gi"), "")
    .replace(/ {2,}/g, " ")
    .trim();
}

export function packageDocument(content: QuoteContent, showPrices = false) {
  const clean = <T extends object>(row: T, fields: (keyof T)[]) => {
    const result = { ...row };
    for (const field of fields) {
      if (typeof result[field] === "string") result[field] = packageText(result[field] as string) as T[keyof T];
    }
    return result;
  };
  const visible = (section: NonNullable<QuoteContent["hiddenSections"]>[number]) => !content.hiddenSections?.includes(section);
  return {
    customSections: (content.customSections || []).map(section => clean(section, ["title", "body"])),
    title: packageText(content.title),
    summary: packageText(content.summary),
    destinations: packageText(content.destinations),
    dateScope: content.dateScope,
    startDate: content.startDate,
    endDate: content.endDate,
    dateLabel: packageText(content.dateLabel),
    tripDays: content.tripDays || content.itinerary.length || undefined,
    tripNights: content.tripNights,
    luggageNotes: visible('luggage') ? packageText(content.luggageNotes) : '',
    localFees: visible('fees') ? (showPrices && content.showPrices !== false ? content.localFees?.trim() : packageText(content.localFees)) : '',
    adults: content.adults,
    childrenAges: packageText(content.childrenAges),
    infants: content.infants,
    services: content.services,
    validUntil: content.validUntil,
    options: content.options.map((option) => {
      const { id, name, description, hotel, mealPlan } = option;
      const basic = clean({ id, name, description, hotel, mealPlan }, ["name", "description", "hotel", "mealPlan"]);
      if (!showPrices || content.showPrices === false) return basic;
      try {
        const price = quoteOptionPrice(option);
        if (price.totalMinor <= 0) return basic;
        const money = (amount: number) => displayMinor(amount, content.currency);
        if (content.options.length === 1) return { ...basic, prices: [`Package total: ${money(price.totalMinor)}`,...(quoteGstLabel(option)?[quoteGstLabel(option)]:[])] };
        const prices = (option.priceItems || []).map(item => `${item.name}: ${money(minor(item.amount))}`);
        if (!option.priceItems?.length && option.priceBasis !== "Total package")
          prices.push(`${money(price.unitPriceMinor)} ${option.priceBasis.toLowerCase()} × ${option.quantity}`);
        if (price.discountMinor) prices.push(`Discount: ${money(price.discountMinor)}`);
        if (price.taxAmountMinor) prices.push(`${option.taxLabel || "Tax"}: ${money(price.taxAmountMinor)}`);
        prices.push(`Package total: ${money(price.totalMinor)}`);
        return { ...basic, prices };
      } catch {
        return { ...basic, prices: ["Check package price"] };
      }
    }),
    stays: content.stays.map((stay) => clean(stay, ["city", "property", "roomType", "occupancy", "mealPlan", "extraBed", "notes"])),
    transport: content.transport.map(({ id, optionId, mode, responsibility, from, to, date, time, timeZone, provider, passengers, vehicle, details }) =>
      clean({ id, optionId, mode, responsibility, from, to, date, time, timeZone, provider, passengers, vehicle, details },
        ["from", "to", "provider", "passengers", "vehicle", "details"])),
    itinerary: [...content.itinerary].sort((a, b) => a.day - b.day)
      .map((day) => clean(day, ["title", "city", "pickupWindow", "duration", "activities", "transfers", "stay", "meals", "notes"])),
    optionalExtras: content.optionalExtras.map(({ id, name, description, included }) =>
      clean({ id, name, description, included }, ["name", "description"])),
    inclusions: visible('inclusions') ? content.inclusions.map(packageText).filter(Boolean) : [],
    exclusions: visible('exclusions') ? content.exclusions.map(packageText).filter(Boolean) : [],
    cancellationTerms: visible("cancellation") ? packageText(content.cancellationTerms) : "",
    customerNotes: visible("notes") ? packageText(content.customerNotes) : "",
  };
}
