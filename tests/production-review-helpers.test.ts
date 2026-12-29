import { describe, expect, it } from "vitest";
import { expectedBookingTravellers } from "../src/lib/booking-travellers";
import { registerStatuses, registerStatusValues } from "../src/lib/customer-register";
import { publicErrorMessage } from "../src/lib/public-error";

describe("production review compatibility", () => {
  it("keeps explicit counts and falls back to the accepted package for missing fields", () => {
    expect(expectedBookingTravellers({ expectedTravellers: { adults: 0 },
      agreementSnapshot: { content: { adults: 2, infants: 1, childrenAges: "8" } } }))
      .toEqual({ adults: 0, infants: 1, childrenAges: "8" });
    expect(expectedBookingTravellers({ agreementSnapshot: { content: { adults: 2 } } }).adults).toBe(2);
  });
  it("ignores cancelled people when only the roster is available", () => {
    expect(expectedBookingTravellers({ travellers: [
      { type: "Adult" }, { type: "Adult", cancelled: true }, { type: "Child" },
    ] })).toEqual({ adults: 1, infants: 0, childrenAges: "1 child(ren)" });
  });
  it("groups legacy statuses without losing pending refunds or quotation holds", () => {
    expect(registerStatusValues("Coordination started")).toEqual(["Pending confirmation", "Operations released", "Coordination started"]);
    expect(registerStatusValues("Superseded")).toEqual(["Superseded"]);
    expect(registerStatuses).toContain("Previous version");
    expect(registerStatuses).toContain("Cancellation pending refund");
    expect(registerStatuses).toContain("On hold");
    expect(registerStatusValues("unknown")).toEqual([]);
  });
  it("hides infrastructure details and retains useful business errors", () => {
    expect(publicErrorMessage(new Error("querySrv ENOTFOUND private-cluster.example")))
      .toBe("503: The service is temporarily unavailable. Please try again shortly.");
    const duplicate = Object.assign(new Error("E11000 index org_phone duplicate key private values"), { name: "MongoServerError", code: 11000 });
    expect(publicErrorMessage(duplicate)).toBe("409: This record already exists. Refresh and review existing data.");
    expect(publicErrorMessage(new Error("403: Booking is not assigned to you.")))
      .toBe("403: Booking is not assigned to you.");
  });
});
