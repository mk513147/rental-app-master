/**
 * Rental app: Google Sheet backend (Apps Script web app).
 *
 * The Sheet is the database. Active data lives in Rooms / Stays / Tenants / Bills;
 * "Move to History" moves a stay, its tenants and its bills to the History_* tabs.
 * In the bill tabs, Units, Electric charge and Total are row formulas the script writes;
 * every other column is plain data.
 *
 * Who may call it:
 * - People log in with a username and password kept in the Users tab (only a salted hash
 *   is stored). A login returns a random token; the app sends it with every request.
 *   Roles: Owner (everything, manages people), Editor (changes data), Viewer (reads only).
 *   Setting Active to "No" in the Users tab locks that person out on their next request.
 * - The access key in Script Properties (ACCESS_KEY) still works as the owner's master key,
 *   for the first setup and if every password is forgotten.
 * The sheet holds Aadhaar and phone numbers, so the web-app URL alone is never enough.
 *
 * New columns are added to the right of an existing tab automatically, so updating this
 * script never needs the Sheet to be edited by hand. Renamed or reordered columns are still
 * refused. Setup: see README.md, "Google Sheet backend".
 */

const TABS = {
  rooms: "Rooms",
  stays: "Stays",
  tenants: "Tenants",
  bills: "Bills",
  historyStays: "History_Stays",
  historyTenants: "History_Tenants",
  historyBills: "History_Bills",
  users: "Users",
};

/** Tabs sent to the app on every reply (Users never is). */
const DATA_TABS = ["rooms", "stays", "tenants", "bills", "historyStays", "historyTenants", "historyBills"];

const AUDIT_COLUMNS = ["Updated by", "Updated at"];

const COLUMNS = {
  rooms: ["RoomId", "Room", "Electric rate", "Due day", "Status", "Notes", ...AUDIT_COLUMNS],
  stays: ["StayId", "RoomId", "Room", "Due day", "Start month", "End month", "Status", "Note", "Deposit", "Deposit status", ...AUDIT_COLUMNS],
  tenants: ["TenantId", "StayId", "RoomId", "Room", "Person", "Name", "Phone", "Phone 2", "Email", "Aadhaar",
    "PAN", "Address", "City", "Purpose", "College", "Father name", "Father phone", "Father Aadhaar",
    "Father address", "Mother name", "Mother phone", "Mother Aadhaar", "Mother address", ...AUDIT_COLUMNS],
  bills: ["BillId", "StayId", "RoomId", "Room", "Month", "Entry date", "Rent", "Meter reading",
    "Previous reading", "Units", "Rate", "Electric charge", "Total", "Rent status", "Electric status", "Note", ...AUDIT_COLUMNS],
  users: ["UserId", "Username", "Name", "Role", "Active", "Password hash", "Salt", "Last login", ...AUDIT_COLUMNS],
};
COLUMNS.historyStays = COLUMNS.stays;
COLUMNS.historyTenants = COLUMNS.tenants;
COLUMNS.historyBills = COLUMNS.bills;

const ID_COLUMN = {rooms: "RoomId", stays: "StayId", tenants: "TenantId", bills: "BillId", users: "UserId"};
const ID_PREFIX = {rooms: "R", stays: "S", tenants: "T", bills: "B", users: "U"};
const HISTORY_OF = {stays: "historyStays", tenants: "historyTenants", bills: "historyBills"};

// Kept as text so phone/Aadhaar numbers and "2026-12" months are never turned into numbers or dates.
const TEXT_COLUMNS = ["Phone", "Phone 2", "Father phone", "Mother phone", "Aadhaar", "Father Aadhaar",
  "Mother Aadhaar", "PAN", "Month", "Start month", "End month", "Username", "Password hash", "Salt", "Updated by"];
const NUMBER_COLUMNS = ["Electric rate", "Due day", "Person", "Rent", "Meter reading", "Previous reading", "Rate", "Deposit"];
const DATE_COLUMNS = ["Entry date"];
const DATETIME_COLUMNS = ["Updated at", "Last login"];
const DERIVED_BILL_COLUMNS = ["Units", "Electric charge", "Total"];
const PAYMENT_STATUSES = ["Paid", "Due", "N/A"];
const ROOM_STATUSES = ["Occupied", "Vacant"];
const DEPOSIT_STATUSES = ["Held", "Returned"];

const ROLES = ["Owner", "Editor", "Viewer"];
const ANYONE = ROLES;
const WRITERS = ["Owner", "Editor"];
const OWNERS = ["Owner"];

const ACCESS_KEY_PROPERTY = "ACCESS_KEY";
const PEPPER_PROPERTY = "PASSWORD_PEPPER";
const SESSION_PREFIX = "session:";
const MAX_LOGIN_FAILS = 5;
const LOCKOUT_SECONDS = 15 * 60;
const MIN_PASSWORD_LENGTH = 6;
const USERNAME = /^[a-z0-9._-]{3,24}$/;

const BACKUP_FOLDER = "RentBook backups";
const KEEP_BACKUPS = 8;

const LOCK_WAIT_MS = 30000;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/;
const TEXT_PREFIX = "'";

/* ---------- web app entry point ---------- */

function doPost(e) {
  return respond_(() => {
    resetCache_();
    const body = JSON.parse(e.postData.contents);
    const action = ACTIONS[String(body.action || "")];
    if (!action) fail_("unknown_action", "Unknown action");
    return withLock_(() => {
      if (action.public) return action.run(body);
      const me = authenticate_(body);
      if (action.roles.indexOf(me.Role) < 0) fail_("not_allowed", "You don't have permission to do this");
      CURRENT_USER_ = me;
      const extra = action.run(body, me) || {};
      return action.bare ? extra : Object.assign(replyFor_(me), extra);
    });
  });
}

const ACTIONS = {
  login: {public: true, run: body => login_(body)},
  load: {roles: ANYONE, run: () => {}},
  logout: {roles: ANYONE, bare: true, run: (body, me) => void logout_(me)},
  logoutEverywhere: {roles: ANYONE, bare: true, run: (body, me) => void revokeSessions_(me.UserId)},
  changePassword: {roles: ANYONE, run: (body, me) => void changePassword_(me, String(body.current || ""), String(body.next || ""))},
  saveUser: {roles: OWNERS, run: (body, me) => void saveUser_(body.user || {}, me)},
  logoutUser: {roles: OWNERS, run: body => void revokeSessions_(findRow_("users", String(body.userId || "")).record.UserId)},
  saveRoom: {roles: WRITERS, run: body => void saveRoom_(body.room || {})},
  saveStay: {roles: WRITERS, run: body => void saveStay_(body.stay || {})},
  saveTenant: {roles: WRITERS, run: body => void saveTenant_(body.tenant || {})},
  saveBill: {roles: WRITERS, run: body => void saveBill_(body.bill || {})},
  saveBills: {roles: WRITERS, run: body => void (body.bills || []).forEach(bill => saveBill_(bill || {}))},
  deleteBill: {roles: WRITERS, run: body => void deleteBill_(String(body.billId || ""))},
  startStay: {roles: WRITERS, run: body => void startStay_(body.stay || {}, body.tenants || [])},
  moveToHistory: {roles: WRITERS, run: body => void moveToHistory_(String(body.stayId || ""), String(body.endMonth || ""), String(body.depositStatus || ""))},
};

/** Every data reply: all the data, who is asking, and (for owners) the list of people. */
function replyFor_(me) {
  const reply = {data: load_(), me: publicMe_(me)};
  if (me.Role === "Owner") reply.users = listUsers_();
  return reply;
}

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

/* ---------- per-request state: each tab is read from the Sheet at most once per call ---------- */

let CACHE_ = {};
let HEADERS_OK_ = {};
let CURRENT_USER_ = null;

function resetCache_() {
  CACHE_ = {};
  HEADERS_OK_ = {};
  CURRENT_USER_ = null;
}

function forgetTab_(tab) {
  delete CACHE_[tab];
}

/* ---------- setup (run by hand from the Apps Script editor) ---------- */

/** Creates (or replaces) the owner's master access key and shows it once. */
function createAccessKey() {
  const key = newSecret_();
  props_().setProperty(ACCESS_KEY_PROPERTY, key);
  Logger.log("Access key: " + key);
  return key;
}

/** Turns on a weekly copy of this spreadsheet into the Drive folder "RentBook backups"
 * (Sundays around 3 am; the newest 8 copies are kept) and makes the first copy now. */
function setUpWeeklyBackup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "backupNow")
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("backupNow").timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  backupNow();
  Logger.log("Weekly backup is on. Copies go to the Drive folder \"" + BACKUP_FOLDER + "\".");
}

/** Copies the spreadsheet into the backup folder now and trims old copies. */
function backupNow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const folders = DriveApp.getFoldersByName(BACKUP_FOLDER);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(BACKUP_FOLDER);
  const stamp = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), "yyyy-MM-dd HH:mm");
  DriveApp.getFileById(ss.getId()).makeCopy(ss.getName() + " (backup " + stamp + ")", folder);
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort((a, b) => b.getDateCreated().getTime() - a.getDateCreated().getTime())
    .slice(KEEP_BACKUPS)
    .forEach(f => f.setTrashed(true));
}

/* ---------- people and sessions ---------- */

function props_() {
  return PropertiesService.getScriptProperties();
}

function checkAccessKey_(given) {
  const expected = props_().getProperty(ACCESS_KEY_PROPERTY);
  if (!expected) fail_("no_key", "Access key not set up yet. Run createAccessKey in the Apps Script editor.");
  if (typeof given !== "string" || given !== expected) fail_("wrong_key", "Wrong access key");
}

/** Who is calling: a logged-in person (token) or the owner's master key. */
function authenticate_(body) {
  if (typeof body.token === "string" && body.token) return sessionUser_(body.token);
  checkAccessKey_(body.key);
  return {UserId: "", Username: "", Name: "Owner", Role: "Owner", viaKey: true};
}

function sessionUser_(token) {
  const sessionKey = SESSION_PREFIX + sha256Hex_(token);
  const raw = props_().getProperty(sessionKey);
  if (!raw) fail_("signed_out", "Signed out. Log in again.");
  const session = JSON.parse(raw);
  const row = readTab_("users").filter(r => r.record.UserId === session.u)[0];
  if (!row || !isActive_(row.record)) {
    props_().deleteProperty(sessionKey);
    fail_("signed_out", "Signed out. Log in again.");
  }
  const role = ROLES.indexOf(row.record.Role) >= 0 ? row.record.Role : "Viewer";
  return Object.assign({}, row.record, {Role: role, sessionKey});
}

function login_(body) {
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  const cache = CacheService.getScriptCache();
  const failKey = "login-fails:" + username;
  const fails = Number(cache.get(failKey) || 0);
  if (fails >= MAX_LOGIN_FAILS) fail_("locked_out", "Too many wrong tries. Wait 15 minutes.");

  const row = readTab_("users").filter(r => r.record.Username === username)[0];
  const valid = row && isActive_(row.record) && row.record.Salt && passwordHash_(password, row.record.Salt) === row.record["Password hash"];
  if (!valid) {
    cache.put(failKey, String(fails + 1), LOCKOUT_SECONDS);
    fail_("bad_login", "Wrong username or password");
  }
  cache.remove(failKey);

  const token = newSecret_();
  props_().setProperty(SESSION_PREFIX + sha256Hex_(token), JSON.stringify({u: row.record.UserId, t: Date.now()}));
  writeCell_("users", row.rowNumber, "Last login", new Date());

  const role = ROLES.indexOf(row.record.Role) >= 0 ? row.record.Role : "Viewer";
  const me = Object.assign({}, row.record, {Role: role});
  CURRENT_USER_ = me;
  return Object.assign({token}, replyFor_(me));
}

function logout_(me) {
  if (me.sessionKey) props_().deleteProperty(me.sessionKey);
}

/** Ends every session of a person, except `keepKey` (the caller's own, when given). */
function revokeSessions_(userId, keepKey) {
  if (!userId) return;
  const all = props_().getProperties();
  Object.keys(all).forEach(key => {
    if (key.indexOf(SESSION_PREFIX) !== 0 || key === keepKey) return;
    try {
      if (JSON.parse(all[key]).u === userId) props_().deleteProperty(key);
    } catch (err) {
      props_().deleteProperty(key);
    }
  });
}

function changePassword_(me, current, next) {
  if (me.viaKey) fail_("not_allowed", "Log in with your own username to change a password");
  if (passwordHash_(current, me.Salt) !== me["Password hash"]) fail_("bad_login", "Current password is wrong");
  requirePassword_(next);
  const salt = newSecret_().slice(0, 32);
  const row = findRow_("users", me.UserId);
  writeRecords_("users", row.rowNumber, [Object.assign({}, row.record, {Salt: salt, "Password hash": passwordHash_(next, salt)})]);
  revokeSessions_(me.UserId, me.sessionKey);
}

/** Adds a person or changes one (owners only). A password is needed for a new person;
 * for an existing one it is optional and resets theirs (and signs them out everywhere). */
function saveUser_(input, me) {
  const before = input.UserId ? findRow_("users", String(input.UserId)) : null;
  const old = before ? before.record : {};
  const username = String(input.Username !== undefined ? input.Username : old.Username || "").trim().toLowerCase();
  const name = String(input.Name !== undefined ? input.Name : old.Name || "").trim();
  const role = String(input.Role !== undefined ? input.Role : old.Role || "");
  const active = input.Active === undefined ? (before ? before.record.Active : "Yes") : (input.Active === true || input.Active === "Yes" ? "Yes" : "No");
  const password = String(input.Password || "");

  if (!USERNAME.test(username)) fail_("invalid_username", "Username: 3 to 24 small letters, numbers, dot, dash or underscore");
  requireText_(name, "Name");
  if (ROLES.indexOf(role) < 0) fail_("invalid_role", "Role must be Owner, Editor or Viewer");
  const taken = readTab_("users").some(r => r.record.Username === username && (!before || r.record.UserId !== before.record.UserId));
  if (taken) fail_("username_taken", "That username is already used");
  if (before && before.record.UserId === me.UserId && (role !== "Owner" || active !== "Yes")) {
    fail_("cant_change_self", "You can't remove your own Owner role or switch yourself off");
  }

  const user = Object.assign({}, before ? before.record : {}, {Username: username, Name: name, Role: role, Active: active});
  if (password || !before) {
    requirePassword_(password);
    user.Salt = newSecret_().slice(0, 32);
    user["Password hash"] = passwordHash_(password, user.Salt);
  }
  const saved = upsert_("users", user);
  if (before && (password || active !== "Yes")) revokeSessions_(saved.UserId);
}

function requirePassword_(password) {
  if (String(password).length < MIN_PASSWORD_LENGTH) fail_("weak_password", "Password must have at least " + MIN_PASSWORD_LENGTH + " characters");
}

function listUsers_() {
  return readTab_("users").map(r => publicUser_(r.record));
}

function publicUser_(record) {
  return {UserId: record.UserId, Username: record.Username, Name: record.Name, Role: record.Role, Active: record.Active, "Last login": record["Last login"] || ""};
}

function publicMe_(me) {
  return me.viaKey ? {UserId: "", Username: "", Name: "Owner", Role: "Owner", viaKey: true} : Object.assign(publicUser_(me), {Role: me.Role});
}

function isActive_(record) {
  const value = String(record.Active).trim().toLowerCase();
  return value === "yes" || value === "true";
}

function passwordHash_(password, salt) {
  return sha256Hex_(pepper_() + ":" + salt + ":" + password);
}

/** A server-side secret mixed into every password hash, so a copy of the Users tab alone
 * can't be used to guess passwords. Created on first use. */
function pepper_() {
  let pepper = props_().getProperty(PEPPER_PROPERTY);
  if (!pepper) {
    pepper = newSecret_();
    props_().setProperty(PEPPER_PROPERTY, pepper);
  }
  return pepper;
}

function newSecret_() {
  return Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
}

function sha256Hex_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return bytes.map(b => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");
}

/* ---------- load ---------- */

function load_() {
  const result = {};
  DATA_TABS.forEach(tab => (result[tab] = readTab_(tab).map(r => r.record)));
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
  if (value instanceof Date) return Utilities.formatDate(value, tz, DATETIME_COLUMNS.indexOf(name) >= 0 ? "yyyy-MM-dd HH:mm" : "yyyy-MM-dd");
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

/** Deposit and note of a current stay. */
function saveStay_(input) {
  const stay = findRow_("stays", String(input.StayId || "")).record;
  const changes = {StayId: stay.StayId};
  if ("Deposit" in input) {
    const deposit = input.Deposit === "" || input.Deposit === null || input.Deposit === undefined ? null : input.Deposit;
    if (deposit !== null) requireNumber_(deposit, "Deposit");
    changes.Deposit = deposit === null ? null : Number(deposit);
  }
  if ("Deposit status" in input) {
    const status = String(input["Deposit status"] || "");
    if (status && DEPOSIT_STATUSES.indexOf(status) < 0) fail_("invalid_status", "Deposit status must be Held or Returned");
    changes["Deposit status"] = status;
  }
  if ("Note" in input) changes.Note = String(input.Note || "").trim();
  upsert_("stays", changes);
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
  const deposit = stayInput.Deposit === "" || stayInput.Deposit === null || stayInput.Deposit === undefined ? null : stayInput.Deposit;
  if (deposit !== null) requireNumber_(deposit, "Deposit");
  const people = tenantInputs.map(t => pick_("tenants", t)).filter(t => String(t.Name || "").trim());
  if (!people.length) fail_("no_tenants", "Add at least one tenant");

  const stay = upsert_("stays", {RoomId: room.RoomId, Room: room.Room, "Due day": Number(stayInput["Due day"]),
    "Start month": stayInput["Start month"], "End month": "", Status: "Active", Note: stayInput.Note || "",
    Deposit: deposit === null ? null : Number(deposit), "Deposit status": deposit ? "Held" : ""});
  people.forEach((t, i) => {
    delete t.TenantId;
    upsert_("tenants", Object.assign(t, {StayId: stay.StayId, RoomId: room.RoomId, Room: room.Room, Person: i + 1}));
  });
  upsert_("rooms", Object.assign({}, room, {Status: "Occupied", "Due day": Number(stayInput["Due day"])}));
}

function moveToHistory_(stayId, endMonth, depositStatus) {
  if (!MONTH.test(endMonth)) fail_("invalid_month", "End month must look like 2026-12");
  if (depositStatus && DEPOSIT_STATUSES.indexOf(depositStatus) < 0) fail_("invalid_status", "Deposit status must be Held or Returned");
  const stayRow = findRow_("stays", stayId);
  const stay = Object.assign({}, stayRow.record, {"End month": endMonth, Status: "History"});
  if (depositStatus) stay["Deposit status"] = depositStatus;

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
  const merged = Object.assign({}, hit.record, record);
  writeRecords_(tab, hit.rowNumber, [merged]);
  return merged;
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

/** Writes whole rows; stamps who changed them and when, in the tabs that have those columns. */
function writeRecords_(tab, startRow, records) {
  forgetTab_(tab);
  const sheet = sheetFor_(tab);
  const headers = headersOf_(sheet, tab);
  const stamped = headers.indexOf("Updated by") >= 0
    ? records.map(rec => Object.assign({}, rec, {"Updated by": currentUserName_(), "Updated at": new Date()}))
    : records;
  const range = sheet.getRange(startRow, 1, stamped.length, headers.length);
  range.setValues(stamped.map(rec => headers.map(name => toCell_(name, rec[name]))));
  if (!isBillTab_(tab)) return;
  DERIVED_BILL_COLUMNS.forEach(name => {
    const column = headers.indexOf(name) + 1;
    const formulas = stamped.map((_, i) => [billFormula_(name, headers, startRow + i)]);
    sheet.getRange(startRow, column, stamped.length, 1).setFormulas(formulas);
  });
}

/** One cell, without touching the rest of the row (e.g. "Last login"). */
function writeCell_(tab, row, name, value) {
  forgetTab_(tab);
  const sheet = sheetFor_(tab);
  const column = headersOf_(sheet, tab).indexOf(name) + 1;
  sheet.getRange(row, column, 1, 1).setValues([[toCell_(name, value)]]);
}

function currentUserName_() {
  if (!CURRENT_USER_) return "";
  return CURRENT_USER_.viaKey ? "Owner (key)" : String(CURRENT_USER_.Name || CURRENT_USER_.Username || "");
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
  if (value instanceof Date) return value;
  if (NUMBER_COLUMNS.indexOf(name) >= 0) return Number(value);
  if (DATE_COLUMNS.indexOf(name) >= 0 && ISO_DATE.test(String(value))) return isoToDate_(String(value));
  const stamp = DATETIME_COLUMNS.indexOf(name) >= 0 ? ISO_DATETIME.exec(String(value)) : null;
  if (stamp) return new Date(Number(stamp[1]), Number(stamp[2]) - 1, Number(stamp[3]), Number(stamp[4]), Number(stamp[5]));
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
    if (!(name in input) || DERIVED_BILL_COLUMNS.indexOf(name) >= 0 || AUDIT_COLUMNS.indexOf(name) >= 0) return;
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
  if (created.getMaxColumns() < COLUMNS[tab].length) created.insertColumnsAfter(created.getMaxColumns(), COLUMNS[tab].length - created.getMaxColumns());
  created.getRange(1, 1, 1, COLUMNS[tab].length).setValues([COLUMNS[tab]]);
  created.setFrozenRows(1);
  return created;
}

/** The tab's header row, checked once per request. Columns this script added later are
 * appended to the right automatically; renamed or reordered columns are refused. */
function headersOf_(sheet, tab) {
  const expected = COLUMNS[tab];
  if (HEADERS_OK_[tab]) return expected;
  if (sheet.getMaxColumns() < expected.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), expected.length - sheet.getMaxColumns());
  const headers = sheet.getRange(1, 1, 1, expected.length).getValues()[0].map(h => String(h).trim());
  const first = expected.findIndex((name, i) => headers[i] !== name);
  if (first >= 0) {
    const restEmpty = headers.slice(first).every(h => h === "");
    if (!restEmpty) {
      const wrong = expected.filter((name, i) => headers[i] !== name && headers[i] !== "");
      fail_("headers_changed", "Column headers in " + TABS[tab] + " were changed: " + wrong.join(", "));
    }
    sheet.getRange(1, first + 1, 1, expected.length - first).setValues([expected.slice(first)]);
  }
  HEADERS_OK_[tab] = true;
  return expected;
}
