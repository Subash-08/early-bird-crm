import { quoteContentSchema } from "../src/lib/quote-domain";

type PackageSource = {
  key: string;
  name: string;
  destination: string;
  duration: string;
  days: [city: string, title: string, activities: string][];
  hotels: [city: string, property: string, room: string, meals: string, notes: string, option?: number][];
  routes: [from: string, to: string, detail: string, mode?: "Car" | "Ferry / boat"][];
  options: [name: string, price: number, meals: string][];
  includes: string[];
  excludes: string[];
  terms: string;
  extras?: [name: string, price: number, basis: "Total" | "Per person", description: string][];
};

const sources: PackageSource[] = [
  {
    key: "andaman", name: "Andaman honeymoon", destination: "Andaman", duration: "5 days / 4 nights",
    days: [
      ["Port Blair", "Arrival and light show", "Airport pickup, Corbyn’s Cove and Cellular Jail light and sound show. Check Monday closure."],
      ["Port Blair", "Ross Island and North Bay", "Boat excursion and optional water sports. Return to Port Blair."],
      ["Havelock", "Ferry and Radhanagar Beach", "Ferry to Havelock, hotel check-in and Radhanagar beach at sunset."],
      ["Port Blair", "Kalapathar Beach and return ferry", "Beach visit, ferry back to Port Blair and shopping if time allows."],
      ["Port Blair", "Departure", "Breakfast and airport transfer."],
    ],
    hotels: [
      ["Port Blair", "Hotel Sweneha / TGS Dino or similar", "Double room", "Breakfast and dinner", "Nights 1, 2 and 4"],
      ["Havelock", "Radhakrishna Resort or similar", "Double room", "Breakfast and dinner", "Night 3"],
    ],
    routes: [["Port Blair Airport", "Port Blair", "Private AC transfers and itinerary sightseeing"], ["Port Blair", "Havelock", "Private ferry tickets", "Ferry / boat"], ["Havelock", "Port Blair", "Private ferry tickets", "Ferry / boat"], ["Port Blair hotel", "Port Blair Airport", "Departure car"]],
    options: [["Andaman couple package", 42000, "Breakfast and dinner included"]],
    includes: ["Accommodation and breakfast/dinner", "Listed entry tickets and sightseeing", "Return private ferry and AC vehicle transfers"],
    excludes: ["Airfare, water sports and lunch", "Personal expenses and extra excursions", "Weather, ferry or flight disruption charges", "GST shown separately in the source"],
    terms: "Confirm current cancellation and disruption terms with suppliers before issuing a quote.",
  },
  {
    key: "kerala", name: "Kerala honeymoon", destination: "Munnar and Alleppey", duration: "4 days / 3 nights",
    days: [
      ["Munnar", "Kochi to Munnar", "Adimali, Cheeyappara and Valara waterfalls, viewpoints and tea museum."],
      ["Munnar", "Munnar sightseeing", "Eravikulam National Park, Photo Point, Mattupetty and Kundala dams, tea factory."],
      ["Alleppey", "Houseboat cruise", "Travel to Alleppey and board the premium houseboat around noon. See the backwaters and Kuttanadu."],
      ["Kochi", "Departure through Kochi", "Return by road with sightseeing along the way."],
    ],
    hotels: [["Munnar", "Vega Munnar", "Vega Delight", "Per selected option", "Nights 1–2"], ["Alleppey", "Premium houseboat", "Premium room", "All meals", "Night 3"]],
    routes: [["Kochi", "Munnar", "AC sedan and en-route sightseeing"], ["Munnar", "Munnar", "Local sightseeing by sedan"], ["Munnar", "Alleppey", "Sedan and houseboat boarding"], ["Alleppey", "Kochi", "Sightseeing and departure"]],
    options: [["Breakfast included", 49340, "Breakfast in Munnar, all meals on houseboat"], ["Breakfast and dinner included", 52750, "Breakfast and dinner in Munnar, all meals on houseboat"]],
    includes: ["Private AC vehicle and driver-guide", "Listed sightseeing, tolls, parking and fuel", "Accommodation and meals per option"],
    excludes: ["Entry fees and adventure activities", "Unlisted meals and personal expenses", "Air, train and bus fares", "Disruption costs"],
    terms: "Source lists tiered cancellation charges. Confirm current tiers and charges for the exact dates before approval; unused services are subject to the supplier’s terms.",
  },
  {
    key: "kashmir", name: "Kashmir honeymoon", destination: "Kashmir", duration: "6 days / 5 nights",
    days: [
      ["Srinagar", "Arrival and Shikara ride", "Srinagar Airport pickup, hotel and a one-hour Shikara ride."],
      ["Gulmarg", "Gulmarg day trip", "Gondola phases 1 and 2, with optional local attractions and winter activities."],
      ["Pahalgam", "Pahalgam day trip", "Pampore saffron fields, apple orchards and optional Aru, Betaab and Chandanwari excursions."],
      ["Sonmarg", "Sonmarg day trip", "Sightseeing around Sonmarg. Confirm glacier access and what is included."],
      ["Srinagar", "Mughal gardens", "Nishat, Shalimar, Chashma Shahi and other local sights."],
      ["Srinagar", "Departure", "Hotel checkout and airport transfer."],
    ],
    hotels: [
      ["Kashmir", "Hotel Downtown / Ennco Resorts / Palm Spring", "Double deluxe", "Breakfast and dinner", "Confirm hotel and base city; itinerary and hotel line differ in source.", 0],
      ["Kashmir", "Namrose Resorts", "Double deluxe", "Breakfast and dinner", "Confirm hotel and base city before approval.", 1],
    ],
    routes: [["Srinagar Airport", "Kashmir hotel", "Private non-AC Etios/Amaze or similar"], ["Srinagar", "Gulmarg", "Round-trip sightseeing"], ["Srinagar", "Pahalgam", "Round trip; some local union cabs extra"], ["Srinagar", "Sonmarg", "Round trip, weather permitting"], ["Kashmir hotel", "Srinagar Airport", "Departure"]],
    options: [["Comfort hotels", 50500, "Breakfast and dinner included"], ["Namrose Resorts", 62500, "Breakfast and dinner included"]],
    includes: ["5 nights and listed meals", "Private non-AC transfers and sightseeing", "Listed Gondola and Shikara services", "Tolls, parking, fuel and driver allowance"],
    excludes: ["Airfare and train fare", "Unlisted meals and personal expenses", "Union cabs, most entry tickets and optional excursions", "Winter chain vehicles, insurance and disruption costs"],
    terms: "The source conflicts on the base city and pony/Thajiwas inclusions. Confirm both, availability and supplier cancellation terms before approval.",
  },
  {
    key: "sikkim", name: "Gangtok and Darjeeling honeymoon", destination: "Gangtok and Darjeeling", duration: "5 days / 4 nights",
    days: [
      ["Gangtok", "Bagdogra pickup", "Daytime transfer from Bagdogra Airport and hotel check-in."],
      ["Gangtok", "Tsomgo Lake and New Baba Mandir", "Permit-dependent excursion; alternate sightseeing if closed by weather or road conditions."],
      ["Darjeeling", "Transfer to Darjeeling", "Hotel check-in and time at leisure."],
      ["Darjeeling", "Tiger Hill and local sightseeing", "Tiger Hill subject to token; Himalayan Mountaineering Institute, zoo, Tenzing Rock, refugee centre, tea garden and Peace Pagoda."],
      ["Bagdogra", "Departure", "Daytime airport transfer with road-condition buffer."],
    ],
    hotels: [["Gangtok", "Maple Residency or similar", "Executive room", "Breakfast and dinner", "Nights 1–2"], ["Darjeeling", "Sumi Vista or similar", "Premium Kanchenjunga view", "Breakfast and dinner", "Nights 3–4"]],
    routes: [["Bagdogra Airport", "Gangtok", "WagonR or similar; point-to-point"], ["Gangtok", "Tsomgo Lake / Baba Mandir", "Innova/Xylo or suitable permitted equivalent; confirm current vehicle"], ["Gangtok", "Darjeeling", "Sector transfer; vehicle can change"], ["Darjeeling", "Darjeeling sights", "Local sightseeing"], ["Darjeeling", "Bagdogra Airport", "Departure transfer"]],
    options: [["Luxury hotel plan", 58000, "Breakfast and dinner included"]],
    includes: ["Listed accommodation and meals", "Non-AC point-to-point transfers and sightseeing", "Listed permit fees and hotel taxes"],
    excludes: ["Air and train fare, insurance and personal expenses", "Paid ropeway, additional sightseeing, entrance fees and guides", "Unplanned route costs, room heater where chargeable and sustainability fees"],
    terms: "Source lists tiered cancellation charges. Confirm current rates, name/arrival requirements, permit eligibility and closures before use.",
    extras: [["Nathula Pass", 5500, "Total", "Indicative per car before applicable tax; requires permit, road access and an open travel day."], ["Darjeeling Toy Train", 1600, "Per person", "Source fare before tax; separate vehicle waiting charge may apply."]],
  },
  {
    key: "himachal", name: "Shimla and Manali honeymoon", destination: "Manali and Shimla", duration: "6 days / 5 nights",
    days: [
      ["Shimla", "Chandigarh to Shimla", "Railway station pickup and road transfer."],
      ["Shimla", "Kufri and Shimla sights", "Kufri, the Mall, Christ Church, Scandal Point and local heritage sights."],
      ["Manali", "Shimla to Manali", "Drive via Sundernagar and Kullu Valley."],
      ["Manali", "Local Manali sights", "Hadimba, Manu Temple, Vashisht, Van Vihar and market."],
      ["Manali", "Solang Valley and Atal Tunnel", "Excursion depends on roads. Rohtang is a separate guest-paid option subject to permit and seasonal closures."],
      ["Chandigarh", "Departure to Chandigarh", "Road transfer to Chandigarh Railway Station."],
    ],
    hotels: [["Shimla", "Woodrina or similar", "Deluxe room", "Breakfast and dinner", "Nights 1–2"], ["Manali", "A Star Regency or similar", "Deluxe room", "Breakfast and dinner", "Nights 3–5"]],
    routes: [["Chandigarh Railway Station", "Shimla", "Sedan transfer"], ["Shimla", "Kufri / Shimla", "Local sedan sightseeing"], ["Shimla", "Manali", "Sedan via Kullu"], ["Manali", "Solang Valley / Atal Tunnel", "Weather-dependent excursion"], ["Manali", "Chandigarh Railway Station", "Sedan drop"]],
    options: [["Deluxe couple package", 39600, "Breakfast and dinner included"]],
    includes: ["Sedan, itinerary sightseeing and listed accommodation", "Listed meals", "Source mentions under-five child without extra bed; verify current policy"],
    excludes: ["Entry fees, guide, heater, personal expenses and insurance", "Guest-paid Rohtang permit/transport", "Weather-related or unlisted services"],
    terms: "Confirm current cancellation, seasonal access and permit rules before issuing a quotation.",
  },
];

export const demoPackages = sources.map((source) => {
  const content = quoteContentSchema.parse({
    title: source.name, destinations: source.destination, dateScope: "Indicative", currency: "INR",
    summary: `${source.duration}. Honeymoon plan for two in the reference. Sample rates and availability need review.`,
    services: ["Accommodation", "Car / transfer", "Activities", ...(source.key === "andaman" ? ["Ferry / boat"] : [])],
    itinerary: source.days.map(([city, title, activities], i) => ({ id: `day-${i + 1}`, day: i + 1, city, title, activities })),
    stays: source.hotels.map(([city, property, roomType, mealPlan, notes, option], i) => ({
      id: `stay-${i + 1}`, optionId: option === undefined ? "" : `option-${option + 1}`, city, property, roomType, mealPlan, notes, rooms: 1, occupancy: "Double",
    })),
    transport: source.routes.map(([from, to, details, mode = "Car"], i) => ({
      id: `leg-${i + 1}`, from, to, details, mode, responsibility: "Agency arranged", timeZone: "Asia/Kolkata",
    })),
    options: source.options.map(([name, price, mealPlan], i) => ({
      id: `option-${i + 1}`, name, mealPlan, priceBasis: "Per couple", unitPrice: String(price), quantity: 1,
    })),
    optionalExtras: (source.extras || []).map(([name, price, priceBasis, description], i) => ({
      id: `extra-${i + 1}`, name, price: String(price), priceBasis, description,
    })),
    inclusions: source.includes, exclusions: source.excludes, cancellationTerms: source.terms,
  });
  return { key: source.key, name: `${source.name} · ${source.duration}`, destination: source.destination, content };
});

demoPackages.push({
  key: "bali",
  name: "Bali honeymoon · 5 days / 4 nights",
  destination: "Bali",
  content: quoteContentSchema.parse({
    title: "Bali honeymoon package", destinations: "Bali", dateScope: "Indicative",
    tripDays: 5, tripNights: 4, currency: "INR",
    summary: "A five-day honeymoon for two with Legian, Ubud and Nusa Penida. Hotel availability, supplier rules and sample rates should be reviewed before sending.",
    services: ["Accommodation", "Car / transfer", "Activities", "Ferry / boat"],
    stays: [
      { id: "bali-legian", city: "Legian", property: "Nadi Boutique Hotel Legian", nights: 2, rooms: 1,
        roomType: "Classic Room (no balcony)", mealPlan: "Daily breakfast, including Indian food items",
        notes: "**Room conditions**\n• No extra bed in this room category.\n• Confirm any holiday check-in or check-out restrictions and seasonal surcharges for the actual travel dates." },
      { id: "bali-ubud", city: "Ubud", property: "Bumi Linggah Villas", nights: 2, rooms: 1,
        roomType: "One-bedroom Sapphire private pool villa", mealPlan: "Daily à la carte breakfast",
        notes: "**Honeymoon benefit**\n• One floating breakfast may be available for stays of at least two nights. Request it when booking.\n• Typical check-in is 14:00 and check-out is 12:00. Verify current benefits and blackout dates with the hotel." },
    ],
    itinerary: [
      { id: "bali-day-1", day: 1, title: "Arrival and hotel transfer", city: "Bali Airport / Legian",
        activities: "• Meet the driver at Bali International Airport.\n• Private transfer to the Legian hotel for check-in.",
        transfers: "Private airport pickup", stay: "Nadi Boutique Hotel Legian",
        notes: "The source allows 45–60 minutes for immigration and baggage before pickup. Confirm the waiting limit and after-hours surcharge when the flight is known." },
      { id: "bali-day-2", day: 2, title: "Water sports and Uluwatu sunset", city: "Benoa and Uluwatu", pickupWindow: "10:00–11:00", duration: "Up to 7 hours",
        activities: "• Pickup from the hotel lobby.\n• Economy water sports combination at Benoa. One banana boat round, one jet ski round and one parasailing flight.\n• Continue to Uluwatu Temple for sunset and return to the hotel.",
        stay: "Nadi Boutique Hotel Legian", meals: "Hotel breakfast. Other meals are self-arranged.",
        notes: "Bring a change of clothes. The supplier sample lists a two-person minimum and age restrictions. Confirm eligibility and aim to reach Uluwatu by 16:00." },
      { id: "bali-day-3", day: 3, title: "Kintamani, waterfalls and swing", city: "Kintamani / Ubud", pickupWindow: "08:00–09:00", duration: "Up to 10 hours",
        activities: "• Kintamani viewpoint for Lake and Mount Batur.\n• Coffee plantation and tasting.\n• Tegalalang rice terraces and Tegenungan Waterfall.\n• Bali Jungle Swing and nest photo stops.\n• Continue to the Ubud villa.",
        stay: "Bumi Linggah Villas", meals: "Hotel breakfast. Swing venue lunch to be confirmed.",
        notes: "Confirm children’s participation and any guardian consent needed for the swing. The supplier sample gives conflicting lunch information." },
      { id: "bali-day-4", day: 4, title: "Nusa Penida West", city: "Nusa Penida", pickupWindow: "05:45–06:30", duration: "Up to 11 hours",
        activities: "• Private hotel transfer to Serangan Harbour.\n• Shared return boat to Nusa Penida.\n• Private island car to Kelingking, Angel Billabong and Broken Beach viewpoints, then Bubu Beach.\n• Harbour snorkelling or canoeing if time and conditions allow.",
        transfers: "Tentative sailings 08:00 outbound and 16:30 return. Arrive 30–45 minutes before departure.",
        stay: "Bumi Linggah Villas", meals: "Fixed-menu local lunch on the island, subject to confirmation.",
        notes: "Viewpoint stops are brief. The operator may shorten the itinerary for traffic or sailing changes. Confirm passenger safety arrangements and any locally payable admission fees." },
      { id: "bali-day-5", day: 5, title: "Check-out and airport drop-off", city: "Ubud / Bali Airport",
        activities: "• Check out of the villa in line with hotel policy.\n• Private transfer to Bali International Airport.",
        meals: "Hotel breakfast subject to departure time.",
        notes: "Reconfirm pickup with the driver the previous day. Verify early- or late-flight transport charges and waiting allowance." },
    ],
    transport: [
      { id: "bali-car", mode: "Car", responsibility: "Agency arranged", from: "Bali Airport", to: "Legian / Ubud", timeZone: "Asia/Makassar",
        vehicle: "Private AC Avanza / Xenia / APV or similar", details: "Airport arrival and departure plus listed mainland transfers. Match vehicle and luggage capacity to the group." },
      { id: "bali-boat", mode: "Ferry / boat", responsibility: "Agency arranged", from: "Serangan Harbour", to: "Nusa Penida", timeZone: "Asia/Makassar",
        details: "Shared return boat. Local sightseeing uses a private island vehicle." },
    ],
    options: [{ id: "bali-couple", name: "Sample price per couple", priceBasis: "Per couple", quantity: 1, unitPrice: "48220",
      description: "Historical reference price for two adults. Check supplier availability and reprice before approval." }],
    optionalExtras: [{ id: "bali-guide", name: "Optional mainland tour guide", priceBasis: "Total",
      description: "Ask for the current rate. A guide occupies one seat, which can change the vehicle required. Guide service on Nusa Penida is subject to separate confirmation." }],
    inclusions: [
      "Four nights as listed and daily hotel breakfast, subject to the hotel package",
      "Listed private airport transfers and air-conditioned sightseeing vehicle, except where a shared service is stated",
      "Shared Nusa Penida boat, private island car and listed activities",
      "Arrival flower garland and bottled water on eligible mainland tours, subject to supplier confirmation",
      "Listed tickets, tolls and parking where included by the supplier",
    ],
    exclusions: ["International flights", "Personal expenses", "Visa and tourism levies", "Locally collected Nusa Penida fees",
      "Optional guide, unlisted activities and early or late transfer surcharges", "Unused services or costs caused by later changes"],
    localFees: "Verify current visa, tourism levy and Nusa Penida charges for the traveller’s nationality and travel dates. Collect or display local fees separately once confirmed.",
    luggageNotes: "For up to four guests, confirm the SUV capacity against the sample allowance of four medium bags and four shoulder bags. Larger groups or a guide may need a larger vehicle or a separate luggage van.",
    cancellationTerms: "Confirm the supplier’s cancellation and amendment deadlines, hotel and service penalties, and any rebooking costs before approval. Flight changes and unused services can have separate terms.",
  }),
});
