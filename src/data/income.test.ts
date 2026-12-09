import { describe, expect, it } from "vitest";
import { incomeReport, periodMonths, periodYearOf } from "./income";
import { EMPTY_PROFILE, type Bill, type RentalData } from "./types";

const bill = (extra: Partial<Bill>): Bill => ({
  BillId: "B", StayId: "S1", RoomId: "R1", Room: "Room A", Month: "2026-04", "Entry date": "", Rent: 5000, "Meter reading": 130,
  "Previous reading": 100, Rate: 10, "Rent status": "Paid", "Electric status": "Paid", Note: "", ...extra,
});

const data = (bills: Bill[], historyBills: Bill[] = []): RentalData => ({
  rooms: [{ RoomId: "R1", Room: "Room A (renamed)", "Electric rate": 10, "Due day": 5, Status: "Occupied", Notes: "" }],
  stays: [], tenants: [], bills, historyStays: [], historyTenants: [], historyBills, profile: EMPTY_PROFILE,
});

describe("income periods", () => {
  it("lists a calendar year and a financial year", () => {
    expect(periodMonths(2026, false)[0]).toBe("2026-01");
    expect(periodMonths(2026, false)[11]).toBe("2026-12");
    expect(periodMonths(2026, true)[0]).toBe("2026-04");
    expect(periodMonths(2026, true)[11]).toBe("2027-03");
  });

  it("finds the period a month belongs to", () => {
    expect(periodYearOf("2027-02", true)).toBe(2026);
    expect(periodYearOf("2027-04", true)).toBe(2027);
    expect(periodYearOf("2027-02", false)).toBe(2027);
  });
});

describe("incomeReport", () => {
  it("adds up paid rent and electricity by month and room, past tenants included", () => {
    const report = incomeReport(data(
      [bill({ Month: "2026-05", "Electric status": "Due" }), bill({ Month: "2025-12" })],
      [bill({ Month: "2026-04", RoomId: "R9", Room: "Old Room" })],
    ), periodMonths(2026, true));
    expect(report.totals).toEqual({ rent: 10000, electricity: 300, collected: 10300, billed: 10600, due: 300 });
    expect(report.months[0]).toMatchObject({ month: "2026-04", collected: 5300 });
    expect(report.months[1]).toMatchObject({ month: "2026-05", rent: 5000, electricity: 0, due: 300 });
    expect(report.rooms.map((r) => [r.room, r.collected])).toEqual([["Old Room", 5300], ["Room A (renamed)", 5000]]);
    expect(report.average).toBe(5150);
  });

  it("is empty for a period without bills", () => {
    const report = incomeReport(data([bill({ Month: "2024-01" })]), periodMonths(2026, false));
    expect(report.totals.collected).toBe(0);
    expect(report.rooms).toEqual([]);
    expect(report.average).toBe(0);
  });
});
