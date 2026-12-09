import { describe, expect, it } from "vitest";
import { withBill, withBillsPaid, withoutBill } from "./changes";
import { EMPTY_PROFILE, type Bill, type RentalData } from "./types";

const bill = (BillId: string, extra: Partial<Bill> = {}): Bill => ({
  BillId, StayId: "S1", RoomId: "R1", Room: "A", Month: "2026-11", "Entry date": "", Rent: 6000, "Meter reading": 120,
  "Previous reading": 100, Rate: 9, "Rent status": "Due", "Electric status": "Due", Note: "", ...extra,
});
const data: RentalData = {
  rooms: [], tenants: [], historyStays: [], historyTenants: [], historyBills: [], profile: EMPTY_PROFILE,
  stays: [{ StayId: "S1", RoomId: "R1", Room: "A", "Due day": 1, "Start month": "2026-10", "End month": "", Status: "Active", Note: "" }],
  bills: [bill("B1"), bill("B2", { Month: "2026-12", "Meter reading": null })],
};

describe("local guesses", () => {
  it("adds a new bill with a temporary id and the stay's room", () => {
    const next = withBill(data, { StayId: "S1", Month: "2027-01", Rent: 6000, "Rent status": "Due", "Electric status": "Due" });
    expect(next.bills).toHaveLength(3);
    expect(next.bills[2]).toMatchObject({ RoomId: "R1", Room: "A", Month: "2027-01" });
    expect(next.bills[2].BillId).toMatch(/^pending-/);
    expect(data.bills).toHaveLength(2); // the original is untouched
  });

  it("replaces an existing bill in place", () => {
    const next = withBill(data, { ...bill("B1"), Rent: 6500 });
    expect(next.bills.map((b) => b.Rent)).toEqual([6500, 6000]);
  });

  it("marks received exactly like the Sheet will, leaving unread electricity due", () => {
    const next = withBillsPaid(data, data.bills);
    expect(next.bills[0]).toMatchObject({ "Rent status": "Paid", "Electric status": "Paid" });
    expect(next.bills[1]).toMatchObject({ "Rent status": "Paid", "Electric status": "Due" });
  });

  it("removes a bill", () => {
    expect(withoutBill(data, "B1").bills.map((b) => b.BillId)).toEqual(["B2"]);
  });
});
