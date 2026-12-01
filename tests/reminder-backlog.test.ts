import { afterAll, beforeAll, expect, it } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { Row } from "../src/server/db";

let replica: MongoMemoryReplSet;
let database: typeof import("../src/server/db");
const agency = "reminder-backlog";
const past = "2020-01-01T00:00:00.000Z";
const future = "2099-01-01T00:00:00.000Z";
const ids = Array.from({ length: 501 }, (_, index) => String(index).padStart(4, "0"));
const row = (id: string, fields: object): Row => ({ _id: id, org: agency, version: 1, ...fields });

beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = replica.getUri();
  process.env.MONGODB_DB_NAME = "reminder_backlog_test";
  database = await import("../src/server/db");
  await database.indexes();
}, 60_000);

afterAll(async () => {
  if (database) await (await database.client()).close();
  await replica?.stop();
});

it("reaches past 500 task, booking and refund reminders and preserves existing work when rerun", async () => {
  const { reminders } = await import("../src/server/reminders");
  const { bookingReminders } = await import("../src/server/bookings");
  const { settlementReminders } = await import("../src/server/settlements");
  const staff = await database.collection("staff");
  const bookings = await database.collection("bookings");
  const tasks = await database.collection("tasks");
  const entries = await database.collection("settlementEntries");
  const notifications = await database.collection("notifications");
  await staff.insertOne(row("owner", { status: "active", role: "owner", email: "owner@example.test" }));
  await tasks.insertMany([
    ...ids.map(id => row("task:" + id, { status: "To do", dueAt: past, assigneeId: "sales" })),
    row("task:undated", { status: "To do", dueAt: "", assigneeId: "sales" }),
    row("task:future", { status: "To do", dueAt: future, assigneeId: "sales" }),
  ]);
  await bookings.insertMany(ids.map(id => row("booking:" + id, {
    bookingNumber: "BOOKING-" + id, quoteId: "quote:" + id, ownerId: "owner", salesAssigneeId: "sales",
    status: "Ready for coordination", outstandingMinor: 10_000, requiredAdvanceMinor: 1_000,
    advanceDueAt: past, balanceDueAt: past, totalMinor: 10_000,
  })));
  await entries.insertMany(ids.map(id => row("refund:" + id, {
    bookingId: "booking:" + id, kind: "Refund approved", status: "Posted", amountMinor: 100,
    referenceKey: "refund:" + id, dueAt: past,
  })));

  const finishBacklog = async (run: () => Promise<number>, key: string) => {
    for (let attempt = 0; attempt < 10; attempt++) {
      await run();
      if (await notifications.findOne({ _id: key })) return;
    }
    throw new Error("The reminder backlog did not reach " + key);
  };
  await finishBacklog(reminders, "due:task:0500:1");
  await finishBacklog(bookingReminders, "booking:money-due:booking:0500");
  await finishBacklog(settlementReminders, "settlement-overdue:refund:0500");
  expect(await notifications.findOne({ _id: "due:task:0500:1" })).not.toBeNull();
  expect(await notifications.findOne({ _id: "booking:money-due:booking:0500" })).not.toBeNull();
  expect(await notifications.findOne({ _id: "settlement-overdue:refund:0500" })).not.toBeNull();
  expect(await notifications.findOne({ _id: "due:task:undated:1" })).toBeNull();
  expect(await notifications.findOne({ _id: "due:task:future:1" })).toBeNull();
  expect(await notifications.countDocuments({ org: agency })).toBe(501 * 4);

  const lastTask = "booking:money-due:booking:0500";
  await tasks.updateOne({ _id: lastTask }, { $set: { status: "Done" } });
  const taskBefore = await tasks.findOne({ _id: lastTask });
  await bookingReminders();
  await settlementReminders();
  expect(await tasks.findOne({ _id: lastTask })).toEqual(taskBefore);
  expect(await notifications.countDocuments({ org: agency })).toBe(501 * 4);
}, 90_000);

it("resumes a time-limited scan after a failed record and retries that record on the next sweep", async () => {
  const { processDueReminders } = await import("../src/server/reminder-batches");
  const work = await database.collection("testReminderWork");
  await work.insertMany(["first", "second", "third"].map(id => row(id, { dueAt: past })));
  const visits: string[] = [];
  const process = async (candidate: Row) => {
    visits.push(candidate._id);
    if (visits.length === 1) throw new Error("simulated delivery failure");
    return true;
  };
  const run = (budgetMs: number) => processDueReminders("testReminderWork", "dueAt", future, {}, process, budgetMs);
  await expect(run(0)).rejects.toThrow("simulated delivery failure");
  expect(visits).toEqual(["first"]);
  await expect(run(0)).resolves.toBe(1);
  expect(visits).toEqual(["first", "second"]);
  await expect(run(1_000)).resolves.toBe(1);
  expect(visits).toEqual(["first", "second", "third"]);
  await expect(run(0)).resolves.toBe(1);
  expect(visits.at(-1)).toBe("first");
});

it("prevents overlapping scheduler runs from rewinding a newer checkpoint", async () => {
  const { processDueReminders } = await import("../src/server/reminder-batches");
  const work = await database.collection("testReminderRace");
  await work.insertMany(["first", "second", "third"].map(id => row(id, { dueAt: past })));
  let started = () => {};
  let release = () => {};
  const firstStarted = new Promise<void>(resolve => { started = resolve; });
  const resume = new Promise<void>(resolve => { release = resolve; });
  const run = (process: (candidate: Row) => Promise<boolean>) =>
    processDueReminders("testReminderRace", "dueAt", future, {}, process, 0);
  const slow = run(async candidate => {
    expect(candidate._id).toBe("first");
    started();
    await resume;
    return true;
  });
  await firstStarted;
  const visits: string[] = [];
  const visit = async (candidate: Row) => { visits.push(candidate._id); return true; };
  try {
    await run(visit);
    await run(visit);
  } finally {
    release();
    await slow;
  }
  await run(visit);
  expect(visits).toEqual(["first", "second", "third"]);
});
