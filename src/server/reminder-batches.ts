import type { Filter } from "mongodb";
import { collection, type Row } from "./db";

const BATCH_SIZE = 100;
const WORK_BUDGET_MS = 8_000;

/** Resume at the last finished page if a scheduled run runs out of time. */
export async function processDueReminders(
  name: string, field: string, cutoff: string, filter: Filter<Row>,
  process: (row: Row) => Promise<boolean>,
  budgetMs = WORK_BUDGET_MS,
) {
  const deadline = Date.now() + budgetMs;
  const rows = await collection(name);
  const checkpoints = await collection("jobRuns");
  const checkpointId = "reminder-scan:" + name + ":" + field;
  const startingPoint = await checkpoints.findOneAndUpdate(
    { _id: checkpointId },
    { $setOnInsert: { org: "system", version: 1, dueAt: "", cursorId: "" } },
    { upsert: true, returnDocument: "after" },
  );
  if (!startingPoint) throw new Error("Could not open reminder checkpoint.");
  let { dueAt, cursorId, version } = startingPoint;
  const due = { ...filter, [field]: { $gt: "", $lte: cutoff } };
  let count = 0;
  let firstError: unknown;
  let failed = false;
  for (;;) {
    const after = cursorId ? { $or: [
      { [field]: { $gt: dueAt } },
      { [field]: dueAt, _id: { $gt: cursorId } },
    ] } : {};
    const batch: Row[] = await rows.find({ $and: [due, after] })
      .project<Row>({ [field]: 1, version: 1, org: 1, bookingId: 1 })
      .sort({ [field]: 1, _id: 1 }).limit(BATCH_SIZE).toArray();
    let visited = 0;
    for (const row of batch) {
      try {
        if (await process(row)) count++;
      } catch (error) {
        // Keep later rows moving. Retry the failed row on the next sweep
        // and report the run failure so the scheduler can record it.
        if (!failed) firstError = error;
        failed = true;
      }
      visited++;
      if (Date.now() >= deadline) break;
    }
    const finished = visited === batch.length && batch.length < BATCH_SIZE;
    const last = batch[visited - 1];
    const next = { dueAt: finished ? "" : last[field], cursorId: finished ? "" : last._id };
    const result = await checkpoints.updateOne({ _id: checkpointId, version }, {
      $set: next, $inc: { version: 1 },
    });
    if (finished || !result.matchedCount || Date.now() >= deadline) break;
    ({ dueAt, cursorId } = next);
    version++;
  }
  if (failed) throw firstError;
  return count;
}
