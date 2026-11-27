import ExcelJS from "exceljs";
import { PassThrough } from "node:stream";
import type { Actor } from "@/lib/domain";
import { indiaInput, shortIndiaTime } from "@/lib/workspace-time";
import { collection } from "./db";
import { enquiryListStages } from "./enquiry-list";

const columns = [
  ["S.No.", "serial", 9], ["Enquiry date", "createdAt", 18], ["Customer name", "name", 26],
  ["Contact number", "phone", 20], ["Adults", "adults", 10], ["Children", "childrenAges", 24],
  ["Travel dates", "dates", 36], ["Destination", "destination", 26], ["Source", "source", 17],
  ["Assigned to", "lead", 22], ["Status", "status", 22], ["Next follow-up (IST)", "followUp", 27],
  ["Remarks", "remarks", 45],
] as const;
const date = (value?: string) => {
  const day = indiaInput(value).slice(0, 10);
  return day ? day.split("-").reverse().join("-") : "";
};
const time = (value?: string) => value ? shortIndiaTime(value) : "";

export async function exportEnquiries(actor: Actor, input: unknown) {
  const stages = await enquiryListStages(actor, input);
  const cursor = (await collection("enquiries")).aggregate([
    ...stages, { $sort: { updatedAt: -1, _id: -1 } },
    { $project: {
      customerId: 1, assigneeId: 1, stage: 1, reviewNeeded: 1, destination: 1, source: 1,
      dateMode: 1, departure: 1, returnDate: 1, travelPreference: 1, adults: 1, childrenAges: 1,
      notes: 1, nextAction: 1, nextFollowUp: 1, createdAt: 1,
    } },
    { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer",
      pipeline: [{ $match: { org: actor.org } }, { $project: { name: 1, phone: 1 } }] } },
    { $lookup: { from: "staff", localField: "assigneeId", foreignField: "_id", as: "lead",
      pipeline: [{ $match: { org: actor.org } }, { $project: { name: 1 } }] } },
  ], { allowDiskUse: true, batchSize: 100 });
  const stream = new PassThrough();
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream, useStyles: true });
  stream.on("close", () => { void cursor.close(); });
  void (async () => {
    const createSheet = (number: number) => {
      const sheet = workbook.addWorksheet(number === 1 ? "Enquiries" : `Enquiries ${number}`, { views: [{ state: "frozen", ySplit: 1 }] });
      sheet.columns = columns.map(([header, key, width]) => ({ header, key, width }));
      sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
      sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
      sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF102A43" } };
      sheet.getRow(1).commit();
      return sheet;
    };
    try {
      let number = 1, sheet = createSheet(number), rowCount = 1, serial = 0;
      for await (const row of cursor) {
        if (stream.destroyed) break;
        if (rowCount === 1_048_576) { sheet.commit(); sheet = createSheet(++number); rowCount = 1; }
        const customer = row.customer[0], lead = row.lead[0];
        sheet.addRow({
          serial: ++serial, name: customer?.name || "Customer unavailable", phone: customer?.phone || "",
          status: row.reviewNeeded ? "Needs review" : row.stage === "Won" ? "Accepted" : row.stage,
          destination: row.destination || "", source: row.source || "", lead: lead?.name || "Unassigned",
          dates: row.dateMode === "Exact" ? [date(row.departure), date(row.returnDate)].filter(Boolean).join(" to ") : row.travelPreference || "",
          adults: row.adults ?? "", childrenAges: row.childrenAges || "",
          followUp: time(row.nextFollowUp), createdAt: date(row.createdAt),
          remarks: [...new Set([row.notes, row.nextAction].filter(Boolean))].join("\n"),
        }).commit();
        rowCount++;
      }
      if (!stream.destroyed) { sheet.commit(); await workbook.commit(); }
    } catch (error) { stream.destroy(error as Error); }
    finally { await cursor.close(); }
  })();
  return stream;
}
