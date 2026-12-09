import { describe, expect, it } from "vitest";
import { historyViews, roomViews, summary } from "./selectors";
import { EMPTY_PROFILE, type Bill, type RentalData, type Stay, type Tenant } from "./types";

const stay = (StayId: string, RoomId: string, extra: Partial<Stay> = {}): Stay => ({
  StayId, RoomId, Room: RoomId, "Due day": 1, "Start month": "2026-10", "End month": "", Status: "Active", Note: "", ...extra,
});
const tenant = (TenantId: string, StayId: string, Person: number): Tenant => ({ TenantId, StayId, RoomId: "", Room: "", Person, Name: TenantId } as Tenant);
const bill = (BillId: string, StayId: string, Month: string, extra: Partial<Bill> = {}): Bill => ({
  BillId, StayId, RoomId: "", Room: "", Month, "Entry date": "", Rent: 6000, "Meter reading": null, "Previous reading": null,
  Rate: null, "Rent status": "Paid", "Electric status": "N/A", Note: "", ...extra,
});

const data: RentalData = {
  rooms: [
    { RoomId: "R1", Room: "A", "Electric rate": 9, "Due day": 1, Status: "Occupied", Notes: "" },
    { RoomId: "R2", Room: "B", "Electric rate": 8, "Due day": 5, Status: "Occupied", Notes: "" },
    { RoomId: "R3", Room: "C", "Electric rate": 8, "Due day": 5, Status: "Vacant", Notes: "" },
  ],
  stays: [stay("S1", "R1"), stay("S2", "R2")],
  tenants: [tenant("T2", "S1", 2), tenant("T1", "S1", 1), tenant("T3", "S2", 1)],
  bills: [
    bill("B2", "S1", "2026-12", { "Meter reading": 130, "Previous reading": 100, Rate: 9, "Rent status": "Due", "Electric status": "Due" }),
    bill("B1", "S1", "2026-11", { "Meter reading": 100 }),
    bill("B3", "S2", "2026-11", { "Rent status": "Due" }),
  ],
  historyStays: [stay("S8", "R3", { "End month": "2025-06", Status: "History" }), stay("S9", "R3", { "End month": "2026-02", Status: "History" })],
  historyTenants: [],
  historyBills: [bill("B9", "S9", "2026-02")],
  profile: EMPTY_PROFILE,
};

describe("room views", () => {
  const views = roomViews(data, "2026-12");

  it("links each room to its stay, tenants in order, bills oldest first", () => {
    expect(views[0].active?.tenants.map((t) => t.TenantId)).toEqual(["T1", "T2"]);
    expect(views[0].active?.bills.map((b) => b.BillId)).toEqual(["B1", "B2"]);
    expect(views[0].monthBill?.BillId).toBe("B2");
    expect(views[2].active).toBeNull();
  });

  it("adds up what is due: rent 6000 + electricity 270, plus another room's 6000", () => {
    expect(views[0].active?.due).toBe(6270);
    expect(summary(views)).toEqual({ occupied: 2, vacant: 1, totalDue: 12270, monthTotal: 6270, missingBills: 1 });
  });
});

describe("history views", () => {
  it("lists the most recently ended stay first, with its own bills", () => {
    const views = historyViews(data);
    expect(views.map((v) => v.stay.StayId)).toEqual(["S9", "S8"]);
    expect(views[0].bills.map((b) => b.BillId)).toEqual(["B9"]);
  });
});
