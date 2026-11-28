import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { collection } from "./db";
import { openQuoteCover } from "./quote-cover";
import { notify } from "./crm";
import type { Actor } from "@/lib/domain";
import { packageReference } from "@/lib/package-reference";
import { quoteTextRuns, type QuoteTextRun } from "@/lib/quote-rich-text";
import { packageDocument } from "@/lib/package-document";
import { earlyBirdQuoteBrand, quoteLetterhead } from "@/lib/quote-branding";
import { buildFinancialPdf, embedBusinessLogo } from "./financial-pdf";

type FontChoice = { font: PDFFont; characters: Set<number> };
type Painter = {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  fonts: FontChoice[];
  titleFont: FontChoice;
  markedFonts: Record<"bold" | "italic" | "both", FontChoice>;
  pages: PDFPage[];
  reference: string;
  companyName: string;
};
const W = 595.28,
  H = 841.89,
  M = 46,
  INK = rgb(0.08, 0.13, 0.23),
  MUTED = rgb(0.28, 0.35, 0.46),
  BLUE = rgb(0.07, 0.31, 0.54),
  NAVY = rgb(0.065, 0.115, 0.38),
  CYAN = rgb(0.14, 0.69, 0.89),
  LINE = rgb(0.82, 0.87, 0.93),
  PALE_BLUE = rgb(0.94, 0.97, 1);
const now = () => new Date().toISOString();

async function fonts(doc: PDFDocument) {
  doc.registerFontkit(fontkit);
  const root = path.join(process.cwd(), "src", "assets", "fonts");
  const files = ["NotoSans-Regular.ttf", "NotoSansDevanagari-Regular.ttf"];
  const result: FontChoice[] = [];
  for (const file of files) {
    const font = await doc.embedFont(await readFile(path.join(root, file)), {
      subset: true,
    });
    result.push({ font, characters: new Set(font.getCharacterSet()) });
  }
  return result;
}
function pick(p: Painter, char: string) {
  const code = char.codePointAt(0) || 32;
  return p.fonts.find((x) => x.characters.has(code)) || p.fonts[0];
}
function width(p: Painter, text: string, size: number) {
  let total = 0;
  for (const ch of text)
    total += pick(p, ch).font.widthOfTextAtSize(
      pick(p, ch).characters.has(ch.codePointAt(0) || 32) ? ch : "?",
      size,
    );
  return total;
}
function runs(p: Painter, text: string) {
  const out: { choice: FontChoice; text: string }[] = [];
  for (const raw of text) {
    const choice = pick(p, raw),
      char = choice.characters.has(raw.codePointAt(0) || 32) ? raw : "?";
    const last = out.at(-1);
    if (last?.choice === choice) last.text += char;
    else out.push({ choice, text: char });
  }
  return out;
}
function drawText(
  p: Painter,
  text: string,
  x: number,
  y: number,
  size = 9,
  color = INK,
) {
  for (const run of runs(p, text)) {
    p.page.drawText(run.text, { x, y, size, font: run.choice.font, color });
    x += run.choice.font.widthOfTextAtSize(run.text, size);
  }
}
function styledFont(p: Painter, run: QuoteTextRun, char: string) {
  const marked = run.bold && run.italic ? p.markedFonts.both
    : run.bold ? p.markedFonts.bold : run.italic ? p.markedFonts.italic : undefined;
  return marked?.characters.has(char.codePointAt(0) || 32) ? marked : pick(p, char);
}

function richLines(p: Painter, value: string, maxWidth: number, size: number): QuoteTextRun[][] {
  const lines: QuoteTextRun[][] = [];
  for (const paragraph of value.split(/\r?\n/)) {
    let row: QuoteTextRun[] = [];
    let currentWidth = 0;
    const append = (token: string, style: QuoteTextRun, width: number) => {
      const last = row.at(-1);
      if (last && last.bold === style.bold && last.italic === style.italic) last.text += token;
      else row.push({ ...style, text: token });
      currentWidth += width;
    };
    const advance = () => { lines.push(row); row = []; currentWidth = 0; };
    const measure = (char: string, style: QuoteTextRun) => {
      const choice = styledFont(p, style, char);
      return choice.font.widthOfTextAtSize(choice.characters.has(char.codePointAt(0) || 32) ? char : "?", size);
    };
    for (const style of quoteTextRuns(paragraph)) {
      for (const token of style.text.match(/\s+|\S+/g) || []) {
        const width = [...token].reduce((sum, char) => sum + measure(char, style), 0);
        if (currentWidth && currentWidth + width > maxWidth) advance();
        if (/^\s+$/.test(token) && !currentWidth) continue;
        if (width <= maxWidth) append(token, style, width);
        else for (const char of token) {
          const charWidth = measure(char, style);
          if (currentWidth && currentWidth + charWidth > maxWidth) advance();
          append(char, style, charWidth);
        }
      }
    }
    if (row.length || !paragraph) lines.push(row);
  }
  return lines;
}

function drawRich(p: Painter, row: QuoteTextRun[], x: number, y: number, size: number, color = INK) {
  for (const run of row) {
    let choice: FontChoice | undefined;
    let text = "";
    const flush = () => {
      if (!choice || !text) return;
      p.page.drawText(text, { x, y, size, font: choice.font, color });
      x += choice.font.widthOfTextAtSize(text, size);
      text = "";
    };
    for (const char of run.text) {
      const next = styledFont(p, run, char);
      if (next !== choice) { flush(); choice = next; }
      text += next.characters.has(char.codePointAt(0) || 32) ? char : "?";
    }
    flush();
  }
}

function wrap(p: Painter, text: string, max: number, size = 9) {
  const paragraphs = String(text || "").split(/\r?\n/),
    lines: string[] = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (width(p, candidate, size) <= max) line = candidate;
      else {
        if (line) lines.push(line);
        if (width(p, word, size) <= max) line = word;
        else {
          let part = "";
          for (const ch of word) {
            if (width(p, part + ch, size) > max) {
              lines.push(part);
              part = ch;
            } else part += ch;
          }
          line = part;
        }
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}
function footer(p: Painter) {
  const index = p.pages.length;
  p.page.drawLine({
    start: { x: M, y: 33 },
    end: { x: W - M, y: 33 },
    thickness: 0.6,
    color: LINE,
  });
  drawText(
    p,
    "Subject to availability until services are confirmed.",
    M,
    19,
    7,
    MUTED,
  );
  drawText(p, `Page ${index}`, W - M - 40, 19, 7, MUTED);
}
function addPage(p: Painter, first = false) {
  if (p.page) footer(p);
  p.page = p.doc.addPage([W, H]);
  p.pages.push(p.page);
  p.y = H - M;
  if (!first) {
    p.page.drawRectangle({
      x: 0,
      y: H - 34,
      width: W,
      height: 34,
      color: NAVY,
    });
    drawText(p, p.companyName, M, H - 22, 9, rgb(1, 1, 1));
    drawText(p, p.reference, W - M - 120, H - 22, 8, rgb(1, 1, 1));
    p.y = H - 54;
  }
}
function ensure(p: Painter, height: number) {
  if (p.y - height < 48) addPage(p);
}
function paragraph(
  p: Painter,
  text: string,
  opts: {
    size?: number;
    color?: ReturnType<typeof rgb>;
    gap?: number;
    indent?: number;
    rich?: boolean;
  } = {},
) {
  const size = opts.size || 9.5;
  const indent = opts.indent || 0;
  const available = W - M * 2 - indent;
  const lines = opts.rich ? richLines(p, text, available, size) : wrap(p, text, available, size).map(text => [{ text }]);
  for (const line of lines) {
    ensure(p, size + 4);
    drawRich(p, line, M + indent, p.y, size, opts.color || INK);
    p.y -= size + 4;
  }
  p.y -= opts.gap || 8;
}
function heading(p: Painter, text: string) {
  ensure(p, 32);
  p.y -= 5;
  drawRich(p, [{ text, bold: true }], M, p.y, 12, NAVY);
  p.y -= 9;
  p.page.drawLine({
    start: { x: M, y: p.y },
    end: { x: W - M, y: p.y },
    thickness: 1,
    color: LINE,
  });
  p.y -= 18;
}
type TableColumn = { label: string; share: number; rich?: boolean };
type TableRow = { values: string[]; continuation?: string };

function quoteTable(p: Painter, columns: TableColumn[], rows: TableRow[], title?: string) {
  const tableWidth = W - M * 2;
  const widths = columns.map(column => tableWidth * column.share);
  const offsets = widths.map((_, index) => M + widths.slice(0, index).reduce((sum, width) => sum + width, 0));
  const lineHeight = 13;
  const labels = columns.map((column, index) => wrap(p, column.label, widths[index] - 12, 8));
  const headerHeight = Math.max(...labels.map(lines => lines.length)) * lineHeight + 8;
  const minimumRowHeight = lineHeight + 12;
  const header = () => {
    p.page.drawRectangle({ x: M, y: p.y - headerHeight, width: tableWidth, height: headerHeight, color: NAVY });
    labels.forEach((lines, index) => lines.forEach((label, line) =>
      drawRich(p, [{ text: label, bold: true }], offsets[index] + 6, p.y - 12 - line * lineHeight, 8, rgb(1, 1, 1))));
    p.y -= headerHeight;
  };
  ensure(p, (title ? 32 : 0) + headerHeight + minimumRowHeight);
  if (title) heading(p, title);
  header();
  for (const row of rows) {
    const lines = columns.map((column, index) => {
      const value = row.values[index] || "—";
      return column.rich ? richLines(p, value, widths[index] - 12, 9)
        : wrap(p, value, widths[index] - 12, 9).map(text => [{ text }]);
    });
    const total = Math.max(...lines.map(column => column.length));
    for (let start = 0; start < total;) {
      if (p.y - minimumRowHeight < 48) { addPage(p); header(); }
      const count = Math.min(total - start, Math.floor((p.y - 48 - 12) / lineHeight));
      const height = count * lineHeight + 12;
      lines.forEach((column, index) => {
        p.page.drawRectangle({ x: offsets[index], y: p.y - height, width: widths[index], height,
          borderColor: LINE, borderWidth: 0.55, color: index === 0 ? PALE_BLUE : rgb(1, 1, 1) });
        const display = start > 0 && index === 0 && !column[start] && row.continuation
          ? [[{ text: row.continuation }]] : column.slice(start, start + count);
        display.forEach((line, offset) => drawRich(p, line, offsets[index] + 6, p.y - 12 - offset * lineHeight, 9));
      });
      p.y -= height;
      start += count;
    }
  }
  p.y -= 10;
}

function list(p: Painter, items: string[]) {
  if (!items.length) {
    paragraph(p, "Not specified", { color: MUTED });
    return;
  }
  for (const item of items) {
    const lines = richLines(p, item, W - M * 2 - 18, 9);
    ensure(p, 17);
    p.page.drawCircle({ x: M + 3, y: p.y + 3, size: 2, color: BLUE });
    for (const line of lines) {
      ensure(p, 17);
      drawRich(p, line, M + 15, p.y, 9);
      p.y -= 13;
    }
    p.y -= 5;
  }
  p.y -= 5;
}

export async function brandedQuoteSnapshot(snapshot: any, org: string) {
  const templateId = snapshot.company?.logoTemplateId;
  const branding = templateId ? await (await collection("invoiceTemplates")).findOne(
    { _id: templateId, org }, { projection: { logoDataUrl: 1 } },
  ) : null;
  const cover = snapshot.content?.coverId
    ? new Uint8Array(await new Response(await openQuoteCover(org, snapshot.content.coverId)).arrayBuffer())
    : undefined;
  return { ...snapshot, cover, company: { ...snapshot.company, logoDataUrl: branding?.logoDataUrl || "" } };
}

export async function buildQuotePdf(snapshot: any, kind: "quotation" | "package" = "quotation") {
  const content = packageDocument(snapshot.content, snapshot.pricedPackage === true);
  const customer = snapshot.customer || {};
  const printableDate = (value: string) => {
    const date = new Date(`${value}T00:00:00Z`);
    return value && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-IN", {
      day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
    }).format(date) : value || "";
  };
  const travel = content.dateScope === "Exact"
    ? [printableDate(content.startDate), printableDate(content.endDate)].filter(Boolean).join(" to ")
    : content.dateLabel;
  if (kind === "quotation" && !snapshot.pricedPackage) {
    return buildFinancialPdf({
      kind: "Quotation",
      number: snapshot.quoteNumber,
      quoteVersion: snapshot.quoteVersion,
      issuedAt: snapshot.approvedAt,
      dueDate: content.validUntil,
      template: snapshot.company,
      payer: customer,
      trip: { title: content.title, destination: content.destinations, dates: travel },
      lines: content.options.map((option) => ({
        name: option.name,
        description: [option.description, option.hotel, option.mealPlan].filter(Boolean).join(" · "),
      })),
      cancellationTerms: content.cancellationTerms,
    });
  }

  const optionNames = new Map(content.options.map((option) => [option.id, option.name]));
  const doc = await PDFDocument.create();
  const brand = quoteLetterhead(snapshot.company);
  const logo = await embedBusinessLogo(doc, snapshot.company?.logoDataUrl, earlyBirdQuoteBrand.mark.slice(1));
  doc.setTitle(`${snapshot.quoteNumber} v${snapshot.quoteVersion} - Detailed travel package`);
  doc.setAuthor(snapshot.company?.legalName || "Early Bird Vacations");
  doc.setSubject("Detailed travel package");
  doc.setCreationDate(new Date(snapshot.approvedAt));
  doc.setModificationDate(new Date(snapshot.approvedAt));
  const mark = async (name: StandardFonts) => {
    const font = await doc.embedFont(name);
    return { font, characters: new Set(font.getCharacterSet()) };
  };
  const [bold, italic, both] = await Promise.all([
    mark(StandardFonts.HelveticaBold), mark(StandardFonts.HelveticaOblique), mark(StandardFonts.HelveticaBoldOblique),
  ]);
  const p = { doc, fonts: await fonts(doc), titleFont: await mark(StandardFonts.TimesRoman), markedFonts: { bold, italic, both }, pages: [], reference: `${snapshot.quoteNumber} · v${snapshot.quoteVersion}`,
    companyName: snapshot.company?.legalName || "Early Bird Vacations" } as unknown as Painter;
  addPage(p, true);
  const white = rgb(1, 1, 1);
  const brandX = M + 91;
  const address = brand.address.flatMap(line => wrap(p, line, 258, 9));
  const contacts = [brand.phone, brand.email].filter(Boolean).flatMap(line => wrap(p, line, 138, 8));
  const name = richLines(p, brand.name, 258, 19);
  const letterheadBottom = Math.max(118, 55 + 22 * name.length + 13 * address.length, 74 + 12 * contacts.length);
  const logoSize = logo.scale(Math.min(69 / logo.width, 63 / logo.height));
  p.page.drawImage(logo, { x: M, y: H - 30 - logoSize.height, ...logoSize });
  p.page.drawLine({ start: { x: brandX - 15, y: H - 28 }, end: { x: brandX - 15, y: H - letterheadBottom + 25 }, thickness: 0.7, color: LINE });
  name.forEach((line, index) =>
    drawRich(p, line.map(run => ({ ...run, bold: true })), brandX, H - 45 - 22 * index, 19, NAVY));
  address.forEach((line, index) => drawText(p, line, brandX, H - 41 - 22 * name.length - 13 * index, 9, INK));
  contacts.forEach((line, index) =>
    drawText(p, line, W - M - width(p, line, 8), H - 50 - 12 * index, 8, NAVY));

  const travelTitle = wrap(p, content.title || "Travel package", W - M * 2, 36);
  const bandHeight = 92 + (travelTitle.length - 1) * 39;
  p.page.drawRectangle({ x: 0, y: H - letterheadBottom - bandHeight, width: W, height: bandHeight, color: NAVY });
  p.page.drawLine({ start: { x: M, y: H - letterheadBottom - 16 }, end: { x: M + 30, y: H - letterheadBottom - 16 }, thickness: 1.3, color: CYAN });
  drawRich(p, [{ text: snapshot.draftProof ? "DRAFT PREVIEW" : "TRAVEL QUOTATION", bold: true }],
    M, H - letterheadBottom - 31, 8, rgb(0.70, 0.91, 1));
  travelTitle.forEach((line, index) => {
    const y = H - letterheadBottom - 64 - index * 39;
    if ([...line].every(char => p.titleFont.characters.has(char.codePointAt(0) || 32)))
      p.page.drawText(line, { x: M, y, font: p.titleFont.font, size: 36, color: white });
    else drawText(p, line, M, y, 36, white);
  });
  const tripReference = p.reference + (snapshot.pricedPackage ? " · " + packageReference(snapshot.quoteNumber) : "");
  drawText(p, tripReference, M, H - letterheadBottom - bandHeight + 10, 8, rgb(0.77, 0.90, 1));
  p.y = H - letterheadBottom - bandHeight - 21;
  if (snapshot.cover) {
    const image = await doc.embedJpg(snapshot.cover);
    const scaled = image.scale(Math.min((W - M * 2) / image.width, 174 / image.height));
    p.page.drawImage(image, { x: (W - scaled.width) / 2, y: p.y - scaled.height, ...scaled });
    p.y -= scaled.height + 12;
  }
  quoteTable(p, [
    { label: "Quotation ID", share: .18 }, { label: "Client name", share: .20 },
    { label: "Start date", share: .13 }, { label: "End date", share: .13 },
    { label: "Nights", share: .08 }, { label: "Adults", share: .09 },
    { label: "Children", share: .10 }, { label: "Infants", share: .09 },
  ], [{ values: [snapshot.quoteNumber, customer.name, printableDate(content.startDate), printableDate(content.endDate),
    content.tripNights == null ? "" : String(content.tripNights), String(content.adults || 0), content.childrenAges, String(content.infants || 0)] }],
  "Quotation details");
  const duration = [content.tripDays && `${content.tripDays} days`, content.tripNights != null && `${content.tripNights} nights`].filter(Boolean).join(" / ");
  const tripFacts = [content.destinations, duration,
    content.dateScope !== "Exact" && (travel || "Travel dates to be confirmed"),
    content.validUntil && `Valid until ${printableDate(content.validUntil)}`].filter(Boolean);
  if (tripFacts.length) paragraph(p, tripFacts.join(" · "), { color: BLUE });
  if (content.summary) paragraph(p, content.summary, { size: 10, gap: 10, rich: true });

  const extra = (after: typeof content.customSections[number]["after"]) => {
    for (const section of content.customSections.filter(item => item.after === after && item.title && item.body)) {
      heading(p, section.title);
      paragraph(p, section.body, { rich: true, indent: 8 });
    }
  };
  const rows = (title: string, values: { title: string; details: (string | false | undefined)[]; notes?: string }[]) => {
    if (!values.length) return;
    heading(p, title);
    for (const row of values) {
      ensure(p, 41);
      paragraph(p, row.title, { size: 10, color: NAVY, gap: 3 });
      const details = row.details.filter(Boolean).join(" · ");
      if (details) paragraph(p, details, { indent: 10, gap: 5 });
      if (row.notes) paragraph(p, row.notes, { indent: 10, gap: 5, rich: true });
      p.page.drawLine({ start: { x: M, y: p.y + 1 }, end: { x: W - M, y: p.y + 1 }, thickness: 0.5, color: LINE });
      p.y -= 9;
    }
  };
  if (content.services.length) {
    heading(p, "Services covered");
    paragraph(p, content.services.join(" · "));
  }
  extra("overview");
  if (content.stays.length) {
    for (const stay of content.stays) {
      const title = [stay.property || "Stay to be confirmed", stay.city, optionNames.get(stay.optionId)].filter(Boolean).join(" · ");
      quoteTable(p, [
        { label: "Check-in", share: .14 }, { label: "Check-out", share: .14 }, { label: "Nights", share: .08 },
        { label: "Rooms", share: .08 }, { label: "Extra bed", share: .15 }, { label: "Room type / occupancy", share: .41 },
      ], [{ values: [printableDate(stay.checkIn), printableDate(stay.checkOut),
        stay.nights == null ? "" : String(stay.nights), stay.rooms ? String(stay.rooms) : "", stay.extraBed,
        [stay.roomType, stay.occupancy].filter(Boolean).join(" · ")] }], title);
      if (stay.mealPlan) paragraph(p, `Meal plan: ${stay.mealPlan}`);
      if (stay.notes) paragraph(p, stay.notes, { rich: true });
    }
  }
  extra("stays");
  rows("Transport and transfers", content.transport.map((leg) => ({
    title: [leg.mode, [leg.from, leg.to].filter(Boolean).join(" to ")].filter(Boolean).join(" · "),
    details: [leg.responsibility, optionNames.get(leg.optionId), printableDate(leg.date), leg.time, leg.time && leg.timeZone, leg.provider,
      leg.passengers && `Passengers: ${leg.passengers}`, leg.vehicle],
    notes: leg.details,
  })));
  extra("transport");
  if (content.itinerary.length) {
    quoteTable(p, [
      { label: "Day / Pickup Time", share: .15 },
      { label: "Tour Details", share: .67, rich: true },
      { label: "Meals", share: .18 },
    ], content.itinerary.map(day => ({
      continuation: `Day ${day.day} (cont.)`,
      values: [
        [`Day ${day.day}`, printableDate(day.date), day.city, day.pickupWindow].filter(Boolean).join("\n"),
        [day.title, day.duration && `Duration: ${day.duration}`, day.activities, day.transfers && `Transfers: ${day.transfers}`,
          day.stay && `Stay: ${day.stay}`, day.notes].filter(Boolean).join("\n"),
        day.meals,
      ],
    })), "Day-wise itinerary");
  }
  extra("itinerary");
  rows("Optional extras", content.optionalExtras.map((extra) => ({
    title: extra.name, details: [extra.included ? "Included" : "Optional", extra.description],
  })));
  if (content.inclusions.length) { heading(p, "Inclusions"); list(p, content.inclusions); }
  if (content.exclusions.length) { heading(p, "Exclusions"); list(p, content.exclusions); }
  if (content.cancellationTerms) {
    heading(p, "Cancellation terms");
    paragraph(p, content.cancellationTerms, { rich: true });
  }
  if (content.customerNotes) {
    heading(p, "Notes");
    paragraph(p, content.customerNotes, { rich: true });
  }
  if (content.luggageNotes) {
    heading(p, "Vehicle and luggage");
    paragraph(p, content.luggageNotes, { rich: true });
  }
  if (content.localFees) {
    heading(p, "Pay locally");
    paragraph(p, content.localFees, { rich: true });
  }
  extra("terms");
  const activityDays = content.itinerary.filter(day => day.activities);
  if (activityDays.length) {
    heading(p, "Activities at a glance");
    list(p, activityDays.map(day => `Day ${day.day} · ${day.activities}`));
  }
  if (content.options.length === 1) {
    const option = content.options[0];
    if ("prices" in option) {
      ensure(p, 54);
      p.page.drawRectangle({ x: M, y: p.y - 43, width: W - M * 2, height: 43, color: PALE_BLUE });
      p.page.drawRectangle({ x: M, y: p.y - 43, width: 2, height: 43, color: CYAN });
      drawRich(p, [{ text: option.prices[0], bold: true }], M + 14, p.y - 27, 15, NAVY);
      p.y -= 55;
      if(option.prices.length>1)paragraph(p,option.prices.slice(1).join(" "));
    }
  } else if (!snapshot.draftProof) rows("Package price", content.options.map((option) => ({
    title: option.name, details: [...("prices" in option ? option.prices as string[] : []), option.description, option.hotel && `Stay: ${option.hotel}`, option.mealPlan && `Meal plan: ${option.mealPlan}`],
  })));
  extra("pricing");
  footer(p);
  return doc.save();
}

export async function processQuotePdfJob(jobId: string) {
  const jobs = await collection("documentJobs");
  const job = await jobs.findOneAndUpdate(
    { _id: jobId, status: { $in: ["Queued", "Failed"] }, attempts: { $lt: 2 } },
    {
      $set: { status: "Running", startedAt: now(), updatedAt: now() },
      $inc: { attempts: 1, version: 1 },
    },
    { returnDocument: "after" },
  );
  if (!job) return;
  try {
    const quotes = await collection("quotes"),
      q = await quotes.findOne({ _id: job.quoteId, org: job.org });
    if (!q || !q.snapshot || !["Approved", "Sent"].includes(q.status))
      throw new Error("Approved frozen quotation snapshot is unavailable.");
    // Verify that the approved snapshot can render before enabling downloads.
    await buildQuotePdf(await brandedQuoteSnapshot(q.snapshot, q.org));
    const documentId = `quote:${q._id}:v${q.quoteVersion}`;
    await (
      await collection("documents")
    ).updateOne(
      { _id: documentId },
      {
        $setOnInsert: {
          org: q.org,
          version: 1,
          type: "quote-pdf",
          quoteId: q._id,
          quoteVersion: q.quoteVersion,
          layoutVersion: 2,
          filename: `${q.quoteNumber}-v${q.quoteVersion}.pdf`,
          mime: "application/pdf",
          storage: "snapshot",
          createdAt: now(),
        },
      },
      { upsert: true },
    );
    await quotes.updateOne(
      { _id: q._id },
      {
        $set: {
          pdfStatus: "Ready",
          pdfDocumentId: documentId,
          pdfReadyAt: now(),
          updatedAt: now(),
        },
        $inc: { version: 1 },
      },
    );
    await jobs.updateOne(
      { _id: job._id },
      {
        $set: {
          status: "Succeeded",
          documentId,
          finishedAt: now(),
          updatedAt: now(),
        },
        $inc: { version: 1 },
      },
    );
    const system: Actor = {
      id: "system",
      authId: "system",
      org: q.org,
      name: "System",
      role: "owner",
    };
    await (
      await collection("tasks")
    ).updateOne(
      { _id: `quote:send:${q._id}` },
      {
        $set: {
          org: q.org,
          title: "Send approved quotation",
          assigneeId: q.assigneeId,
          dueAt: new Date(Date.now() + 4 * 3600000).toISOString(),
          status: "To do",
          quoteId: q._id,
          enquiryId: q.enquiryId,
          updatedAt: now(),
        },
        $setOnInsert: { createdAt: now() },
        $inc: { version: 1 },
      },
      { upsert: true },
    );
    await notify(
      system,
      q.assigneeId,
      `quote-pdf-ready:${q._id}:v${q.quoteVersion}`,
      "Approved quotation PDF is ready to send",
      q._id,
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "PDF generation failed";
    await jobs.updateOne(
      { _id: job._id },
      {
        $set: {
          status: "Failed",
          lastError: message,
          finishedAt: now(),
          updatedAt: now(),
        },
        $inc: { version: 1 },
      },
    );
    await (
      await collection("quotes")
    ).updateOne(
      { _id: job.quoteId },
      {
        $set: {
          pdfStatus: "Failed",
          pdfError: "Generation failed. Owner can retry.",
          updatedAt: now(),
        },
        $inc: { version: 1 },
      },
    );
    const q = await (await collection("quotes")).findOne({ _id: job.quoteId });
    if (q) {
      const system: Actor = {
        id: "system",
        authId: "system",
        org: q.org,
        name: "System",
        role: "owner",
      };
      const recipients = new Set([
        q.requesterId,
        ...(
          await (
            await collection("staff")
          )
            .find({ org: q.org, role: "owner", status: "active" })
            .toArray()
        ).map((x) => x._id),
      ]);
      for (const recipient of recipients)
        await notify(
          system,
          recipient,
          `quote-pdf-failed:${q._id}:v${q.quoteVersion}:${job.attempts}`,
          "Quotation PDF generation failed",
          q._id,
        );
    }
    throw e;
  }
}

export async function processQuotePdfJobs() {
  const jobs = await (
    await collection("documentJobs")
  )
    .find({ type: "quote-pdf", status: "Queued", attempts: { $lt: 2 } })
    .sort({ createdAt: 1 })
    .limit(20)
    .toArray();
  let processed = 0;
  for (const job of jobs) {
    try {
      await processQuotePdfJob(job._id);
    } catch {}
    processed++;
  }
  return processed;
}
