/* The rules of the Sheet, run in the browser: reading tabs into records, checking and
 * saving changes, Move to History. (Before 2.0 this lived in an Apps Script; the rules are
 * the same, so sheets made by that version keep working.)
 *
 * A Book is built from one snapshot of the spreadsheet. Actions change the Book in memory
 * and record the matching edits as `ops`, in order; src/api/sheetsBackend.ts then sends them
 * to Google in as few requests as it can. Row numbers in an op are the numbering at the
 * moment that op runs (a delete shifts the rows below it), so ops must run in order.
 * Pure: no network, so every rule is tested in engine.test.ts.
 */
import type { Profile, RentalData } from "../data/types";
import { EMPTY_PROFILE } from "../data/types";
import type { Action } from "./actions";
import {
  ALL_TABS, AUDIT_COLUMNS, billFormula, COLUMNS, DERIVED_BILL_COLUMNS, fromCell, HISTORY_OF, ID_COLUMN, ID_PREFIX,
  isBillTab, NUMBER_COLUMNS, stampNow, TAB_NAMES, toCell, type Cell, type TabKey, type Value,
} from "./schema";

export class EngineError extends Error {
  constructor(readonly code: string, message = code) {
    super(message);
  }
}
const fail = (code: string, message?: string): never => {
  throw new EngineError(code, message);
};

export type Op =
  | { kind: "addTab"; tab: TabKey; sheetId: number; columns: number }
  | { kind: "values"; tab: TabKey; row: number; column: number; values: (string | number)[][] }
  /** Row numbers, highest first, so each stays valid while the others go. */
  | { kind: "deleteRows"; tab: TabKey; rows: number[] }
  | { kind: "growRows"; tab: TabKey; count: number }
  | { kind: "growColumns"; tab: TabKey; count: number };

export interface TabSnapshot {
  sheetId: number;
  rowCount: number;
  columnCount: number;
  /** Header row first; rows end at the last row with anything in it. */
  values: Cell[][];
}
/** A tab that is missing from the spreadsheet is simply absent. */
export type Snapshot = Partial<Record<TabKey, TabSnapshot>>;

export type DataRecord = Record<string, Value>;
interface Row {
  rowNumber: number;
  record: DataRecord;
}

interface TabState {
  exists: boolean;
  sheetId: number;
  rowCount: number;
  columnCount: number;
  header: Cell[];
  /** Data rows: rows[i] is sheet row i + 2. */
  rows: Cell[][];
  checked: boolean;
}

const NEW_TAB_ROWS = 1000;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const PAYMENT_STATUSES = ["Paid", "Due", "N/A"];
const ROOM_STATUSES = ["Occupied", "Vacant"];
const DEPOSIT_STATUSES = ["Held", "Returned"];
const DATA_TABS: TabKey[] = ["rooms", "stays", "tenants", "bills", "historyStays", "historyTenants", "historyBills"];

/** Settings tab keys. The invite secret never leaves the Sheet except to open a tenant form. */
const PROFILE_KEYS: Record<keyof Profile, string> = {
  propertyName: "Property name", ownerName: "Owner name", ownerPhone: "Owner phone", upiId: "UPI ID", address: "Address", inviteKey: "Invite key",
};
export const INVITE_SECRET_KEY = "Invite secret";

export class Book {
  readonly ops: Op[] = [];
  private readonly tabs: Record<TabKey, TabState>;

  /** `user` names who made the changes ("Updated by"); `canWrite` is false for viewers, whose
   * Book never writes (not even a missing header). */
  constructor(snapshot: Snapshot, private readonly user: string, private readonly canWrite = true, private readonly now: () => Date = () => new Date()) {
    this.tabs = Object.fromEntries(ALL_TABS.map((key) => {
      const s = snapshot[key];
      const state: TabState = s
        ? { exists: true, sheetId: s.sheetId, rowCount: s.rowCount, columnCount: s.columnCount, header: s.values[0] ?? [], rows: s.values.slice(1).map((r) => [...r]), checked: false }
        : { exists: false, sheetId: 0, rowCount: 0, columnCount: 0, header: [], rows: [], checked: false };
      return [key, state];
    })) as Record<TabKey, TabState>;
  }

  /* ---------- reading ---------- */

  /** The tab, checked once: created when missing, new columns added on the right. A header
   * that was renamed or reordered is refused instead of guessed at. */
  private tab(key: TabKey): TabState {
    const t = this.tabs[key];
    if (t.checked) return t;
    const expected = COLUMNS[key];
    if (!t.exists) {
      if (this.canWrite) {
        t.sheetId = newSheetId();
        t.rowCount = NEW_TAB_ROWS;
        t.columnCount = Math.max(26, expected.length);
        t.exists = true;
        this.ops.push({ kind: "addTab", tab: key, sheetId: t.sheetId, columns: t.columnCount });
        this.ops.push({ kind: "values", tab: key, row: 1, column: 1, values: [expected] });
      }
    } else {
      const headers = expected.map((_, i) => String(t.header[i] ?? "").trim());
      const first = expected.findIndex((name, i) => headers[i] !== name);
      if (first >= 0) {
        if (!headers.slice(first).every((h) => h === "")) {
          const wrong = expected.filter((name, i) => headers[i] !== name && headers[i] !== "");
          fail("headers_changed", `Column headers in ${TAB_NAMES[key]} were changed: ${wrong.join(", ")}`);
        }
        if (this.canWrite) {
          if (expected.length > t.columnCount) {
            this.ops.push({ kind: "growColumns", tab: key, count: expected.length - t.columnCount });
            t.columnCount = expected.length;
          }
          this.ops.push({ kind: "values", tab: key, row: 1, column: first + 1, values: [expected.slice(first)] });
        }
      }
    }
    t.header = [...expected];
    t.checked = true;
    return t;
  }

  /** Rows with an id, as records (derived bill columns left out: the app computes them). */
  rowsOf(key: TabKey): Row[] {
    const t = this.tab(key);
    const columns = COLUMNS[key];
    const idIndex = columns.indexOf(ID_COLUMN[key]);
    const rows: Row[] = [];
    t.rows.forEach((line, i) => {
      if (String(line[idIndex] ?? "").trim() === "") return;
      const record: DataRecord = {};
      columns.forEach((name, c) => {
        if (!DERIVED_BILL_COLUMNS.has(name)) record[name] = fromCell(name, line[c]);
      });
      rows.push({ rowNumber: i + 2, record });
    });
    return rows;
  }

  findRow(key: TabKey, id: string): Row {
    const hit = this.rowsOf(key).find((r) => String(r.record[ID_COLUMN[key]]) === String(id));
    return hit ?? fail("not_found", "Record not found. Reload and try again.");
  }

  load(): RentalData {
    const data = Object.fromEntries(DATA_TABS.map((key) => [key, this.rowsOf(key).map((r) => r.record)])) as unknown as RentalData;
    data.profile = this.profile();
    return data;
  }

  setting(key: string): string {
    const hit = this.rowsOf("settings").find((r) => r.record.Key === key);
    return hit ? String(hit.record.Value ?? "") : "";
  }

  profile(): Profile {
    const profile = { ...EMPTY_PROFILE };
    (Object.keys(PROFILE_KEYS) as (keyof Profile)[]).forEach((k) => (profile[k] = this.setting(PROFILE_KEYS[k])));
    return profile;
  }

  /* ---------- writing ---------- */

  private requireWrite(): void {
    if (!this.canWrite) fail("not_allowed", "You can only view this Sheet");
  }

  /** Writes whole rows; stamps who changed them and when, in tabs that have those columns.
   * In bill tabs the derived columns get their row formulas. */
  private writeRecords(key: TabKey, startRow: number, records: DataRecord[]): void {
    this.requireWrite();
    const t = this.tab(key);
    const columns = COLUMNS[key];
    const stamped: DataRecord[] = columns.includes("Updated by")
      ? records.map((rec) => ({ ...rec, "Updated by": this.user, "Updated at": stampNow(this.now()) }))
      : records;
    const lastRow = startRow + stamped.length - 1;
    if (lastRow > t.rowCount) {
      this.ops.push({ kind: "growRows", tab: key, count: lastRow - t.rowCount });
      t.rowCount = lastRow;
    }
    const formulas = isBillTab(key);
    this.ops.push({
      kind: "values", tab: key, row: startRow, column: 1,
      values: stamped.map((rec, i) => columns.map((name) =>
        formulas && DERIVED_BILL_COLUMNS.has(name) ? billFormula(name, columns, startRow + i) : toCell(name, rec[name]))),
    });
    stamped.forEach((rec, i) => {
      t.rows[startRow - 2 + i] = columns.map((name) => (DERIVED_BILL_COLUMNS.has(name) ? "" : stored(name, rec[name])));
    });
  }

  /** One cell, without touching the rest of the row or the audit columns. */
  private writeCell(key: TabKey, rowNumber: number, name: string, value: Value): void {
    this.requireWrite();
    const t = this.tab(key);
    const column = COLUMNS[key].indexOf(name);
    this.ops.push({ kind: "values", tab: key, row: rowNumber, column: column + 1, values: [[toCell(name, value)]] });
    t.rows[rowNumber - 2][column] = stored(name, value);
  }

  private append(key: TabKey, records: DataRecord[]): void {
    if (records.length) this.writeRecords(key, this.tab(key).rows.length + 2, records);
  }

  private deleteRows(key: TabKey, rowNumbers: number[]): void {
    if (!rowNumbers.length) return;
    this.requireWrite();
    const t = this.tab(key);
    const rows = [...rowNumbers].sort((a, b) => b - a);
    // Google won't delete the last row under the frozen header: keep one spare row.
    const remaining = t.rowCount - rows.length;
    if (remaining < 2) {
      this.ops.push({ kind: "growRows", tab: key, count: 2 - remaining });
      t.rowCount += 2 - remaining;
    }
    this.ops.push({ kind: "deleteRows", tab: key, rows });
    rows.forEach((n) => t.rows.splice(n - 2, 1));
    t.rowCount -= rows.length;
  }

  /** Inserts a record (new id) or replaces the row with the same id. Returns the stored record. */
  upsert(key: TabKey, record: DataRecord): DataRecord {
    const idColumn = ID_COLUMN[key];
    if (!record[idColumn]) {
      const created = { ...record, [idColumn]: this.nextId(key) };
      this.append(key, [created]);
      return created;
    }
    const hit = this.findRow(key, String(record[idColumn]));
    const merged = { ...hit.record, ...record };
    this.writeRecords(key, hit.rowNumber, [merged]);
    return merged;
  }

  /** Next id across the active and history tabs, so a moved record never shares an id. */
  private nextId(key: TabKey): string {
    const idColumn = ID_COLUMN[key];
    const history = HISTORY_OF[key];
    let max = 0;
    [key, ...(history ? [history] : [])].forEach((k) => this.rowsOf(k).forEach((r) => {
      max = Math.max(max, Number(String(r.record[idColumn]).replace(/\D/g, "")) || 0);
    }));
    return (ID_PREFIX[key] ?? "") + (max + 1);
  }

  setSetting(key: string, value: string): void {
    const hit = this.rowsOf("settings").find((r) => r.record.Key === key);
    if (hit) this.writeRecords("settings", hit.rowNumber, [{ ...hit.record, Value: value }]);
    else this.append("settings", [{ Key: key, Value: value }]);
  }

  /* ---------- actions ---------- */

  run(action: Action): void {
    switch (action.action) {
      case "load": return;
      case "saveRoom": return this.saveRoom(action.room as DataRecord);
      case "saveStay": return this.saveStay(action.stay as unknown as DataRecord);
      case "saveTenant": return this.saveTenant(action.tenant as DataRecord);
      case "saveBill": return this.saveBill(action.bill as DataRecord);
      case "saveBills": return action.bills.forEach((bill) => this.saveBill(bill as DataRecord));
      case "deleteBill": return this.deleteRows("bills", [this.findRow("bills", action.billId).rowNumber]);
      case "startStay": return this.startStay(action.stay as unknown as DataRecord, action.tenants as DataRecord[]);
      case "moveToHistory": return this.moveToHistory(action.stayId, action.endMonth, action.depositStatus ?? "");
      case "saveProfile": return this.saveProfile(action.profile);
      case "setInviteKeys":
        if (!this.setting(PROFILE_KEYS.inviteKey) || !this.setting(INVITE_SECRET_KEY)) {
          this.setSetting(PROFILE_KEYS.inviteKey, action.publicKey);
          this.setSetting(INVITE_SECRET_KEY, action.secret);
        }
        return;
      default:
        return fail("unknown_action", "Unknown action");
    }
  }

  private saveRoom(input: DataRecord): void {
    const room = pick("rooms", input);
    requireText(room.Room, "Room name");
    requireNumber(room["Electric rate"], "Electric rate");
    requireDueDay(room["Due day"]);
    const before = room.RoomId ? this.findRow("rooms", String(room.RoomId)).record : null;
    if (!ROOM_STATUSES.includes(String(room.Status))) room.Status = before ? before.Status : "Vacant";
    this.upsert("rooms", room);
    if (before && Number(before["Electric rate"]) !== Number(room["Electric rate"])) this.applyRateToDueBills(String(room.RoomId), Number(room["Electric rate"]));
  }

  /** A new rate also counts for this room's bills whose electricity is not paid yet; paid
   * bills keep the rate they were paid at. */
  private applyRateToDueBills(roomId: string, rate: number): void {
    this.rowsOf("bills")
      .filter((r) => r.record.RoomId === roomId && r.record["Electric status"] === "Due" && r.record.Rate !== rate)
      .forEach((r) => this.writeCell("bills", r.rowNumber, "Rate", rate));
  }

  /** Deposit and note of a current stay. */
  private saveStay(input: DataRecord): void {
    const stay = this.findRow("stays", String(input.StayId ?? "")).record;
    const changes: DataRecord = { StayId: stay.StayId };
    if ("Deposit" in input) {
      const deposit = blank(input.Deposit) ? null : input.Deposit;
      if (deposit !== null) requireNumber(deposit, "Deposit");
      changes.Deposit = deposit === null ? null : Number(deposit);
    }
    if ("Deposit status" in input) {
      const status = String(input["Deposit status"] ?? "");
      if (status && !DEPOSIT_STATUSES.includes(status)) fail("invalid_status", "Deposit status must be Held or Returned");
      changes["Deposit status"] = status;
    }
    if ("Note" in input) changes.Note = String(input.Note ?? "").trim();
    this.upsert("stays", changes);
  }

  private saveTenant(input: DataRecord): void {
    const tenant = pick("tenants", input);
    requireText(tenant.Name, "Name");
    const stay = this.findRow("stays", String(tenant.StayId ?? "")).record;
    tenant.RoomId = stay.RoomId;
    tenant.Room = stay.Room;
    if (!tenant.TenantId) tenant.Person = this.rowsOf("tenants").filter((r) => r.record.StayId === stay.StayId).length + 1;
    this.upsert("tenants", tenant);
  }

  private saveBill(input: DataRecord): void {
    const bill = pick("bills", input);
    const stay = this.findRow("stays", String(bill.StayId ?? "")).record;
    bill.RoomId = stay.RoomId;
    bill.Room = stay.Room;
    if (!MONTH.test(String(bill.Month))) fail("invalid_month", "Month must look like 2026-12");
    requireNumber(bill.Rent, "Rent");
    ["Meter reading", "Previous reading", "Rate", "Part paid"].forEach((name) => {
      if (!blank(bill[name])) requireNumber(bill[name], name);
    });
    ["Rent status", "Electric status"].forEach((name) => {
      if (!PAYMENT_STATUSES.includes(String(bill[name]))) fail("invalid_status", `${name} must be Paid, Due or N/A`);
    });
    const clash = this.rowsOf("bills").some((r) => r.record.StayId === bill.StayId && r.record.Month === bill.Month && r.record.BillId !== (bill.BillId ?? ""));
    if (clash) fail("duplicate_month", "This month already has a bill");
    if (!bill["Entry date"]) bill["Entry date"] = stampNow(this.now()).slice(0, 10);
    this.upsert("bills", bill);
  }

  private startStay(stayInput: DataRecord, tenantInputs: DataRecord[]): void {
    const room = this.findRow("rooms", String(stayInput.RoomId ?? "")).record;
    if (this.rowsOf("stays").some((r) => r.record.RoomId === room.RoomId)) fail("room_occupied", "This room already has tenants. Move them to History first.");
    if (!MONTH.test(String(stayInput["Start month"]))) fail("invalid_month", "Start month must look like 2026-12");
    requireDueDay(stayInput["Due day"]);
    const deposit = blank(stayInput.Deposit) ? null : stayInput.Deposit;
    if (deposit !== null) requireNumber(deposit, "Deposit");
    const people = tenantInputs.map((t) => pick("tenants", t)).filter((t) => String(t.Name ?? "").trim());
    if (!people.length) fail("no_tenants", "Add at least one tenant");

    const stay = this.upsert("stays", {
      RoomId: room.RoomId, Room: room.Room, "Due day": Number(stayInput["Due day"]), "Start month": stayInput["Start month"], "End month": "",
      Status: "Active", Note: String(stayInput.Note ?? ""), Deposit: deposit === null ? null : Number(deposit), "Deposit status": deposit ? "Held" : "",
    });
    people.forEach((t, i) => {
      delete t.TenantId;
      this.upsert("tenants", { ...t, StayId: stay.StayId, RoomId: room.RoomId, Room: room.Room, Person: i + 1 });
    });
    this.upsert("rooms", { ...room, Status: "Occupied", "Due day": Number(stayInput["Due day"]) });
  }

  private moveToHistory(stayId: string, endMonth: string, depositStatus: string): void {
    if (!MONTH.test(endMonth)) fail("invalid_month", "End month must look like 2026-12");
    if (depositStatus && !DEPOSIT_STATUSES.includes(depositStatus)) fail("invalid_status", "Deposit status must be Held or Returned");
    const stayRow = this.findRow("stays", stayId);
    const stay: DataRecord = { ...stayRow.record, "End month": endMonth, Status: "History" };
    if (depositStatus) stay["Deposit status"] = depositStatus;

    // Write the copies first: if anything fails below, the data exists twice, never zero times.
    const tenants = this.rowsOf("tenants").filter((r) => r.record.StayId === stayId);
    const bills = this.rowsOf("bills").filter((r) => r.record.StayId === stayId);
    this.append("historyStays", [stay]);
    this.append("historyTenants", tenants.map((r) => r.record));
    this.append("historyBills", bills.map((r) => r.record));

    this.deleteRows("tenants", tenants.map((r) => r.rowNumber));
    this.deleteRows("bills", bills.map((r) => r.rowNumber));
    this.deleteRows("stays", [this.findRow("stays", stayId).rowNumber]);
    const room = this.findRow("rooms", String(stay.RoomId)).record;
    this.upsert("rooms", { ...room, Status: "Vacant" });
  }

  private saveProfile(input: Partial<Profile>): void {
    (Object.keys(input) as (keyof Profile)[]).forEach((k) => {
      if (k === "inviteKey" || !(k in PROFILE_KEYS)) return;
      const value = String(input[k] ?? "").trim();
      if (value !== this.setting(PROFILE_KEYS[k])) this.setSetting(PROFILE_KEYS[k], value);
    });
  }
}

/* ---------- helpers ---------- */

function newSheetId(): number {
  return 100000 + Math.floor(Math.random() * 2000000000);
}

function stored(name: string, value: Value | undefined): Cell {
  if (value === null || value === undefined || value === "") return NUMBER_COLUMNS.has(name) ? null : "";
  return NUMBER_COLUMNS.has(name) ? Number(value) : String(value);
}

const blank = (v: unknown) => v === "" || v === null || v === undefined;

/** Only known columns, trimmed; unknown fields, derived and audit columns are ignored. */
function pick(key: TabKey, input: DataRecord): DataRecord {
  const out: DataRecord = {};
  COLUMNS[key].forEach((name) => {
    if (!(name in input) || DERIVED_BILL_COLUMNS.has(name) || AUDIT_COLUMNS.includes(name)) return;
    const v = input[name];
    out[name] = typeof v === "string" ? v.trim() : v;
  });
  return out;
}

function requireText(value: unknown, label: string): void {
  if (!String(value ?? "").trim()) fail("required", `${label} is required`);
}

function requireNumber(value: unknown, label: string): void {
  if (blank(value) || !Number.isFinite(Number(value)) || Number(value) < 0) fail("invalid_number", `${label} must be a number of 0 or more`);
}

function requireDueDay(value: unknown): void {
  const day = Number(value);
  if (!(day >= 1 && day <= 31 && Number.isInteger(day))) fail("invalid_due_day", "Due day must be between 1 and 31");
}
