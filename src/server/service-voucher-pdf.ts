import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from "pdf-lib";
import { voucherTables, voucherPax, type VoucherContent } from "@/lib/service-voucher";
import { travelDateRange } from "@/lib/workspace-time";

const pageWidth = 595.276;
const pageHeight = 841.89;
const left = 36;
const span = 523;
const ink = rgb(.09, .17, .23);
const line = rgb(.49, .56, .61);
const fill = rgb(.923, .946, .953);
const tableWidths = {
  flights: [71, 71, 76, 66, 69, 59, 57, 54],
  hotels: [48, 115, 32, 32, 69, 62, 62, 60, 43],
  itinerary: [36, 64, 57, 282, 84],
  meeting: [116, 112, 110, 185],
};

function wrap(value: string, width: number, font: PDFFont, size: number) {
  return value.split(/\r?\n/).flatMap(paragraph => {
    const result: string[] = [];
    let current = "";
    for (const word of paragraph.split(/\s+/)) {
      const next = current ? current + " " + word : word;
      if (font.widthOfTextAtSize(next, size) <= width) { current = next; continue; }
      if (current) result.push(current);
      current = "";
      for (const char of word) {
        if (current && font.widthOfTextAtSize(current + char, size) > width) {
          result.push(current);
          current = "";
        }
        current += char;
      }
    }
    return [...result, current];
  });
}

export async function buildServiceVoucher(content: VoucherContent, version: number, draft = false, savedAt?: string) {
  const [referenceBytes, fontBytes] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/service-voucher-v1.pdf")),
    readFile(join(process.cwd(), "src/assets/fonts/NotoSans-Regular.ttf")),
  ]);
  const reference = await PDFDocument.load(referenceBytes);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const top = 740;
  const header = await doc.embedPage(reference.getPage(0), { left: 0, bottom: top, right: pageWidth, top: pageHeight });
  const chars = new Set(font.getCharacterSet());
  const safe = (value: string) => {
    const normalized = value.replace(/\r\n?/g, "\n").replace(/\t/g, " ");
    if (Array.from(normalized).some(char => char !== "\n" && !chars.has(char.codePointAt(0)!)))
      throw new Error("The voucher PDF font cannot print one of the characters. Check guest names and copied service text before issuing.");
    return normalized;
  };
  const text = (page: PDFPage, value: string, x: number, y: number, size = 9, label = false) =>
    page.drawText(label ? value : safe(value), { x, y, size, font: label ? bold : font, color: ink });
  const rule = (page: PDFPage, x: number, y: number, width: number) =>
    page.drawLine({ start: { x, y }, end: { x: x + width, y }, thickness: .55, color: line });
  function createPage() {
    const page = doc.addPage([pageWidth, pageHeight]);
    page.drawPage(header, { x: 0, y: top });
    page.drawRectangle({ x: 440, y: 748, width: 122, height: 24, color: rgb(1, 1, 1) });
    if (draft) text(page, "DRAFT - PREVIEW", 478, 755, 8, true);
    else if (version > 1) text(page, "REVISION " + version, 493, 755, 8, true);
    rule(page, left, 739, span);
    return page;
  }
  let page = createPage();
  let y = 723;
  const number = content.number || "Assigned on issue";
  function fields(values: [string, string, number][]) {
    const heights = values.map(([, value, width]) => wrap(safe(value), width - 8, font, 9).length);
    const height = Math.max(41, 28 + Math.max(...heights) * 11);
    let x = left;
    values.forEach(([label, value, width], index) => {
      text(page, label, x, y - 6, 9, true);
      wrap(safe(value), width - 8, font, 9).forEach((part, row) => text(page, part, x, y - 20 - row * 11));
      rule(page, x, y - height + 14, width - (index === values.length - 1 ? 0 : 12));
      x += width;
    });
    y -= height;
  }
  function continuation() {
    page = createPage();
    y = 723;
    fields([["Voucher No.", number, 265], ["Guest Name", content.guest, 258]]);
  }
  function heading(title: string) {
    text(page, title, left, y - 8, 12, true);
    y -= 25;
  }
  function table(key: keyof typeof tableWidths, title: string, rows: string[][], minRows: number, minHeight: number) {
    const columns = voucherTables[key];
    const widths = tableWidths[key];
    if (y < 125) continuation();
    function drawHeader(continued = false) {
      heading(title + (continued ? " (CONTINUED)" : ""));
      let x = left;
      widths.forEach((width, index) => {
        page.drawRectangle({ x, y: y - 33, width, height: 33, color: fill, borderColor: line, borderWidth: .55 });
        const size = width <= 32 ? 7 : 7.9;
        wrap(columns[index], width - 6, bold, size)
          .forEach((part, row) => text(page, part, x + 4, y - 13 - row * 9, size, true));
        x += width;
      });
      y -= 33;
    }
    drawHeader();
    const actual = rows.filter(row => row.some(Boolean));
    const displayed = [...actual];
    if (!actual.length) displayed.push(["Not applicable", ...Array(columns.length - 1).fill("")]);
    const filledRows = displayed.length;
    while (displayed.length < minRows) displayed.push(Array(columns.length).fill(""));
    for (const [index, cells] of displayed.entries()) {
      if (index >= filledRows && y - minHeight < 37) break;
      const lines = cells.map((cell, index) => wrap(safe(cell), widths[index] - 10, font, 8));
      const max = Math.max(...lines.map(parts => parts.length));
      let offset = 0;
      while (offset < max) {
        if (y < 37 + Math.min(minHeight, 48)) { continuation(); drawHeader(true); }
        const count = Math.min(max - offset, Math.floor((y - 47) / 10));
        const height = Math.min(y - 37, Math.max(minHeight, 10 + count * 10));
        let x = left;
        widths.forEach((width, index) => {
          page.drawRectangle({ x, y: y - height, width, height, borderColor: line, borderWidth: .55 });
          lines[index].slice(offset, offset + count).forEach((part, row) => text(page, part, x + 5, y - 12 - row * 10, 8));
          x += width;
        });
        y -= height;
        offset += count;
      }
    }
    y -= 31;
  }
  function lined(title: string, value: string, count: number, preserveSpace = 0) {
    if (y < 95) continuation();
    heading(title);
    const lines = wrap(safe(value), span - 5, font, 9);
    while (lines.length < count) lines.push("");
    for (const part of lines) {
      if (!part && y < 38 + preserveSpace) break;
      if (y < 55) { continuation(); heading(title + " (CONTINUED)"); }
      text(page, part, left, y - 8);
      rule(page, left, y - 12, span);
      y -= 22;
    }
    y -= 7;
  }

  fields([["Voucher No.", number, 265], ["Travel Date (From - To)", travelDateRange(content.start, content.end), 258]]);
  fields([["Guest Name", content.guest, 330], ["Destination", content.destination, 193]]);
  fields([["No. of Pax", String(voucherPax(content)), 133], ["Adult", String(content.adults), 133],
    ["Child", String(content.children), 133], ["Infant", String(content.infants), 124]]);
  fields([["Tel.", content.phone, 265], ["Email", content.email, 258]]);
  y -= 12;
  table("flights", "FLIGHT DETAILS", content.flights, 4, 30);
  table("hotels", "HOTELS", content.hotels, 3, 57);

  continuation();
  y -= 28;
  table("itinerary", "ITINERARY", content.itinerary, 10, 51);

  page = createPage();
  y = 681;
  lined("TRAVEL REQUIREMENTS", content.requirements, 4);
  if (y < 132) continuation();
  heading("CONTACTS");
  fields([["Emergency Contact", content.emergency, 523]]);
  fields([["Office Number / Hours", content.office, 265], ["Operations / WhatsApp", content.operations, 258]]);
  table("meeting", "AIRPORT MEETING POINT", content.meeting, 3, 28);
  y += 24;
  lined("IMPORTANT NOTES", content.notes, 10, 0);
  doc.setTitle("Travel Service Voucher " + number);
  if (savedAt) {
    doc.setCreationDate(new Date(savedAt));
    doc.setModificationDate(new Date(savedAt));
  }
  return doc.save();
}
