// Runs apps-script/Code.gs against the in-memory spreadsheet used by the dev mock.
process.env.TZ = "Asia/Kolkata"; // the script and the Sheet share one time zone
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { FakeSpreadsheet } from "./fakeSpreadsheet.ts";
import { call as callScript, loadAppsScript, type AppsScript } from "./mockSheetApi.ts";
import { seedMockSheet } from "./mockSeed.ts";

const CODE_PATH = fileURLToPath(new URL("../apps-script/Code.gs", import.meta.url));

let sheet: FakeSpreadsheet;
let script: AppsScript;
const call = (action: string, payload: Record<string, unknown> = {}) => callScript(script, action, payload);
const ok = (action: string, payload: Record<string, unknown> = {}) => {
  const reply = call(action, payload);
  if (!reply.ok) throw new Error(reply.error);
  return reply.data;
};

const room = { Room: "Room A", "Electric rate": 9, "Due day": 5, Status: "Vacant", Notes: "" };
const bill = (extra: Record<string, unknown>) => ({
  StayId: "S1", Month: "2026-11", Rent: 6000, "Meter reading": 100, "Previous reading": null, Rate: null,
  "Rent status": "Paid", "Electric status": "N/A", Note: "", ...extra,
});

function startRoomA() {
  ok("saveRoom", { room });
  return ok("startStay", { stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-11" }, tenants: [{ Name: "Tenant A", Phone: "0987654321", Aadhaar: "1234 5678 9012" }, { Name: "  " }] });
}

beforeEach(() => {
  sheet = new FakeSpreadsheet();
  script = loadAppsScript(CODE_PATH, sheet);
});

describe("access key", () => {
  it("refuses a wrong or missing key", () => {
    expect(callScript(script, "load", {}, "nope")).toMatchObject({ ok: false, code: "wrong_key" });
    expect(JSON.parse(script.doPost({ postData: { contents: '{"action":"load"}' } }).text).ok).toBe(false);
  });

  it("refuses everything until a key is set up", () => {
    const fresh = loadAppsScript(CODE_PATH, new FakeSpreadsheet(), null);
    expect(callScript(fresh, "load")).toMatchObject({ ok: false });
  });
});

describe("rooms, stays and bills", () => {
  it("creates tabs on first use and loads empty data", () => {
    expect(ok("load")).toEqual({ rooms: [], stays: [], tenants: [], bills: [], historyStays: [], historyTenants: [], historyBills: [] });
  });

  it("starts a stay, skips blank tenant rows and keeps phone/Aadhaar as text", () => {
    const data = startRoomA();
    expect(data.rooms[0]).toMatchObject({ RoomId: "R1", Status: "Occupied" });
    expect(data.stays[0]).toMatchObject({ StayId: "S1", RoomId: "R1", Room: "Room A", "Start month": "2026-11", Status: "Active" });
    expect(data.tenants).toHaveLength(1);
    expect(data.tenants[0]).toMatchObject({ TenantId: "T1", Person: 1, Phone: "0987654321", Aadhaar: "1234 5678 9012" });
  });

  it("won't start a second stay in an occupied room", () => {
    startRoomA();
    expect(call("startStay", { stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-12" }, tenants: [{ Name: "X" }] }).ok).toBe(false);
  });

  it("writes bill inputs as values and the derived columns as formulas", () => {
    startRoomA();
    ok("saveBill", { bill: bill({}) });
    const data = ok("saveBill", { bill: bill({ Month: "2026-12", "Meter reading": 130, "Previous reading": 100, Rate: 9, "Electric status": "Due", "Entry date": "2026-12-05" }) });
    expect(data.bills.map((b: { BillId: string }) => b.BillId)).toEqual(["B1", "B2"]);
    expect(data.bills[1]).toMatchObject({ Month: "2026-12", Rent: 6000, "Meter reading": 130, "Previous reading": 100, Rate: 9, "Entry date": "2026-12-05" });
    expect(data.bills[1]).not.toHaveProperty("Total");
    const row = sheet.getSheetByName("Bills")!.cells[2];
    expect(row[9]).toBe('=IF(OR(H3="",I3="",H3=0,H3<I3),"",H3-I3)');
    expect(row[11]).toBe('=IF(OR(J3="",K3=""),"",J3*K3)');
    expect(row[12]).toBe("=G3+N(L3)");
  });

  it("rejects a duplicate month, a bad month and a bad status", () => {
    startRoomA();
    ok("saveBill", { bill: bill({}) });
    expect(call("saveBill", { bill: bill({}) })).toMatchObject({ ok: false, code: "duplicate_month" });
    expect(call("saveBill", { bill: bill({ Month: "2026-13" }) }).ok).toBe(false);
    expect(call("saveBill", { bill: bill({ Month: "2026-10", "Rent status": "Maybe" }) }).ok).toBe(false);
    expect(call("saveBill", { bill: bill({ Month: "2026-10", Rent: -5 }) }).ok).toBe(false);
  });

  it("updates a bill in place and can delete it", () => {
    startRoomA();
    ok("saveBill", { bill: bill({}) });
    const updated = ok("saveBill", { bill: bill({ BillId: "B1", "Rent status": "Due" }) });
    expect(updated.bills).toHaveLength(1);
    expect(updated.bills[0]["Rent status"]).toBe("Due");
    expect(ok("deleteBill", { billId: "B1" }).bills).toEqual([]);
  });

  it("stores formula-looking text literally", () => {
    startRoomA();
    const data = ok("saveTenant", { tenant: { TenantId: "T1", StayId: "S1", Name: "=HYPERLINK(1)" } });
    expect(data.tenants[0].Name).toBe("=HYPERLINK(1)");
  });
});

describe("move to history", () => {
  it("moves the stay, its tenants and bills, and frees the room", () => {
    startRoomA();
    ok("saveBill", { bill: bill({}) });
    ok("saveBill", { bill: bill({ Month: "2026-12", "Meter reading": 120, "Previous reading": 100, Rate: 9, "Electric status": "Paid" }) });
    const data = ok("moveToHistory", { stayId: "S1", endMonth: "2026-12" });
    expect(data.stays).toEqual([]);
    expect(data.tenants).toEqual([]);
    expect(data.bills).toEqual([]);
    expect(data.rooms[0].Status).toBe("Vacant");
    expect(data.historyStays[0]).toMatchObject({ StayId: "S1", Status: "History", "End month": "2026-12" });
    expect(data.historyTenants[0]).toMatchObject({ TenantId: "T1", Name: "Tenant A", Phone: "0987654321" });
    expect(data.historyBills.map((b: { Month: string }) => b.Month)).toEqual(["2026-11", "2026-12"]);
    expect(sheet.getSheetByName("History_Bills")!.cells[2][12]).toBe("=G3+N(L3)");
  });

  it("never reuses an id that already lives in History", () => {
    startRoomA();
    ok("saveBill", { bill: bill({}) });
    ok("moveToHistory", { stayId: "S1", endMonth: "2026-11" });
    const data = ok("startStay", { stay: { RoomId: "R1", "Due day": 3, "Start month": "2026-12" }, tenants: [{ Name: "New" }] });
    expect(data.stays[0].StayId).toBe("S2");
    expect(data.tenants[0].TenantId).toBe("T2");
    expect(ok("saveBill", { bill: bill({ StayId: "S2", Month: "2026-12" }) }).bills[0].BillId).toBe("B2");
  });

  it("refuses to write when someone changed the headers", () => {
    startRoomA();
    sheet.getSheetByName("Bills")!.cells[0][6] = "Rent amount";
    expect(call("load")).toMatchObject({ ok: false, code: "headers_changed" });
  });
});

describe("dev seed", () => {
  it("builds through the script without errors", () => {
    seedMockSheet((action, payload) => call(action, payload));
    const data = ok("load");
    expect(data.rooms).toHaveLength(5);
    expect(data.stays).toHaveLength(4);
    expect(data.historyStays).toHaveLength(1);
  });
});

describe("saveBills", () => {
  it("saves several bills in one call", () => {
    startRoomA();
    ok("saveBill", { bill: bill({ "Rent status": "Due" }) });
    ok("saveBill", { bill: bill({ Month: "2026-12", "Rent status": "Due" }) });
    const data = ok("saveBills", { bills: [bill({ BillId: "B1", "Rent status": "Paid" }), bill({ BillId: "B2", Month: "2026-12", "Rent status": "Paid" })] });
    expect(data.bills.map((b: { "Rent status": string }) => b["Rent status"])).toEqual(["Paid", "Paid"]);
  });

  it("adds a new room without tenants as vacant", () => {
    const data = ok("saveRoom", { room: { Room: "New Room", "Electric rate": 8, "Due day": 5, Notes: "" } });
    expect(data.rooms[0]).toMatchObject({ RoomId: "R1", Room: "New Room", Status: "Vacant" });
  });
});

describe("changing a room's rate", () => {
  it("updates bills whose electricity is due, never paid ones", () => {
    startRoomA();
    ok("saveBill", { bill: bill({ Month: "2026-11", Rate: 9, "Previous reading": 90, "Electric status": "Paid" }) });
    ok("saveBill", { bill: bill({ Month: "2026-12", Rate: 9, "Meter reading": 110, "Previous reading": 100, "Electric status": "Due" }) });
    ok("saveBill", { bill: bill({ Month: "2027-01", Rate: 9, "Meter reading": null, "Previous reading": 110, "Electric status": "Due" }) });
    const data = ok("saveRoom", { room: { ...room, RoomId: "R1", Status: "Occupied", "Electric rate": 10 } });
    expect(data.bills.map((b: { Rate: number }) => b.Rate)).toEqual([9, 10, 10]);
    // Only the Rate cells change: the charge formula stays, so the Sheet shows units × new rate.
    expect(sheet.getSheetByName("Bills")!.getRange(3, 12, 1, 1).getValues()[0][0]).toBe('=IF(OR(J3="",K3=""),"",J3*K3)');
  });

  it("leaves bills alone when only the name changes", () => {
    startRoomA();
    ok("saveBill", { bill: bill({ Month: "2026-12", Rate: 7, "Previous reading": 90, "Electric status": "Due" }) });
    const data = ok("saveRoom", { room: { ...room, RoomId: "R1", Status: "Occupied", Room: "Renamed" } });
    expect(data.bills[0].Rate).toBe(7);
  });
});
