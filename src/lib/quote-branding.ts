export const earlyBirdQuoteBrand = {
  legalName: "Early Bird Vacations",
  address: [
    "Square Space, Ayyavoo Street 37, Govindan Street",
    "Bangaru Naidu Colony, Aminjikarai",
    "Chennai, Tamil Nadu 600030",
  ],
  phone: "+91 91593 63522",
  email: "Info@earlybirdvacations.com",
  mark: "/earlybird-vacations-mark.png",
};

export function quoteLetterhead(company?: {
  legalName?: string;
  address?: string;
  phone?: string;
  email?: string;
}) {
  const name = company?.legalName?.trim() || earlyBirdQuoteBrand.legalName;
  const isEarlyBird = /^early\s*bird vacations$/i.test(name);
  const savedAddress = company?.address?.trim();
  return {
    name,
    address: savedAddress && savedAddress !== "Add the registered business address"
      ? savedAddress.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
      : isEarlyBird ? earlyBirdQuoteBrand.address : [],
    phone: company?.phone?.trim() || (isEarlyBird ? earlyBirdQuoteBrand.phone : ""),
    email: company?.email?.trim() || (isEarlyBird ? earlyBirdQuoteBrand.email : ""),
  };
}
