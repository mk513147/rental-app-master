import { describe, expect, it } from "vitest";
import { amountDue, amountReceived, paidVersion, withHeld } from "./billing";
import { incomeReport } from "./income";
import { planPayment, totalDue } from "./payments";
import type { Bill, RentalData } from "./types";
import { EMPTY_PROFILE } from "./types";

function bill(extra: Partial<Bill>): Bill {
  return {
    BillId: "B1", StayId: "S1", RoomId: "R1", Room: "Room", Month: "2026-11", "Entry date": "2026-11-01",
    Rent: 6000, "Meter reading": 150, "Previous reading": 100, Rate: 10,
    "Rent status": "Due", "Electric status": "Due", Note: "", ...extra,
  };
}

describe("part payments on a bill", () => {
  it("count toward rent first, then electricity", () => {
    const b = bill({ "Part paid": 4000 });
    expect(amountDue(b)).toBe(2500);
    expect(amountReceived(b)).toEqual({ rent: 4000, electricity: 0, total: 4000 });
    expect(amountReceived(bill({ "Rent status": "Paid", "Part paid": 200 }))).toEqual({ rent: 6000, electricity: 200, total: 6200 });
  });

  it("are ignored once the parts are Paid (an older app may not clear them)", () => {
    const b = bill({ "Rent status": "Paid", "Electric status": "Paid", "Part paid": 4000 });
    expect(amountDue(b)).toBe(0);
    expect(amountReceived(b).total).toBe(6500);
  });

  it("mark each part Paid when the money covers it", () => {
    expect(withHeld(bill({}), 6200)).toMatchObject({ "Rent status": "Paid", "Electric status": "Due", "Part paid": 200 });
    expect(withHeld(bill({}), 6500)).toMatchObject({ "Rent status": "Paid", "Electric status": "Paid", "Part paid": null });
    expect(withHeld(bill({}), 0)).toMatchObject({ "Rent status": "Due", "Electric status": "Due", "Part paid": null });
  });

  it("clear when the bill is marked paid in full", () => {
    expect(paidVersion(bill({ "Part paid": 4000 }))["Part paid"]).toBeNull();
  });
});

describe("planPayment", () => {
  const sep = bill({ BillId: "B1", Month: "2026-09", "Rent status": "Paid" }); // ₹500 electricity unpaid
  const oct = bill({ BillId: "B2", Month: "2026-10" }); // ₹6,500
  const nov = bill({ BillId: "B3", Month: "2026-11" }); // ₹6,500

  it("pays part of the rent and keeps the rest due", () => {
    const plan = planPayment([oct], 4000, "2026-12-05");
    expect(plan.bills).toEqual([{ ...oct, "Part paid": 4000, "Paid on": "2026-12-05" }]);
    expect(plan.lines).toEqual([{ bill: oct, part: "rent", amount: 4000, owed: 6000 }]);
    expect(plan).toMatchObject({ applied: 4000, left: 2500 });
  });

  it("clears the oldest dues first, months later", () => {
    const plan = planPayment([nov, oct, sep], 7500, "2026-12-05");
    expect(plan.lines.map((l) => [l.bill.Month, l.part, l.amount])).toEqual([
      ["2026-09", "electricity", 500],
      ["2026-10", "rent", 6000],
      ["2026-10", "electricity", 500],
      ["2026-11", "rent", 500],
    ]);
    const [s, o, n] = plan.bills;
    expect(s).toMatchObject({ "Electric status": "Paid", "Part paid": null, "Paid on": "2026-12-05" });
    expect(o).toMatchObject({ "Rent status": "Paid", "Electric status": "Paid", "Part paid": null });
    expect(n).toMatchObject({ "Rent status": "Due", "Part paid": 500 });
    expect(plan).toMatchObject({ applied: 7500, left: 6000 });
  });

  it("adds to an earlier part payment", () => {
    const plan = planPayment([bill({ "Part paid": 4000 })], 2500, "2026-12-20");
    expect(plan.bills[0]).toMatchObject({ "Rent status": "Paid", "Electric status": "Paid", "Part paid": null, "Paid on": "2026-12-20" });
    expect(plan.lines.map((l) => [l.part, l.amount, l.owed])).toEqual([["rent", 2000, 2000], ["electricity", 500, 500]]);
    expect(plan.left).toBe(0);
  });

  it("paying everything matches marking the bills received", () => {
    const plan = planPayment([sep, oct], totalDue([sep, oct]), "2026-12-05");
    expect(plan.bills.map(({ "Paid on": _, ...b }) => b)).toEqual([sep, oct].map(paidVersion));
    expect(plan.left).toBe(0);
  });

  it("never puts in more than is owed, and leaves electricity without a reading due", () => {
    const pending = bill({ "Meter reading": null });
    const plan = planPayment([pending], 9000, "2026-12-05");
    expect(plan.applied).toBe(6000);
    expect(plan.bills[0]).toMatchObject({ "Rent status": "Paid", "Electric status": "Due", "Part paid": null });
  });

  it("handles paise without rounding errors", () => {
    const b = bill({ "Meter reading": 100.3, "Previous reading": 100, Rate: 9.5 }); // 2.85
    const plan = planPayment([b], 6002.85, "2026-12-05");
    expect(plan.bills[0]).toMatchObject({ "Rent status": "Paid", "Electric status": "Paid", "Part paid": null });
  });
});

describe("income with part payments", () => {
  it("counts the part received as collected", () => {
    const data = { rooms: [], stays: [], tenants: [], historyStays: [], historyTenants: [], historyBills: [], profile: EMPTY_PROFILE,
      bills: [bill({ Month: "2026-11", "Part paid": 4000 })] } as RentalData;
    expect(incomeReport(data, ["2026-11"]).totals).toEqual({ rent: 4000, electricity: 0, collected: 4000, billed: 6500, due: 2500 });
  });
});
