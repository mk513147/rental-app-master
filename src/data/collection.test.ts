import { describe, expect, it } from "vitest";
import { whatsappHref, whatsappNumber } from "../lib/contact";
import { collection, daysLate, dueDate } from "./collection";
import { EMPTY_PROFILE, type Bill, type RentalData, type Stay } from "./types";

const stay = (StayId: string, RoomId: string, dueDay: number): Stay => ({
  StayId, RoomId, Room: RoomId, "Due day": dueDay, "Start month": "2026-10", "End month": "", Status: "Active", Note: "",
});
const bill = (BillId: string, StayId: string, Month: string, extra: Partial<Bill> = {}): Bill => ({
  BillId, StayId, RoomId: "", Room: "", Month, "Entry date": "", Rent: 6000, "Meter reading": null, "Previous reading": null,
  Rate: null, "Rent status": "Paid", "Electric status": "N/A", Note: "", ...extra,
});
const room = (RoomId: string) => ({ RoomId, Room: RoomId, "Electric rate": 9, "Due day": 5, Status: "Occupied" as const, Notes: "" });

const data: RentalData = {
  rooms: [room("R1"), room("R2"), room("R3"), room("R4"), room("R5"), room("R6")],
  stays: [stay("S1", "R1", 2), stay("S2", "R2", 10), stay("S3", "R3", 1), stay("S4", "R4", 1), stay("S6", "R6", 10)],
  tenants: [],
  bills: [
    // R1: Nov rent still due, Dec fully due (rent 6000 + 30 units x 9)
    bill("B1", "S1", "2026-11", { "Rent status": "Due" }),
    bill("B2", "S1", "2026-12", { "Meter reading": 130, "Previous reading": 100, Rate: 9, "Rent status": "Due", "Electric status": "Due" }),
    // R2: Dec rent paid, electricity due
    bill("B3", "S2", "2026-12", { "Meter reading": 20, "Previous reading": 10, Rate: 9, "Electric status": "Due" }),
    // R3: Dec all paid
    bill("B4", "S3", "2026-12", { "Meter reading": 20, "Previous reading": 10, Rate: 8, "Electric status": "Paid" }),
    // R4: no Dec bill yet, nothing due
    bill("B5", "S4", "2026-11"),
    // R6: Dec rent paid, electricity Due but the meter reading isn't entered yet
    bill("B6", "S6", "2026-12", { "Previous reading": 50, Rate: 9, "Electric status": "Due" }),
  ],
  historyStays: [], historyTenants: [], historyBills: [], profile: EMPTY_PROFILE,
};

describe("collection for Dec 2026, seen on 7 Dec", () => {
  const c = collection(data, "2026-12", new Date(2026, 11, 7));

  it("splits rooms into owes / needs a bill / paid / empty", () => {
    expect(c.owes.map((o) => o.view.room.RoomId)).toEqual(["R1", "R2"]);
    expect(c.needsBill.map((v) => v.room.RoomId)).toEqual(["R4"]);
    expect(c.paid.map((v) => v.room.RoomId)).toEqual(["R3"]);
    expect(c.vacant.map((v) => v.room.RoomId)).toEqual(["R5"]);
  });

  it("collects only rent when the meter isn't read, and never calls that room paid", () => {
    expect(c.owes.map((o) => o.view.room.RoomId)).not.toContain("R6");
    expect(c.paid.map((v) => v.room.RoomId)).not.toContain("R6");
  });

  it("adds up the month and what is still pending across months", () => {
    // expected: R1 6270 + R2 6090 + R3 6080 + R6 6000; collected: R2 rent 6000 + R3 6080 + R6 rent 6000
    expect(c.expected).toBe(24440);
    expect(c.collected).toBe(18080);
    expect(c.pending).toBe(6000 + 6270 + 90);
    expect(c.collected).toBeLessThanOrEqual(c.expected);
  });

  it("counts lateness from the oldest due month", () => {
    const r1 = c.owes[0];
    expect(r1.oldestMonth).toBe("2026-11");
    expect(r1.daysLate).toBe(35); // due 2 Nov, today 7 Dec
    expect(c.owes[1].daysLate).toBe(0); // due 10 Dec, not late yet
  });
});

describe("due dates", () => {
  it("clamps a due day past the month's end", () => {
    expect(dueDate("2026-02", 31).getDate()).toBe(28);
    expect(daysLate("2026-12", 5, new Date(2026, 11, 5, 23, 0))).toBe(0);
    expect(daysLate("2026-12", 5, new Date(2026, 11, 6, 1, 0))).toBe(1);
  });
});

describe("contact links", () => {
  it("adds India's code to 10-digit numbers and refuses junk", () => {
    expect(whatsappNumber("98765 43210")).toBe("919876543210");
    expect(whatsappNumber("+91 98765-43210")).toBe("919876543210");
    expect(whatsappNumber("12345")).toBeNull();
    expect(whatsappHref("9876543210", "Rent ₹6,000")).toBe("https://wa.me/919876543210?text=Rent%20%E2%82%B96%2C000");
  });
});
