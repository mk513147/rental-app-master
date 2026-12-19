// The Sheet's rules, run against the in-memory spreadsheet. After every change the test also
// reads the sheet back from scratch and checks it matches what the Book returned, so the
// ops sent to Google always leave the sheet exactly as the app thinks it is.
import { beforeEach, describe, expect, it } from "vitest";
import type { RentalData } from "../data/types";
import type { Action } from "./actions";
import { seedDemo } from "./devSeed";
import { Book, EngineError, INVITE_SECRET_KEY } from "./engine";
import { MemorySheet } from "./memorySheet";

let sheet: MemorySheet;

function call(action: Action, { user = "Tester", canWrite = true } = {}): { ok: true; data: RentalData } | { ok: false; code: string } {
  try {
    const book = new Book(sheet.snapshot(), user, canWrite);
    book.run(action);
    const data = book.load();
    sheet.apply(book.ops);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof EngineError) return { ok: false, code: err.code };
    throw err;
  }
}

const ok = (action: Action, options?: { user?: string }) => {
  const reply = call(action, options);
  if (!reply.ok) throw new Error(reply.code);
  expect(new Book(sheet.snapshot(), "x", false).load()).toEqual(reply.data);
  return reply.data;
};
const code = (action: Action) => {
  const reply = call(action);
  return reply.ok ? "ok" : reply.code;
};

const room = { Room: "Room A", "Electric rate": 9, "Due day": 5, Status: "Vacant" as const, Notes: "" };
const bill = (extra: Record<string, unknown>) => ({
  StayId: "S1", Month: "2026-11", Rent: 6000, "Meter reading": 100, "Previous reading": null, Rate: null,
  "Rent status": "Paid" as const, "Electric status": "N/A" as const, Note: "", ...extra,
});

function startRoomA() {
  ok({ action: "saveRoom", room });
  return ok({
    action: "startStay", stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-11" },
    tenants: [{ Name: "Tenant A", Phone: "0987654321", Aadhaar: "1234 5678 9012", "Guardian name": "Uncle A", "Guardian phone": "9000000001" }, { Name: "  " }],
  });
}

beforeEach(() => {
  sheet = new MemorySheet();
});

describe("a new or existing spreadsheet", () => {
  it("creates every tab on first use and loads empty data", () => {
    const data = ok({ action: "load" });
    expect(data).toMatchObject({ rooms: [], stays: [], tenants: [], bills: [], historyStays: [], historyTenants: [], historyBills: [] });
    expect(sheet.cells("rooms")[0]).toEqual(["RoomId", "Room", "Electric rate", "Due day", "Status", "Notes", "Updated by", "Updated at", "Building"]);
    expect(sheet.cells("settings")[0]).toEqual(["Key", "Value", "Updated by", "Updated at"]);
  });

  it("never writes for a viewer, not even missing tabs", () => {
    const reply = call({ action: "load" }, { canWrite: false });
    expect(reply.ok).toBe(true);
    expect(sheet.tabs).toEqual({});
    ok({ action: "load" });
    expect(call({ action: "saveRoom", room }, { canWrite: false })).toEqual({ ok: false, code: "not_allowed" });
  });

  it("refuses to work when someone changed the headers", () => {
    startRoomA();
    sheet.cells("bills")[0][6] = "Rent amount";
    expect(code({ action: "load" })).toBe("headers_changed");
  });

  it("adds columns from newer versions to an old tab and keeps its rows", () => {
    sheet = new MemorySheet({
      rooms: { sheetId: 1, rowCount: 1000, columnCount: 6, values: [["RoomId", "Room", "Electric rate", "Due day", "Status", "Notes"], ["R1", "Old Room", 9, 5, "Vacant", "keep me"]] },
    });
    const data = ok({ action: "load" });
    expect(data.rooms[0]).toMatchObject({ RoomId: "R1", Room: "Old Room", Notes: "keep me", "Updated by": "", "Updated at": "" });
    expect(sheet.cells("rooms")[0]).toEqual(["RoomId", "Room", "Electric rate", "Due day", "Status", "Notes", "Updated by", "Updated at", "Building"]);
    expect(sheet.tabs.rooms!.columnCount).toBe(9);
    expect(ok({ action: "saveRoom", room: { ...room, RoomId: "R1", Room: "Renamed" } }, { user: "Rahul" }).rooms[0]).toMatchObject({ Room: "Renamed", "Updated by": "Rahul" });
  });

  it("keeps a room's building through edits and stays", () => {
    ok({ action: "saveRoom", room: { ...room, Building: "  Block A " } });
    expect(ok({ action: "saveRoom", room: { ...room, RoomId: "R1", Room: "A-101" } }).rooms[0]).toMatchObject({ Room: "A-101", Building: "Block A" });
    const data = ok({ action: "startStay", stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-11" }, tenants: [{ Name: "Tenant A" }] });
    expect(data.rooms[0]).toMatchObject({ Status: "Occupied", Building: "Block A" });
    expect(ok({ action: "saveRoom", room: { ...room, RoomId: "R1", Room: "A-101", Building: "" } }).rooms[0].Building).toBe("");
  });

  it("adds the guardian columns to a Tenants tab from the old version", () => {
    const oldHeader = ["TenantId", "StayId", "RoomId", "Room", "Person", "Name", "Phone", "Phone 2", "Email", "Aadhaar", "PAN", "Address", "City", "Purpose",
      "College", "Father name", "Father phone", "Father Aadhaar", "Father address", "Mother name", "Mother phone", "Mother Aadhaar", "Mother address", "Updated by", "Updated at"];
    sheet = new MemorySheet({ tenants: { sheetId: 3, rowCount: 1000, columnCount: 26, values: [oldHeader, ["T1", "S1", "R1", "A", 1, "Old Tenant", "9000000000"]] } });
    const data = ok({ action: "load" });
    expect(data.tenants[0]).toMatchObject({ Name: "Old Tenant", "Guardian name": "", "Guardian phone": "" });
    expect(sheet.cells("tenants")[0].slice(-5)).toEqual(["Guardian name", "Guardian relation", "Guardian phone", "Guardian address", "Filled by"]);
  });

  it("reads dates from the Sheet's date serials", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({ "Entry date": "2026-12-05" }) });
    const raw = sheet.cells("bills")[1][5];
    expect(typeof raw).toBe("number");
    expect(ok({ action: "load" }).bills[0]["Entry date"]).toBe("2026-12-05");
  });
});

describe("rooms, stays and bills", () => {
  it("starts a stay, skips blank tenant rows and keeps phone/Aadhaar as text", () => {
    const data = startRoomA();
    expect(data.rooms[0]).toMatchObject({ RoomId: "R1", Status: "Occupied" });
    expect(data.stays[0]).toMatchObject({ StayId: "S1", RoomId: "R1", Room: "Room A", "Start month": "2026-11", Status: "Active" });
    expect(data.tenants).toHaveLength(1);
    expect(data.tenants[0]).toMatchObject({ TenantId: "T1", Person: 1, Phone: "0987654321", Aadhaar: "1234 5678 9012", "Guardian name": "Uncle A" });
    expect(sheet.cells("stays")[1][4]).toBe("2026-11"); // a month stays text, not a date
  });

  it("won't start a second stay in an occupied room", () => {
    startRoomA();
    expect(code({ action: "startStay", stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-12" }, tenants: [{ Name: "X" }] })).toBe("room_occupied");
  });

  it("writes bill inputs as values and the derived columns as formulas", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({}) });
    const data = ok({ action: "saveBill", bill: bill({ Month: "2026-12", "Meter reading": 130, "Previous reading": 100, Rate: 9, "Electric status": "Due", "Entry date": "2026-12-05" }) });
    expect(data.bills.map((b) => b.BillId)).toEqual(["B1", "B2"]);
    expect(data.bills[1]).toMatchObject({ Month: "2026-12", Rent: 6000, "Meter reading": 130, "Previous reading": 100, Rate: 9, "Entry date": "2026-12-05" });
    expect(data.bills[1]).not.toHaveProperty("Total");
    const row = sheet.cells("bills")[2];
    expect(row[9]).toBe('=IF(OR(H3="",I3="",H3=0,H3<I3),"",H3-I3)');
    expect(row[11]).toBe('=IF(OR(J3="",K3=""),"",J3*K3)');
    expect(row[12]).toBe("=G3+N(L3)");
  });

  it("rejects a duplicate month, a bad month, a bad status and a negative rent", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({}) });
    expect(code({ action: "saveBill", bill: bill({}) })).toBe("duplicate_month");
    expect(code({ action: "saveBill", bill: bill({ Month: "2026-13" }) })).toBe("invalid_month");
    expect(code({ action: "saveBill", bill: bill({ Month: "2026-10", "Rent status": "Maybe" as never }) })).toBe("invalid_status");
    expect(code({ action: "saveBill", bill: bill({ Month: "2026-10", Rent: -5 }) })).toBe("invalid_number");
  });

  it("updates a bill in place and can delete it", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({}) });
    const updated = ok({ action: "saveBill", bill: bill({ BillId: "B1", "Rent status": "Due" }) });
    expect(updated.bills).toHaveLength(1);
    expect(updated.bills[0]["Rent status"]).toBe("Due");
    expect(ok({ action: "deleteBill", billId: "B1" }).bills).toEqual([]);
  });

  it("stores formula-looking text literally", () => {
    startRoomA();
    const data = ok({ action: "saveTenant", tenant: { TenantId: "T1", StayId: "S1", Name: "=HYPERLINK(1)" } });
    expect(data.tenants[0].Name).toBe("=HYPERLINK(1)");
  });

  it("adds a person filled in by the tenant to the current stay", () => {
    startRoomA();
    const data = ok({ action: "saveTenant", tenant: { StayId: "S1", Name: "Tenant B", Phone: "9111111111", "Filled by": "Tenant" } });
    expect(data.tenants[1]).toMatchObject({ TenantId: "T2", Person: 2, RoomId: "R1", Room: "Room A", "Filled by": "Tenant" });
  });

  it("saves several bills in one call", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({ "Rent status": "Due" }) });
    ok({ action: "saveBill", bill: bill({ Month: "2026-12", "Rent status": "Due" }) });
    const data = ok({ action: "saveBills", bills: [bill({ BillId: "B1", "Rent status": "Paid" }), bill({ BillId: "B2", Month: "2026-12", "Rent status": "Paid" })] });
    expect(data.bills.map((b) => b["Rent status"])).toEqual(["Paid", "Paid"]);
  });

  it("adds the part payment columns to an older Bills tab and keeps them on other saves", () => {
    startRoomA();
    const oldHeader = ["BillId", "StayId", "RoomId", "Room", "Month", "Entry date", "Rent", "Meter reading", "Previous reading", "Units", "Rate",
      "Electric charge", "Total", "Rent status", "Electric status", "Note", "Updated by", "Updated at"];
    sheet.tabs.bills = { sheetId: 4, rowCount: 1000, columnCount: 26, values: [oldHeader, ["B1", "S1", "R1", "Room A", "2026-11", "", 6000, 100, null, "", null, "", "", "Due", "N/A", ""]] };
    expect(ok({ action: "load" }).bills[0]).toMatchObject({ BillId: "B1", "Part paid": null, "Paid on": "" });
    expect(sheet.cells("bills")[0].slice(-2)).toEqual(["Part paid", "Paid on"]);

    const data = ok({ action: "saveBill", bill: bill({ BillId: "B1", "Rent status": "Due", "Part paid": 4000, "Paid on": "2026-12-05" }) });
    expect(data.bills[0]).toMatchObject({ "Part paid": 4000, "Paid on": "2026-12-05" });
    // A save that doesn't mention them (an edit from an older app) leaves them as they are.
    expect(ok({ action: "saveBill", bill: bill({ BillId: "B1", "Rent status": "Due", Note: "late" }) }).bills[0]).toMatchObject({ "Part paid": 4000, Note: "late" });
    expect(code({ action: "saveBill", bill: bill({ BillId: "B1", "Part paid": -1 }) })).toBe("invalid_number");
  });

  it("adds a new room without tenants as vacant, and stamps who and when", () => {
    const data = ok({ action: "saveRoom", room: { Room: "New Room", "Electric rate": 8, "Due day": 5, Notes: "" } }, { user: "Priya" });
    expect(data.rooms[0]).toMatchObject({ RoomId: "R1", Room: "New Room", Status: "Vacant", "Updated by": "Priya" });
    expect(data.rooms[0]["Updated at"]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });

  it("grows the tab when rows run past its end", () => {
    sheet = MemorySheet.empty();
    sheet.tabs.rooms!.rowCount = 2;
    ok({ action: "saveRoom", room });
    ok({ action: "saveRoom", room: { ...room, Room: "Room B" } });
    expect(sheet.tabs.rooms!.rowCount).toBe(3);
  });
});

describe("changing a room's rate", () => {
  it("updates bills whose electricity is due, never paid ones, and keeps the formulas", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({ Month: "2026-11", Rate: 9, "Previous reading": 90, "Electric status": "Paid" }) });
    ok({ action: "saveBill", bill: bill({ Month: "2026-12", Rate: 9, "Meter reading": 110, "Previous reading": 100, "Electric status": "Due" }) });
    ok({ action: "saveBill", bill: bill({ Month: "2027-01", Rate: 9, "Meter reading": null, "Previous reading": 110, "Electric status": "Due" }) });
    const data = ok({ action: "saveRoom", room: { ...room, RoomId: "R1", Status: "Occupied", "Electric rate": 10 } });
    expect(data.bills.map((b) => b.Rate)).toEqual([9, 10, 10]);
    expect(sheet.cells("bills")[2][11]).toBe('=IF(OR(J3="",K3=""),"",J3*K3)');
  });

  it("leaves bills alone when only the name changes", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({ Month: "2026-12", Rate: 7, "Previous reading": 90, "Electric status": "Due" }) });
    expect(ok({ action: "saveRoom", room: { ...room, RoomId: "R1", Status: "Occupied", Room: "Renamed" } }).bills[0].Rate).toBe(7);
  });
});

describe("move to history", () => {
  it("moves the stay, its tenants and bills, and frees the room", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({}) });
    ok({ action: "saveBill", bill: bill({ Month: "2026-12", "Meter reading": 120, "Previous reading": 100, Rate: 9, "Electric status": "Paid" }) });
    const data = ok({ action: "moveToHistory", stayId: "S1", endMonth: "2026-12" });
    expect(data.stays).toEqual([]);
    expect(data.tenants).toEqual([]);
    expect(data.bills).toEqual([]);
    expect(data.rooms[0].Status).toBe("Vacant");
    expect(data.historyStays[0]).toMatchObject({ StayId: "S1", Status: "History", "End month": "2026-12" });
    expect(data.historyTenants[0]).toMatchObject({ TenantId: "T1", Name: "Tenant A", Phone: "0987654321", "Guardian phone": "9000000001" });
    expect(data.historyBills.map((b) => b.Month)).toEqual(["2026-11", "2026-12"]);
    expect(sheet.cells("historyBills")[2][12]).toBe("=G3+N(L3)");
  });

  it("deletes the right rows when other stays sit between them", () => {
    ok({ action: "saveRoom", room });
    ok({ action: "saveRoom", room: { ...room, Room: "Room B" } });
    ok({ action: "startStay", stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-11" }, tenants: [{ Name: "A1" }, { Name: "A2" }] });
    ok({ action: "startStay", stay: { RoomId: "R2", "Due day": 5, "Start month": "2026-11" }, tenants: [{ Name: "B1" }] });
    ok({ action: "saveTenant", tenant: { StayId: "S1", Name: "A3" } });
    const data = ok({ action: "moveToHistory", stayId: "S1", endMonth: "2026-12" });
    expect(data.tenants.map((t) => t.Name)).toEqual(["B1"]);
    expect(data.historyTenants.map((t) => t.Name)).toEqual(["A1", "A2", "A3"]);
  });

  it("never reuses an id that already lives in History", () => {
    startRoomA();
    ok({ action: "saveBill", bill: bill({}) });
    ok({ action: "moveToHistory", stayId: "S1", endMonth: "2026-11" });
    const data = ok({ action: "startStay", stay: { RoomId: "R1", "Due day": 3, "Start month": "2026-12" }, tenants: [{ Name: "New" }] });
    expect(data.stays[0].StayId).toBe("S2");
    expect(data.tenants[0].TenantId).toBe("T2");
    expect(ok({ action: "saveBill", bill: bill({ StayId: "S2", Month: "2026-12" }) }).bills[0].BillId).toBe("B2");
  });
});

describe("deposits", () => {
  it("records a deposit with the stay, edits it and marks it on leaving", () => {
    ok({ action: "saveRoom", room });
    let data = ok({ action: "startStay", stay: { RoomId: "R1", "Due day": 5, "Start month": "2026-11", Deposit: 10000 }, tenants: [{ Name: "A" }] });
    expect(data.stays[0]).toMatchObject({ Deposit: 10000, "Deposit status": "Held" });
    data = ok({ action: "saveStay", stay: { StayId: "S1", Deposit: 12000, Note: "paid in cash" } });
    expect(data.stays[0]).toMatchObject({ Deposit: 12000, "Deposit status": "Held", Note: "paid in cash" });
    expect(code({ action: "saveStay", stay: { StayId: "S1", "Deposit status": "Lost" as never } })).toBe("invalid_status");
    data = ok({ action: "moveToHistory", stayId: "S1", endMonth: "2026-12", depositStatus: "Returned" });
    expect(data.historyStays[0]).toMatchObject({ Deposit: 12000, "Deposit status": "Returned" });
  });
});

describe("owner details and tenant-form keys", () => {
  it("saves the profile in the Settings tab and returns it with the data", () => {
    const data = ok({ action: "saveProfile", profile: { propertyName: " Sharma Niwas ", upiId: "sharma@okbank", ownerPhone: "9876543210" } });
    expect(data.profile).toMatchObject({ propertyName: "Sharma Niwas", upiId: "sharma@okbank", ownerPhone: "9876543210", ownerName: "" });
    expect(ok({ action: "saveProfile", profile: { upiId: "new@upi" } }).profile).toMatchObject({ propertyName: "Sharma Niwas", upiId: "new@upi" });
    expect(sheet.cells("settings").filter((r) => r[0] === "UPI ID")).toHaveLength(1);
  });

  it("keeps the first invite key pair and never puts the secret in the data", () => {
    ok({ action: "setInviteKeys", publicKey: "pub-1", secret: "secret-1" });
    const data = ok({ action: "setInviteKeys", publicKey: "pub-2", secret: "secret-2" });
    expect(data.profile.inviteKey).toBe("pub-1");
    expect(JSON.stringify(data)).not.toContain("secret-1");
    expect(new Book(sheet.snapshot(), "x", false).setting(INVITE_SECRET_KEY)).toBe("secret-1");
  });
});

describe("demo data", () => {
  it("builds through the engine without errors", () => {
    seedDemo((action) => ok(action));
    const data = ok({ action: "load" });
    expect(data.rooms).toHaveLength(5);
    expect(data.stays).toHaveLength(4);
    expect(data.historyStays).toHaveLength(1);
    expect(data.profile.propertyName).toBe("Demo Niwas");
  });
});
