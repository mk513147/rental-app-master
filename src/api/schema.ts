/* The Google Sheet's layout: tab names, column headers and how each column is stored.
 * Kept compatible with sheets made by the old Apps Script version, so an existing
 * RentBook sheet opens as it is. New columns are only ever added at the right end of a
 * tab (after the audit columns), because a tab whose headers were renamed or reordered is
 * refused rather than guessed at.
 */

export type TabKey = "rooms" | "stays" | "tenants" | "bills" | "historyStays" | "historyTenants" | "historyBills" | "settings";

export const TAB_NAMES: Record<TabKey, string> = {
  rooms: "Rooms",
  stays: "Stays",
  tenants: "Tenants",
  bills: "Bills",
  historyStays: "History_Stays",
  historyTenants: "History_Tenants",
  historyBills: "History_Bills",
  settings: "Settings",
};

export const ALL_TABS = Object.keys(TAB_NAMES) as TabKey[];

export const AUDIT_COLUMNS = ["Updated by", "Updated at"];

const STAY_COLUMNS = ["StayId", "RoomId", "Room", "Due day", "Start month", "End month", "Status", "Note", "Deposit", "Deposit status", ...AUDIT_COLUMNS];
const TENANT_COLUMNS = ["TenantId", "StayId", "RoomId", "Room", "Person", "Name", "Phone", "Phone 2", "Email", "Aadhaar",
  "PAN", "Address", "City", "Purpose", "College", "Father name", "Father phone", "Father Aadhaar",
  "Father address", "Mother name", "Mother phone", "Mother Aadhaar", "Mother address", ...AUDIT_COLUMNS,
  // Added in 2.0 (after the audit columns, so older sheets just grow to the right).
  "Guardian name", "Guardian relation", "Guardian phone", "Guardian address", "Filled by"];
const BILL_COLUMNS = ["BillId", "StayId", "RoomId", "Room", "Month", "Entry date", "Rent", "Meter reading",
  "Previous reading", "Units", "Rate", "Electric charge", "Total", "Rent status", "Electric status", "Note", ...AUDIT_COLUMNS,
  // Added in 2.6 (part payments), after the audit columns.
  "Part paid", "Paid on"];

export const COLUMNS: Record<TabKey, string[]> = {
  // "Building" added in 2.7 (building or floor, to group rooms), after the audit columns.
  rooms: ["RoomId", "Room", "Electric rate", "Due day", "Status", "Notes", ...AUDIT_COLUMNS, "Building"],
  stays: STAY_COLUMNS,
  tenants: TENANT_COLUMNS,
  bills: BILL_COLUMNS,
  historyStays: STAY_COLUMNS,
  historyTenants: TENANT_COLUMNS,
  historyBills: BILL_COLUMNS,
  settings: ["Key", "Value", ...AUDIT_COLUMNS],
};

export const ID_COLUMN: Record<TabKey, string> = {
  rooms: "RoomId", stays: "StayId", tenants: "TenantId", bills: "BillId",
  historyStays: "StayId", historyTenants: "TenantId", historyBills: "BillId", settings: "Key",
};
export const ID_PREFIX: Partial<Record<TabKey, string>> = { rooms: "R", stays: "S", tenants: "T", bills: "B" };
export const HISTORY_OF: Partial<Record<TabKey, TabKey>> = { stays: "historyStays", tenants: "historyTenants", bills: "historyBills" };

export const NUMBER_COLUMNS = new Set(["Electric rate", "Due day", "Person", "Rent", "Meter reading", "Previous reading", "Rate", "Deposit", "Part paid"]);
export const DATE_COLUMNS = new Set(["Entry date", "Paid on"]);
export const DATETIME_COLUMNS = new Set(["Updated at"]);
/** Worked out by row formulas in the Sheet; never written as values, never read (the app
 * computes the same numbers in src/data/billing.ts). */
export const DERIVED_BILL_COLUMNS = new Set(["Units", "Electric charge", "Total"]);

export const isBillTab = (tab: TabKey) => tab === "bills" || tab === "historyBills";

/** A value as the Sheets API returns it (UNFORMATTED_VALUE, dates as serial numbers). */
export type Cell = string | number | boolean | null | undefined;
/** A value as the app keeps it in a record. */
export type Value = string | number | null;

/** Days from the Sheets epoch (30 Dec 1899) to the Unix epoch. */
const SERIAL_EPOCH_DAYS = 25569;
const DAY_MS = 86400000;
const pad = (n: number) => String(n).padStart(2, "0");

/** A Sheets date serial as "2026-12-09" or "2026-12-09 14:05" (the wall-clock time shown in
 * the Sheet, so no time zone is involved). */
export function serialToText(serial: number, withTime: boolean): string {
  const d = new Date(Math.round((serial - SERIAL_EPOCH_DAYS) * DAY_MS));
  const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  return withTime ? `${date} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : date;
}

/** "2026-12-09 14:05" in this device's time. */
export function stampNow(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function fromCell(name: string, value: Cell): Value {
  if (value === "" || value === null || value === undefined) return NUMBER_COLUMNS.has(name) ? null : "";
  if (typeof value === "number" && DATE_COLUMNS.has(name)) return serialToText(value, false);
  if (typeof value === "number" && DATETIME_COLUMNS.has(name)) return serialToText(value, true);
  if (NUMBER_COLUMNS.has(name)) return Number(value);
  return String(value);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

/** What to send for a cell, written with valueInputOption USER_ENTERED (as if typed).
 * Every piece of text gets a leading apostrophe, which tells Sheets "this is text": a phone,
 * an Aadhaar number, "2026-12" or a note starting with "=" stays exactly as typed and is
 * never turned into a number, a date or a formula. The apostrophe is not stored. */
export function toCell(name: string, value: Value | undefined): string | number {
  if (value === null || value === undefined || value === "") return "";
  if (NUMBER_COLUMNS.has(name)) return Number(value);
  const text = String(value);
  if (DATE_COLUMNS.has(name) && ISO_DATE.test(text)) return text;
  if (DATETIME_COLUMNS.has(name) && ISO_DATETIME.test(text)) return text;
  return "'" + text;
}

export function columnLetter(n: number): string {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Same rule as src/data/billing.ts: no charge without both readings, a rate, and a reading
 * that went up. */
export function billFormula(name: string, headers: string[], row: number): string {
  const at = (column: string) => columnLetter(headers.indexOf(column) + 1) + row;
  const reading = at("Meter reading");
  const previous = at("Previous reading");
  if (name === "Units") return `=IF(OR(${reading}="",${previous}="",${reading}=0,${reading}<${previous}),"",${reading}-${previous})`;
  if (name === "Electric charge") return `=IF(OR(${at("Units")}="",${at("Rate")}=""),"",${at("Units")}*${at("Rate")})`;
  return `=${at("Rent")}+N(${at("Electric charge")})`;
}
