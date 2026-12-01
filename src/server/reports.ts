import ExcelJS from "exceljs";
import { z } from "zod";
import type { Actor } from "@/lib/domain";
import { enquiryMembership } from "@/lib/domain";
import { indiaInput,indiaIso } from "@/lib/workspace-time";
import { bookingFinanceLookups,bookingFinanceOverview } from "./booking-finance-overview";
import { collection } from "./db";

const filterSchema = z.object({
  from: z.union([z.literal(""), z.iso.date()]).default(""),
  to: z.union([z.literal(""), z.iso.date()]).default(""),
  staffId: z.string().max(100).default(""),
  stage: z.string().max(80).default(""),
  source: z.string().max(80).default(""),
  destination: z.string().trim().max(120).default(""),
});
export type ReportFilters = z.infer<typeof filterSchema>;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const dateRange = (field: string, filters: ReportFilters) => {
  if (!filters.from && !filters.to) return {};
  return {
    [field]: {
      ...(filters.from ? { $gte: indiaIso(`${filters.from}T00:00`) } : {}),
      ...(filters.to ? { $lte: new Date(new Date(indiaIso(`${filters.to}T00:00`)).getTime()+86400000-1).toISOString() } : {}),
    },
  };
};
const groupCounts = async (name: string, match: object, field: string) =>
  (await collection(name))
    .aggregate([
      { $match: match },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ])
    .toArray();
const sum = (rows: any[], field: string) =>
  rows.reduce((total, row) => total + Number(row[field] || 0), 0);

export async function reportData(actor: Actor, input: unknown) {
 const filters=filterSchema.parse(input);
 if(filters.from&&filters.to&&filters.from>filters.to)throw new Error("Choose a start date before the end date.");
 const activeTasks=["To do","In progress","Waiting"];
 const stageSource={...(filters.stage?{stage:filters.stage}:{}),...(filters.source?{source:filters.source}:{})};
 const enquiryAccess=actor.role==="owner"?{}:actor.role==="sales"?enquiryMembership(actor.id):{_id:"__none__"};
 const destination=filters.destination?{destination:{$regex:escapeRegex(filters.destination),$options:"i"}}:{};
 const enquiryMatch={org:actor.org,...enquiryAccess,...(actor.role==="owner"&&filters.staffId?{assigneeId:filters.staffId}:{}),...stageSource,...destination,...dateRange("createdAt",filters)};
 const relatedIds=filters.stage||filters.source?await(await collection("enquiries")).distinct("_id",{org:actor.org,...enquiryAccess,...stageSource}):undefined;
 const taskMatch={org:actor.org,...(actor.role==="owner"?(filters.staffId?{assigneeId:filters.staffId}:{}):{assigneeId:actor.id}),...dateRange("dueAt",filters)};
 const bookingMatch={org:actor.org,...(actor.role==="owner"?(filters.staffId?{salesAssigneeId:filters.staffId}:{}):actor.role==="sales"?{salesAssigneeId:actor.id}:{operationsReleased:true,operationsAssigneeIds:actor.id}),...destination,...dateRange("createdAt",filters),...(relatedIds?{enquiryId:{$in:relatedIds}}:{})};
 const now=new Date(),today=indiaInput(now.toISOString()).slice(0,10),through=indiaInput(new Date(now.getTime()+30*86400000).toISOString()).slice(0,10);
 const departureMatch={...bookingMatch,status:{$nin:["Cancelled","Cancellation pending refund","Trip completed"]},serviceStart:{$gte:today,$lte:through}};
 const [staff,stages,sources,assignees,taskAssignees,openTasks,overdueTasks,bookingCount,departureCount,departures]=await Promise.all([
  (await collection("staff")).find({org:actor.org},{projection:{name:1}}).toArray(),
  groupCounts("enquiries",enquiryMatch,"stage"),groupCounts("enquiries",enquiryMatch,"source"),groupCounts("enquiries",enquiryMatch,"assigneeId"),
  groupCounts("tasks",{...taskMatch,status:{$in:activeTasks}},"assigneeId"),
  (await collection("tasks")).countDocuments({...taskMatch,status:{$in:activeTasks}}),
  (await collection("tasks")).countDocuments({$and:[taskMatch,{status:{$in:activeTasks},dueAt:{$gt:"",$lt:now.toISOString()}}]}),
  (await collection("bookings")).countDocuments(bookingMatch),
  (await collection("bookings")).countDocuments(departureMatch),
  (await collection("bookings")).find(departureMatch,{projection:{bookingNumber:1,destination:1,serviceStart:1,serviceEnd:1,status:1,salesAssigneeId:1}}).sort({serviceStart:1,_id:1}).limit(100).toArray(),
 ]);
 const names=new Map(staff.map(row=>[row._id,row.name]));
 const result:any={generatedAt:now.toISOString(),filters,bookingCount,departureCount,
  definitions:{enquiries:"Enquiries created in the selected period. Dates use India time.",conversion:"Accepted enquiries divided by all matching enquiries, including visible demo records.",tasks:"Open tasks due in the selected period; staff selection applies. Enquiry stage/source/destination filters do not filter unrelated tasks.",bookings:"Bookings created in the selected period. Staff, destination and linked enquiry stage/source filters apply.",departures:"Active matching bookings departing in the next 30 days. The count covers all matches; the list shows the earliest 100.",money:"Verified payment and posted refund history for matching bookings, grouped by currency. Received is before refunds; other credit excludes approved refunds. Issued invoices remain historical."},
  pipeline:{total:sum(stages,"count"),won:Number(stages.find(row=>row._id==="Won")?.count||0),byStage:stages.map(row=>({label:row._id==="Won"?"Accepted":row._id||"Unknown",count:row.count})),bySource:sources.map(row=>({label:row._id||"Unknown",count:row.count})),byAssignee:assignees.map(row=>({label:names.get(row._id)||"Unknown",count:row.count})),averageQuoteTurnaroundHours:null},
  workload:{openTasks,overdueTasks,byAssignee:taskAssignees.map(row=>({label:names.get(row._id)||"Unknown",count:row.count}))},
  departures:departures.map(row=>({bookingNumber:row.bookingNumber,destination:row.destination,start:row.serviceStart,end:row.serviceEnd,status:row.status,owner:names.get(row.salesAssigneeId)||"Unknown"}))};
 if(actor.role==="owner"){
  const totals=new Map<string,any>();
  const cursor=(await collection("bookings")).aggregate([
   {$match:bookingMatch},{$project:{currency:1,totalMinor:1,paymentTracking:1,verifiedPaidMinor:1,refundedMinor:1,refundPendingMinor:1,unappliedCreditMinor:1,outstandingMinor:1}},
   ...bookingFinanceLookups(actor.org,"_id"),
   {$lookup:{from:"invoices",localField:"_id",foreignField:"bookingId",as:"issued",pipeline:[{$match:{org:actor.org,status:"Issued"}},{$group:{_id:null,total:{$sum:{$ifNull:["$totals.grandTotalMinor","$totalMinor","$amountMinor",0]}}}}]}}
  ]);
  try{for await(const booking of cursor){
   const finance=bookingFinanceOverview(booking);
   if(!finance.tracking)continue;
   const row=totals.get(finance.currency)||{currency:finance.currency,bookedMinor:0,invoicedMinor:0,collectedMinor:0,pendingVerificationMinor:0,outstandingMinor:0,refundsPendingMinor:0,refundedMinor:0,otherCreditMinor:0};
   row.bookedMinor+=finance.agreedMinor;row.invoicedMinor+=Number(booking.issued?.[0]?.total||0);row.collectedMinor+=finance.verifiedMinor;row.pendingVerificationMinor+=finance.pendingMinor;row.outstandingMinor+=finance.balanceMinor;row.refundsPendingMinor+=finance.refundPendingMinor;row.refundedMinor+=finance.refundedMinor;row.otherCreditMinor+=Math.max(0,finance.creditMinor-finance.refundPendingMinor);totals.set(finance.currency,row);
  }}finally{await cursor.close();}
  result.finance=[...totals.values()];
 }
 return result;
}

const safeCell = (value: unknown) => {
  const text = String(value ?? "");
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
};
export function reportRows(report: any) {
  const rows: Record<string, string | number>[] = [];
  const add = (section: string, metric: string, value: string | number, dimension = "", currency = "") =>
    rows.push({ Section: section, Metric: metric, Dimension: dimension, Value: value, Currency: currency, GeneratedAt: report.generatedAt });
  add("Pipeline", "Total enquiries", report.pipeline.total);
  add("Pipeline", "Won enquiries", report.pipeline.won);
  add("Pipeline", "Conversion percent", report.pipeline.total ? Math.round((report.pipeline.won / report.pipeline.total) * 1000) / 10 : 0);
  add("Pipeline", "Average quote turnaround hours", report.pipeline.averageQuoteTurnaroundHours ?? "Unavailable");
  for (const item of report.pipeline.byStage) add("Pipeline by stage", "Enquiries", item.count, item.label);
  for (const item of report.pipeline.bySource) add("Pipeline by source", "Enquiries", item.count, item.label);
  for (const item of report.pipeline.byAssignee) add("Pipeline by staff", "Enquiries", item.count, item.label);
  add("Workload", "Open tasks", report.workload.openTasks);
  add("Workload", "Overdue tasks", report.workload.overdueTasks);
  for (const item of report.departures) add("Departure", `${item.bookingNumber} · ${item.destination}`, item.start, item.owner);
  for (const item of report.finance || []) {
    for (const [metric, value] of Object.entries(item)) if (metric !== "currency") add("Finance", metric, Number(value) / 100, "", item.currency);
  }
  return rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === "string" ? safeCell(value) : value])));
}

export function reportCsv(report: any) {
  const rows = reportRows(report);
  const headers = Object.keys(rows[0] || { Section: "" });
  const quote = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [headers.map(quote).join(","), ...rows.map((row) => headers.map((header) => quote(row[header])).join(","))].join("\r\n");
}

export async function reportXlsx(report: any) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "EarlyBird Travel CRM";
  workbook.created = new Date(report.generatedAt);
  const sheet = workbook.addWorksheet("CRM report", { views: [{ state: "frozen", ySplit: 1 }] });
  const rows = reportRows(report);
  const headers = Object.keys(rows[0] || { Section: "" });
  sheet.columns = headers.map((header) => ({ header, key: header, width: header === "Metric" ? 34 : 22 }));
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12637D" } };
  sheet.autoFilter = { from: "A1", to: `${String.fromCharCode(64 + headers.length)}1` };
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
