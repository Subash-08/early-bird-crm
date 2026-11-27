import { z } from "zod";
import type { Document } from "mongodb";
import { enquiryMembership, sources, stages, type Actor } from "@/lib/domain";
import { collection } from "./db";

const date = z.union([z.literal(""), z.iso.date()]);
const schema = z.object({
  query: z.string().trim().max(100).default(""),
  status: z.union([z.literal(""), z.enum(stages), z.literal("Needs review")]).default(""),
  source: z.union([z.literal(""), z.enum(sources)]).default(""),
  assigneeId: z.string().trim().max(160).default(""),
  from: date.default(""), to: date.default(""),
});

export async function enquiryListStages(actor: Actor, input: unknown): Promise<Document[]> {
  if (actor.role === "operations") throw new Error("403: Enquiries are available to the Owner and Sales.");
  const f = schema.parse(input);
  if (f.from && f.to && f.from > f.to) throw new Error("Start date must be on or before the end date.");
  if (actor.role !== "owner" && f.assigneeId) throw new Error("403: Only the Owner can filter by lead.");
  const pipeline: Document[] = [{ $match: {
    org: actor.org,
    ...(actor.role === "owner" ? {} : enquiryMembership(actor.id)),
    ...(f.status === "Needs review" ? { reviewNeeded: true } : f.status ? { stage: f.status } : {}),
    ...(f.source ? { source: f.source } : {}),
    ...(f.assigneeId ? { assigneeId: f.assigneeId } : {}),
    ...(f.from || f.to ? { updatedAt: {
      ...(f.from ? { $gte: new Date(f.from + "T00:00:00+05:30").toISOString() } : {}),
      ...(f.to ? { $lte: new Date(f.to + "T23:59:59.999+05:30").toISOString() } : {}),
    } } : {}),
  } }];
  if (f.query) {
    const regex = new RegExp(f.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    pipeline.push(
      { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "searchCustomer",
        pipeline: [{ $match: { org: actor.org } }, { $project: { name: 1, phone: 1, email: 1 } }] } },
      { $match: { $or: [
        { destination: regex }, { source: regex }, { stage: regex },
        { "searchCustomer.name": regex }, { "searchCustomer.phone": regex }, { "searchCustomer.email": regex },
      ] } },
      { $unset: "searchCustomer" },
    );
  }
  return pipeline;
}

export async function enquiryList(actor: Actor, input: unknown, page: number, pageSize: number) {
  const pipeline = await enquiryListStages(actor, input);
  const [result] = await (await collection("enquiries")).aggregate<{ rows: Document[]; count: { total: number }[] }>([
    ...pipeline,
    { $facet: {
      count: [{ $count: "total" }],
      rows: [{ $sort: { updatedAt: -1, _id: -1 } }, { $skip: (page - 1) * pageSize }, { $limit: pageSize }],
    } },
  ], { allowDiskUse: true }).toArray();
  return { rows: result?.rows || [], total: result?.count[0]?.total || 0 };
}
