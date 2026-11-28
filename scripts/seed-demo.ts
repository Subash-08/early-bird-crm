import { replaceDemoScenarioMatrix } from "./demo-scenario-matrix";
import { seedHeldPackage } from "./demo-held-package";
import { client, collection, indexes, org } from "../src/server/db";
import { seedBookedPackage } from "./demo-booked-package";
import { resetDemoQuotations } from "./reset-demo-quotations";
import { demoPackages } from "./demo-packages";

const iso = (offsetDays = 0, hour = 10) => {
  const value = new Date();
  value.setDate(value.getDate() + offsetDays);
  value.setHours(hour, 0, 0, 0);
  return value.toISOString();
};

const fixtures = [
  ["ananya", "Ananya & Karthik", "+919900000101", "ananya.demo@example.test", "Munnar and Alleppey", "New", 1],
  ["rahul", "Rahul Menon", "+919900000102", "rahul.demo@example.test", "Ooty and Coonoor", "Contacting", 2],
  ["meera", "Meera Krishnan", "+919900000103", "meera.demo@example.test", "Goa", "Gathering details", 3],
  ["arjun", "Arjun & Nila", "+919900000104", "arjun.demo@example.test", "Kodaikanal", "On hold", 10],
  ["farah", "Farah Khan", "+919900000105", "farah.demo@example.test", "Jaipur and Udaipur", "Gathering details", 5],
  ["dev", "Dev Patel", "+919900000106", "dev.demo@example.test", "Manali and Shimla", "New", 6],
  ["sneha", "Sneha Iyer", "+919900000107", "sneha.demo@example.test", "Andaman", "Contacting", 7],
  ["vikram", "Vikram Rao", "+919900000108", "vikram.demo@example.test", "Coorg", "Lost", 14],
  ["aditi", "Aditi Sharma", "+919900000109", "aditi.demo@example.test", "Wayanad", "New", 2],
  ["naveen", "Naveen Kumar", "+919900000110", "naveen.demo@example.test", "Rameswaram", "Contacting", 3],
  ["pooja", "Pooja & Arun", "+919900000111", "pooja.demo@example.test", "Mysuru", "Gathering details", 4],
  ["imran", "Imran Ali", "+919900000112", "imran.demo@example.test", "Hyderabad", "New", 5],
  ["kavya", "Kavya Nair", "+919900000113", "kavya.demo@example.test", "Thekkady", "Contacting", 6],
  ["rohit", "Rohit Gupta", "+919900000114", "rohit.demo@example.test", "Pondicherry", "On hold", 8],
  ["lakshmi", "Lakshmi & Hari", "+919900000115", "lakshmi.demo@example.test", "Madurai", "Gathering details", 9],
  ["neha", "Neha Singh", "+919900000116", "neha.demo@example.test", "Kashmir", "New", 10],
  ["sanjay", "Sanjay Das", "+919900000117", "sanjay.demo@example.test", "Darjeeling", "Contacting", 11],
  ["tanya", "Tanya Roy", "+919900000118", "tanya.demo@example.test", "Gangtok", "Gathering details", 12],
  ["gokul", "Gokul Raj", "+919900000119", "gokul.demo@example.test", "Yercaud", "New", 13],
  ["divya", "Divya Menon", "+919900000120", "divya.demo@example.test", "Alappuzha", "Contacting", 14],
  ["manoj", "Manoj & Riya", "+919900000121", "manoj.demo@example.test", "Mahabalipuram", "Gathering details", 15],
  ["isha", "Isha Kapoor", "+919900000122", "isha.demo@example.test", "Amritsar", "New", 16],
] as const;

async function seedPackages(agency: string, createdAt: string, replaceBali = false) {
  const templates = await collection("quoteTemplates");
  await templates.bulkWrite(demoPackages.map(({ key, ...template }) => ({
    updateOne: {
      filter: { _id: `demo:package:${key}`, org: agency },
      update: { $setOnInsert: {
        ...template, org: agency, version: 1, active: true, demoSeed: true, createdAt, updatedAt: createdAt,
      } },
      upsert: true,
    },
  })));
  if (replaceBali) {
    const bali = demoPackages.find(template => template.key === "bali");
    if (!bali) throw new Error("Bali demo template is missing.");
    await templates.updateOne({ _id: "demo:package:bali", org: agency, demoSeed: true }, {
      $set: { name: bali.name, destination: bali.destination, content: bali.content, updatedAt: createdAt },
      $inc: { version: 1 },
    });
  }
}

async function main() {
  if (process.env.APP_ENV !== "development" || !process.argv.includes("--confirm-demo")) {
    throw new Error("Demo seed is development-only. Set APP_ENV=development and use the db:seed-demo script.");
  }
  const agency = org();
  if (process.argv.includes("--packages-only")) {
    await seedPackages(agency, new Date().toISOString(), process.argv.includes("--replace-bali-template"));
    console.log(`Seeded ${demoPackages.length} demo package templates.`);
    return;
  }
  await indexes();
  if (!process.argv.includes("--reset-quotations")) await seedPackages(agency, iso(-1));
  const staff = await collection("staff");
  const assignee =
    (await staff.findOne({ org: agency, role: "sales", status: "active" })) ||
    (await staff.findOne({ org: agency, role: "owner", status: "active" }));
  if (!assignee) throw new Error("Activate an Owner or Sales account before adding demo data.");
  if (process.argv.includes("--replace-scenarios")) {
    const owner = await staff.findOne({ org: agency, role: "owner", status: "active" });
    if (!owner) throw new Error("Activate an Owner first.");
    console.log(JSON.stringify(await replaceDemoScenarioMatrix(agency, assignee, owner, message => console.log(message))));
    return;
  }
  if (await (await collection("demoBatches")).findOne({ _id: "scenario-matrix:" + agency, org: agency })) {
    console.log("Expanded demo scenarios already installed. Use --replace-scenarios to reset them.");
    return;
  }
  if (process.argv.includes("--reset-quotations")) {
    const owner = await staff.findOne({ org: agency, role: "owner", status: "active" });
    if (!owner) throw new Error("Activate an Owner before resetting demo quotations.");
    const result = await resetDemoQuotations(agency, assignee, owner);
    console.log(JSON.stringify(result));
    return;
  }

  const customers = await collection("customers");
  const enquiries = await collection("enquiries");
  const tasks = await collection("tasks");
  const notifications = await collection("notifications");
  const createdAt = iso(-1);



  await customers.bulkWrite(
    fixtures.map(([key, name, phone, email]) => ({
      updateOne: {
        filter: { _id: `demo:customer:${key}`, org: agency },
        update: {
          $setOnInsert: {
            org: agency,
            version: 1,
            name,
            phone,
            email,
            language: "English",
            address: "",
            notes: "Fictional record created for manual CRM testing.",
            reviewNeeded: false,
            assigneeId: assignee._id,
            demoSeed: true,
            createdAt,
            updatedAt: createdAt,
          },
        },
        upsert: true,
      },
    })),
  );

  await enquiries.bulkWrite(
    fixtures.map(([key, , , , destination, stage, dueDays], index) => ({
      updateOne: {
        filter: { _id: `demo:enquiry:${key}`, org: agency },
        update: {
          $setOnInsert: {
            org: agency,
            version: 1,
            customerId: `demo:customer:${key}`,
            destination,
            source: index % 2 ? "Phone" : "WhatsApp",
            assigneeId: assignee._id,
            stage,
            createdById: assignee._id,
            collaboratorIds: [],
            firstContactAt: iso(-2),
            dateMode: "Flexible",
            departure: iso(45).slice(0, 10),
            returnDate: iso(50).slice(0, 10),
            travelPreference: "Travel dates can move by two days",
            adults: 2,
            childrenAges: "",
            infants: 0,
            budget: "75000",
            budgetBasis: "Total",
            services: "Hotel, private car and sightseeing",
            serviceResponsibility: "Agency arranged hotel and car",
            hotelPreference: "Comfortable 3 or 4 star stay",
            rooms: "1 double room",
            pickup: "To be confirmed",
            dropoff: "To be confirmed",
            specialRequirements: "",
            notes: "Fictional enquiry for testing. Do not contact.",
            reason: stage === "Lost" ? "Demo: customer postponed travel" : stage === "On hold" ? "Demo: waiting for preferred dates" : "",
            nextAction: stage === "Lost" ? "" : "Call and confirm travel preferences",
            nextFollowUp: stage === "Lost" ? "" : iso(dueDays, 11),
            contactOutcome: stage === "New" ? "Not contacted" : "Connected",
            reviewNeeded: false,
            acknowledgedAt: stage === "New" ? "" : iso(-1),
            demoSeed: true,
            createdAt,
            updatedAt: createdAt,
          },
        },
        upsert: true,
      },
    })),
  );

  await tasks.bulkWrite(
    fixtures
      .filter(([, , , , , stage]) => stage !== "Lost")
      .map(([key, name, , , , , dueDays]) => ({
        updateOne: {
          filter: { _id: `demo:task:${key}`, org: agency },
          update: {
            $setOnInsert: {
              org: agency,
              version: 1,
              assigneeId: assignee._id,
              enquiryId: `demo:enquiry:${key}`,
              customerId: `demo:customer:${key}`,
              title: `Follow up with ${name}`,
              dueAt: iso(dueDays, 11),
              status: "To do",
              demoSeed: true,
              createdAt,
              updatedAt: createdAt,
            },
          },
          upsert: true,
        },
      })),
  );

  await notifications.updateOne(
    { _id: "demo:notification:welcome", org: agency },
    {
      $setOnInsert: {
        org: agency,
        version: 1,
        recipient: assignee._id,
        title: "Demo enquiries are ready for testing",
        recordId: "demo:enquiry:ananya",
        read: false,
        demoSeed: true,
        createdAt,
      },
    },
    { upsert: true },
  );

  const owner = await staff.findOne({ org: agency, role: "owner", status: "active" });
  if (owner) {
    await seedBookedPackage(agency, assignee, owner);
    await seedHeldPackage(agency, assignee, owner);
  }
  console.log(owner ? "Kerala return trip (demo): revised package, draft invoice and two sample payments." : "Activate an Owner to include the booked package demo.");
  console.log(`Demo data ready for ${assignee.name}: ${fixtures.length} customers, ${fixtures.length} enquiries and ${fixtures.length - 1} tasks.`);
  console.log("The script is idempotent and never overwrites an existing demo record.");
  console.log(`Package templates ready: ${demoPackages.length}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await (await client()).close();
    } catch {}
  });
