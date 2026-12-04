/**
 * Rental app: Google Sheet backend (Apps Script web app).
 *
 * The Sheet is the database. Active data lives in Rooms / Stays / Tenants / Bills;
 * "Move to History" moves a stay, its tenants and its bills to the History_* tabs.
 * In the bill tabs, Units, Electric charge and Total are row formulas the script writes;
 * every other column is plain data.
 *
 * Every request must carry the access key stored in Script Properties (ACCESS_KEY):
 * the sheet holds Aadhaar and phone numbers, so the web-app URL alone must not be enough.
 * (View-only phones are a switch in the app's Settings, not a separate key.)
 * Setup: see README.md, "Google Sheet backend".
 */

const TABS = {
  rooms: "Rooms",
  stays: "Stays",
  tenants: "Tenants",
  bills: "Bills",
  historyStays: "History_Stays",
  historyTenants: "History_Tenants",
  historyBills: "History_Bills",
};

const COLUMNS = {
  rooms: ["RoomId", "Room", "Electric rate", "Due day", "Status", "Notes"],
  stays: ["StayId", "RoomId", "Room", "Due day", "Start month", "End month", "Status", "Note"],
  tenants: ["TenantId", "StayId", "RoomId", "Room", "Person", "Name", "Phone", "Phone 2", "Email", "Aadhaar",
    "PAN", "Address", "City", "Purpose", "College", "Father name", "Father phone", "Father Aadhaar",
    "Father address", "Mother name", "Mother phone", "Mother Aadhaar", "Mother address"],
  bills: ["BillId", "StayId", "RoomId", "Room", "Month", "Entry date", "Rent", "Meter reading",
    "Previous reading", "Units", "Rate", "Electric charge", "Total", "Rent status", "Electric status", "Note"],
};
COLUMNS.historyStays = COLUMNS.stays;
COLUMNS.historyTenants = COLUMNS.tenants;
COLUMNS.historyBills = COLUMNS.bills;

const ID_COLUMN = {rooms: "RoomId", stays: "StayId", tenants: "TenantId", bills: "BillId"};
const ID_PREFIX = {rooms: "R", stays: "S", tenants: "T", bills: "B"};
const HISTORY_OF = {stays: "historyStays", tenants: "historyTenants", bills: "historyBills"};

// Kept as text so phone/Aadhaar numbers and "2026-12" months are never turned into numbers or dates.
const TEXT_COLUMNS = ["Phone", "Phone 2", "Father phone", "Mother phone", "Aadhaar", "Father Aadhaar",
  "Mother Aadhaar", "PAN", "Month", "Start month", "End month"];
const NUMBER_COLUMNS = ["Electric rate", "Due day", "Person", "Rent", "Meter reading", "Previous reading", "Rate"];
const DATE_COLUMNS = ["Entry date"];
const DERIVED_BILL_COLUMNS = ["Units", "Electric charge", "Total"];
const PAYMENT_STATUSES = ["Paid", "Due", "N/A"];
const ROOM_STATUSES = ["Occupied", "Vacant"];

const ACCESS_KEY_PROPERTY = "ACCESS_KEY";
const LOCK_WAIT_MS = 30000;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TEXT_PREFIX = "'";

/* ---------- web app entry point ---------- */

function doPost(e) {
  return respond_(() => {
    resetCache_();
    const body = JSON.parse(e.postData.contents);
    checkAccessKey_(body.key);
    const handler = ACTIONS[body.action];
    if (!handler) fail_("unknown_action", "Unknown action");
    return withLock_(() => {
      handler(body);
      return {data: load_()};
    });
  });
}

const ACTIONS = {
  load: () => {},
  saveRoom: body => void saveRoom_(body.room || {}),
  saveTenant: body => void saveTenant_(body.tenant || {}),
  saveBill: body => void saveBill_(body.bill || {}),
  saveBills: body => void (body.bills || []).forEach(bill => saveBill_(bill || {})),
  deleteBill: body => void deleteBill_(String(body.billId || "")),
  startStay: body => void startStay_(body.stay || {}, body.tenants || []),
  moveToHistory: body => void moveToHistory_(String(body.stayId || ""), String(body.endMonth || "")),
};

function respond_(handler) {
  let payload;
  try {
    payload = Object.assign({ok: true}, handler());
  } catch (err) {
    payload = {ok: false, error: String((err && err.message) || err), code: (err && err.code) || "unknown"};
  }
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

/** Throws an error the app can show in the user's language (it translates the code). */
function fail_(code, message) {
  const err = new Error(message);
  err.code = code;
  throw err;
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(LOCK_WAIT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function checkAccessKey_(given) {
  const expected = PropertiesService.getScriptProperties().getProperty(ACCESS_KEY_PROPERTY);
  if (!expected) fail_("no_key", "Access key not set up yet. Run createAccessKey in the Apps Script editor.");
  if (typeof given !== "string" || given !== expected) fail_("wrong_key", "Wrong access key");
}

/* ---------- per-request cache: each tab is read from the Sheet at most once per call ---------- */

let CACHE_ = {};

function resetCache_() {
  CACHE_ = {};
}

function forgetTab_(tab) {
  delete CACHE_[tab];
}

/* ---------- setup (run by hand from the Apps Script editor) ---------- */

/** Creates (or replaces) the access key and shows it once. Paste it into the app's Connect screen. */
function createAccessKey() {
  const key = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty(ACCESS_KEY_PROPERTY, key);
  Logger.log("Access key: " + key);
  return key;
}

/* ---------- load ---------- */

function load_() {
  const result = {};
  Object.keys(TABS).forEach(tab => (result[tab] = readTab_(tab).map(r => r.record)));
  return result;
}

/** Rows of a tab as {rowNumber, record}; derived bill columns are left out (the app computes them). */
function readTab_(tab) {
  if (!CACHE_[tab]) CACHE_[tab] = readTabFromSheet_(tab);
  return CACHE_[tab];
}

function readTabFromSheet_(tab) {
  const sheet = sheetFor_(tab);
  const headers = headersOf_(sheet, tab);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  const idColumn = headers.indexOf(idColumnOf_(tab));
  const rows = [];
  values.forEach((line, i) => {
    if (String(line[idColumn]).trim() === "") return;
    const record = {};
    headers.forEach((name, c) => {
      if (DERIVED_BILL_COLUMNS.indexOf(name) >= 0) return;
      record[name] = fromCell_(name, line[c], tz);
    });
    rows.push({rowNumber: i + 2, record});
  });
  return rows;
}

function fromCell_(name, value, tz) {
  if (value instanceof Date) return Utilities.formatDate(value, tz, "yyyy-MM-dd");
  if (value === "" || value === null || value === undefined) return NUMBER_COLUMNS.indexOf(name) >= 0 ? null : "";
  if (NUMBER_COLUMNS.indexOf(name) >= 0) return Number(value);
  return String(value);
}

/* ---------- actions ---------- */

function saveRoom_(input) {
  const room = pick_("rooms", input);
  requireText_(room.Room, "Room name");
  requireNumber_(room["Electric rate"], "Electric rate");
  requireDueDay_(room["Due day"]);
  const before = room.RoomId ? findRow_("rooms", room.RoomId).record : null;
  if (ROOM_STATUSES.indexOf(room.Status) < 0) room.Status = before ? before.Status : "Vacant";
  upsert_("rooms", room);
  if (before && Number(before["Electric rate"]) !== Number(room["Electric rate"])) applyRateToDueBills_(room.RoomId, Number(room["Electric rate"]));
}

/** A new rate also counts for this room's bills whose electricity is not paid yet;
 * paid bills keep the rate they were paid at. One write covering the changed rows. */
function applyRateToDueBills_(roomId, rate) {
  const rows = readTab_("bills");
  const due = rows.filter(r => r.record.RoomId === roomId && r.record["Electric status"] === "Due" && r.record.Rate !== rate);
  if (!due.length) return;
  const first = Math.min.apply(null, due.map(r => r.rowNumber));
  const last = Math.max.apply(null, due.map(r => r.rowNumber));
  const dueRows = new Set(due.map(r => r.rowNumber));
  const byRow = {};
  rows.forEach(r => (byRow[r.rowNumber] = r.record.Rate));
  const values = [];
  for (let row = first; row <= last; row++) values.push([toCell_("Rate", dueRows.has(row) ? rate : byRow[row])]);
  const sheet = sheetFor_("bills");
  const column = headersOf_(sheet, "bills").indexOf("Rate") + 1;
  forgetTab_("bills");
  sheet.getRange(first, column, values.length, 1).setValues(values);
}

function saveTenant_(input) {
  const tenant = pick_("tenants", input);
  requireText_(tenant.Name, "Name");
  const stay = findRow_("stays", tenant.StayId).record;
  tenant.RoomId = stay.RoomId;
  tenant.Room = stay.Room;
  if (!tenant.TenantId) tenant.Person = readTab_("tenants").filter(r => r.record.StayId === stay.StayId).length + 1;
  upsert_("tenants", tenant);
}

function saveBill_(input) {
  const bill = pick_("bills", input);
  const stay = findRow_("stays", bill.StayId).record;
  bill.RoomId = stay.RoomId;
  bill.Room = stay.Room;
  if (!MONTH.test(String(bill.Month))) fail_("invalid_month", "Month must look like 2026-12");
  requireNumber_(bill.Rent, "Rent");
  ["Meter reading", "Previous reading", "Rate"].forEach(name => {
    if (bill[name] !== null && bill[name] !== "" && bill[name] !== undefined) requireNumber_(bill[name], name);
  });
  ["Rent status", "Electric status"].forEach(name => {
    if (PAYMENT_STATUSES.indexOf(bill[name]) < 0) fail_("invalid_status", name + " must be Paid, Due or N/A");
  });
  const clash = readTab_("bills").some(r => r.record.StayId === bill.StayId && r.record.Month === bill.Month && r.record.BillId !== bill.BillId);
  if (clash) fail_("duplicate_month", "This month already has a bill");
  if (!bill["Entry date"]) bill["Entry date"] = Utilities.formatDate(new Date(), SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), "yyyy-MM-dd");
  upsert_("bills", bill);
}

function deleteBill_(billId) {
  deleteRows_("bills", [findRow_("bills", billId).rowNumber]);
}

function startStay_(stayInput, tenantInputs) {
  const room = findRow_("rooms", stayInput.RoomId).record;
  if (readTab_("stays").some(r => r.record.RoomId === room.RoomId)) fail_("room_occupied", "This room already has tenants. Move them to History first.");
  if (!MONTH.test(String(stayInput["Start month"]))) fail_("invalid_month", "Start month must look like 2026-12");
  requireDueDay_(stayInput["Due day"]);
  const people = tenantInputs.map(t => pick_("tenants", t)).filter(t => String(t.Name || "").trim());
  if (!people.length) fail_("no_tenants", "Add at least one tenant");

  const stay = upsert_("stays", {RoomId: room.RoomId, Room: room.Room, "Due day": Number(stayInput["Due day"]),
    "Start month": stayInput["Start month"], "End month": "", Status: "Active", Note: stayInput.Note || ""});
  people.forEach((t, i) => {
    delete t.TenantId;
    upsert_("tenants", Object.assign(t, {StayId: stay.StayId, RoomId: room.RoomId, Room: room.Room, Person: i + 1}));
  });
  upsert_("rooms", Object.assign({}, room, {Status: "Occupied", "Due day": Number(stayInput["Due day"])}));
}

function moveToHistory_(stayId, endMonth) {
  if (!MONTH.test(endMonth)) fail_("invalid_month", "End month must look like 2026-12");
  const stayRow = findRow_("stays", stayId);
  const stay = Object.assign({}, stayRow.record, {"End month": endMonth, Status: "History"});

  // Write the copies first: if anything fails below, the data exists twice, never zero times.
  const moves = ["tenants", "bills"].map(tab => ({tab, rows: readTab_(tab).filter(r => r.record.StayId === stayId)}));
  appendRecords_("historyStays", [stay]);
  moves.forEach(m => appendRecords_(HISTORY_OF[m.tab], m.rows.map(r => r.record)));

  moves.forEach(m => deleteRows_(m.tab, m.rows.map(r => r.rowNumber)));
  deleteRows_("stays", [stayRow.rowNumber]);
  const room = findRow_("rooms", stay.RoomId).record;
  upsert_("rooms", Object.assign({}, room, {Status: "Vacant"}));
}

/* ---------- row helpers ---------- */

function findRow_(tab, id) {
  const hit = readTab_(tab).filter(r => String(r.record[idColumnOf_(tab)]) === String(id))[0];
  if (!hit) fail_("not_found", "Record not found. Reload the app and try again.");
  return hit;
}

/** Inserts a record (new id) or replaces the row with the same id. Returns the stored record. */
function upsert_(tab, record) {
  const idColumn = idColumnOf_(tab);
  const rows = readTab_(tab);
  if (!record[idColumn]) {
    record[idColumn] = nextId_(tab);
    appendRecords_(tab, [record]);
    return record;
  }
  const hit = rows.filter(r => r.record[idColumn] === String(record[idColumn]))[0];
  if (!hit) fail_("not_found", "Record not found. Reload the app and try again.");
  writeRecords_(tab, hit.rowNumber, [Object.assign({}, hit.record, record)]);
  return record;
}

/** Next id across the active and history tabs, so a moved record never shares an id. */
function nextId_(tab) {
  const idColumn = idColumnOf_(tab);
  const tabs = HISTORY_OF[tab] ? [tab, HISTORY_OF[tab]] : [tab];
  let max = 0;
  tabs.forEach(t => readTab_(t).forEach(r => {
    max = Math.max(max, Number(String(r.record[idColumn]).replace(/\D/g, "")) || 0);
  }));
  return ID_PREFIX[tab] + (max + 1);
}

function appendRecords_(tab, records) {
  if (!records.length) return;
  const sheet = sheetFor_(tab);
  const start = sheet.getLastRow() + 1;
  const needed = start + records.length - 1;
  if (needed > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), needed - sheet.getMaxRows());
  writeRecords_(tab, start, records);
}

function writeRecords_(tab, startRow, records) {
  forgetTab_(tab);
  const sheet = sheetFor_(tab);
  const headers = headersOf_(sheet, tab);
  const range = sheet.getRange(startRow, 1, records.length, headers.length);
  range.setValues(records.map(rec => headers.map(name => toCell_(name, rec[name]))));
  if (!isBillTab_(tab)) return;
  DERIVED_BILL_COLUMNS.forEach(name => {
    const column = headers.indexOf(name) + 1;
    const formulas = records.map((_, i) => [billFormula_(name, headers, startRow + i)]);
    sheet.getRange(startRow, column, records.length, 1).setFormulas(formulas);
  });
}

/** Deletes rows bottom-up so earlier row numbers stay valid. */
function deleteRows_(tab, rowNumbers) {
  forgetTab_(tab);
  const sheet = sheetFor_(tab);
  rowNumbers.slice().sort((a, b) => b - a).forEach(n => sheet.deleteRow(n));
}

// Same rule as src/data/billing.ts: no charge without both readings, a rate, and a reading that went up.
function billFormula_(name, headers, row) {
  const at = column => columnLetter_(headers.indexOf(column) + 1) + row;
  const reading = at("Meter reading");
  const previous = at("Previous reading");
  if (name === "Units") {
    return "=IF(OR(" + reading + "=\"\"," + previous + "=\"\"," + reading + "=0," + reading + "<" + previous + "),\"\"," + reading + "-" + previous + ")";
  }
  if (name === "Electric charge") return "=IF(OR(" + at("Units") + "=\"\"," + at("Rate") + "=\"\"),\"\"," + at("Units") + "*" + at("Rate") + ")";
  return "=" + at("Rent") + "+N(" + at("Electric charge") + ")";
}

function columnLetter_(n) {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function toCell_(name, value) {
  if (DERIVED_BILL_COLUMNS.indexOf(name) >= 0) return "";
  if (value === null || value === undefined || value === "") return "";
  if (NUMBER_COLUMNS.indexOf(name) >= 0) return Number(value);
  if (DATE_COLUMNS.indexOf(name) >= 0 && ISO_DATE.test(String(value))) return isoToDate_(String(value));
  const text = String(value);
  // Text columns keep their exact text; anything else starting like a formula stays literal too.
  return TEXT_COLUMNS.indexOf(name) >= 0 || /^[=+\-@]/.test(text) ? TEXT_PREFIX + text : text;
}

function isoToDate_(text) {
  const parts = text.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

/** Only known columns, trimmed; unknown fields from the app are ignored. */
function pick_(tab, input) {
  const out = {};
  COLUMNS[tab].forEach(name => {
    if (!(name in input) || DERIVED_BILL_COLUMNS.indexOf(name) >= 0) return;
    const v = input[name];
    out[name] = typeof v === "string" ? v.trim() : v;
  });
  return out;
}

function requireText_(value, label) {
  if (!String(value || "").trim()) fail_("required", label + " is required");
}

function requireNumber_(value, label) {
  if (value === "" || value === null || value === undefined || !isFinite(Number(value)) || Number(value) < 0) {
    fail_("invalid_number", label + " must be a number of 0 or more");
  }
}

function requireDueDay_(value) {
  const day = Number(value);
  if (!(day >= 1 && day <= 31 && Math.floor(day) === day)) fail_("invalid_due_day", "Due day must be between 1 and 31");
}

/* ---------- sheet helpers ---------- */

function idColumnOf_(tab) {
  return ID_COLUMN[tab] || ID_COLUMN[Object.keys(HISTORY_OF).filter(k => HISTORY_OF[k] === tab)[0]];
}

function isBillTab_(tab) {
  return tab === "bills" || tab === "historyBills";
}

function sheetFor_(tab) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(TABS[tab]);
  if (sheet) return sheet;
  const created = ss.insertSheet(TABS[tab]);
  created.getRange(1, 1, 1, COLUMNS[tab].length).setValues([COLUMNS[tab]]);
  created.setFrozenRows(1);
  return created;
}

/** The tab's header row; refuses to write if someone renamed or reordered columns. */
function headersOf_(sheet, tab) {
  const expected = COLUMNS[tab];
  const headers = sheet.getRange(1, 1, 1, expected.length).getValues()[0].map(h => String(h).trim());
  const wrong = expected.filter((name, i) => headers[i] !== name);
  if (wrong.length) fail_("headers_changed", "Column headers in " + TABS[tab] + " were changed: " + wrong.join(", "));
  return expected;
}
