import type { Actor } from "@/lib/domain";
import { transact, notify } from "./crm";
import { collection } from "./db";
import { processDueReminders } from "./reminder-batches";

const openStatuses = ["To do", "In progress", "Waiting"];

export async function reminders() {
  const cutoff = new Date().toISOString();
  const count = await processDueReminders("tasks", "dueAt", cutoff, { status: { $in: openStatuses } }, candidate =>
    transact(async session => {
      const task = await (await collection("tasks")).findOne({
        _id: candidate._id, org: candidate.org, version: candidate.version,
        status: { $in: openStatuses }, dueAt: { $gt: "", $lte: cutoff },
      }, { session, projection: { org: 1, version: 1, dueAt: 1, assigneeId: 1, enquiryId: 1 } });
      if (!task?.assigneeId) return false;
      const actor: Actor = { id: "system", authId: "system", org: task.org, name: "System", role: "owner" };
      const target = task.enquiryId || task._id;
      await notify(actor, task.assigneeId, "due:" + task._id + ":" + task.version, "Task is due", target, session);
      const settings = await (await collection("settings")).findOne({ _id: task.org }, { session, projection: { escalateHours: 1 } });
      if (Date.parse(cutoff) - Date.parse(task.dueAt) > (settings?.escalateHours || 24) * 3_600_000) {
        const owners = await (await collection("staff")).find(
          { org: task.org, role: "owner", status: "active" }, { session, projection: { _id: 1 } },
        ).toArray();
        for (const owner of owners)
          await notify(actor, owner._id, "overdue:" + task._id + ":" + task.version + ":" + owner._id, "Overdue task needs attention", target, session);
      }
      return true;
    }),
  );
  await (await collection("jobRuns")).updateOne({ _id: "reminders" }, {
    $set: { org: "system", version: 1, lastSuccess: new Date().toISOString(), processed: count },
  }, { upsert: true });
  return count;
}
