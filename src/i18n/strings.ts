/* Every word the app shows, in English and Hindi. `hi` must have exactly the same keys as
 * `en` (the type enforces it), so a missing translation is a type error, not a blank label.
 * Values stored in the Sheet (Paid/Due/N/A, Occupied/Vacant, column names) stay English;
 * only their on-screen labels are translated here.
 */
import type { Accent, ThemeMode } from "../app/theme";
import type { PaymentStatus, Role, RoomStatus, TenantField } from "../data/types";

type Text = string;
type Fn<A extends unknown[]> = (...args: A) => string;

export interface Strings {
  monthNames: string[];
  common: { save: Text; cancel: Text; saving: Text; savingHint: Text; retry: Text; edit: Text; delete: Text; call: Text; optional: Text; loadErrorTitle: Text };
  nav: { home: Text; rooms: Text; income: Text; history: Text; settings: Text };
  home: {
    title: Text; monthTotal: Text; left: Text; older: Fn<[string]>; collected: Text; of: Fn<[string]>; toCollect: Text; percent: Fn<[number]>; prevMonth: Text; nextMonth: Text;
    owes: Text; needsBill: Text; paid: Text; vacant: Text; allCollected: Text; allCollectedText: Text;
    daysLate: Fn<[number]>; dueBy: Fn<[string]>; months: Fn<[number]>; whatsapp: Text; markPaid: Text; makeBill: Text;
    reminder: Fn<[string, string, string]>; confirmTitle: Text; confirmYes: Text; received: Text;
    paidUp: Text; noPhone: Text; viewOnly: Text; greeting: Fn<[string]>;
  };
  roomsList: { subtitle: Fn<[number, number]>; perMonth: Fn<[string]> };
  newRoom: { add: Text; title: Text; added: Text };
  install: { title: Fn<[string]>; text: Text; button: Text; iosSteps: Text; installed: Text; installedText: Text; notNow: Text };
  quickBill: {
    lastReading: Fn<[number]>;
    notYet: Text; received: Text; hideDetails: Text;
    inlineLabel: Fn<[string]>; readingPending: Text; generate: Text; generated: Fn<[string, string]>; fullForm: Text; preview: Fn<[string]>; needsRent: Text; readingDown: Fn<[number]>; checkRate: Text; needsStartReading: Text;
  };
  errors: Record<ErrorCode, Text>;
  gate: {
    connectTitle: Text; connectText: Text; keyOnlyText: Text; urlLabel: Text; urlError: Text; keyLabel: Text; keyError: Text; connect: Text;
    chooseTitle: Text; enterTitle: Text; enterText: Text; pinLabel: Text; pinAgain: Text;
    pinDigits: Fn<[number]>; pinMismatch: Text; wrongPin: Text; savePin: Text; unlock: Text; forgotPin: Text;
    loginTitle: Text; loginText: Text; username: Text; password: Text; logIn: Text; loggingIn: Text; useKey: Text; useLogin: Text;
    keyTitle: Text; showPassword: Text; hidePassword: Text; fillBoth: Text;
  };
  payment: Record<PaymentStatus, Text>;
  roomStatus: Record<RoomStatus, Text>;
  rooms: {
    totalDue: Text; nothingDue: Text; thisMonth: Fn<[string]>; occupied: Fn<[number, number]>; missingBills: Fn<[number]>;
    noBillYet: Fn<[string]>; vacantText: Text; addTenants: Text; dueAmount: Fn<[string]>; settled: Text; emptyTitle: Text; emptyText: Text;
  };
  room: {
    statRent: Text; statRate: Text; statDue: Text; dueValue: Fn<[number]>; addMonthBill: Fn<[string]>; pendingPill: Fn<[string]>; options: Text; danger: Text;
    tenants: Text; bills: Text; addBill: Text; noBillsTitle: Text; noBillsText: Text; rate: Fn<[string]>; dueDay: Fn<[number]>;
    since: Fn<[string]>; moveToHistory: Text; roomSettings: Text; vacantTitle: Text; vacantText: Text; notFound: Text;
    pageNotFound: Text; units: Fn<[number]>; noReading: Text; readingWentDown: Text; rent: Text; electricity: Text; person: Fn<[number]>; addTenant: Text;
    markPaid: Text; markedPaid: Text;
  };
  bill: {
    editTitle: Text; month: Text; rent: Text; meterReading: Text; meterHint: Text;
    rate: Text; rentStatus: Text; electricStatus: Text; note: Text; units: Text; charge: Text; total: Text;
    readingDownHint: Text; saved: Text; deleted: Text; deleteTitle: Text; deleteMessage: Text; firstMonthHint: Text;
    payment: Text; more: Text; rentHint: Text; unitsCount: Fn<[number]>; rateHint: Text; lastRent: Fn<[string]>;
    duplicateMonth: Fn<[string]>; highUnits: Fn<[number]>;
    previousReading: Text; previousHint: Text; thisReading: Text; addPrevious: Text;
  };
  tenant: {
    newTitle: Text; sectionPersonal: Text; sectionFamily: Text; saved: Text; nameRequired: Text; fields: Record<TenantField, Text>;
  };
  startStay: {
    moreDetails: Text; lessDetails: Text;
    title: Text; startMonth: Text; dueDay: Text; tenantN: Fn<[number]>; addPerson: Text; removePerson: Text; started: Text; needOne: Text;
  };
  move: { title: Text; endMonth: Text; message: Fn<[string]>; confirm: Text; moved: Text };
  roomSettings: { title: Text; roomName: Text; electricRate: Text; dueDay: Text; notes: Text; saved: Text };
  history: { emptyTitle: Text; emptyText: Text; range: Fn<[string, string]>; billsCount: Fn<[number]>; notFound: Text; readOnly: Text };
  settings: {
    language: Text; security: Text; lockNow: Text; pinOffText: Text; pinOnText: Text; setPin: Text; removePin: Text; pinSet: Text; pinRemoved: Text;
    connection: Text; connected: Text; reload: Text; reloaded: Text; syncing: Text; backupHint: Text;
  };
  account: {
    title: Text; roles: Record<Role, Text>; roleText: Record<Role, Text>; ownerKey: Text; ownerKeyHint: Text;
    logout: Text; logoutTitle: Text; logoutMessage: Text; logoutEverywhere: Text; logoutEverywhereTitle: Text; logoutEverywhereMessage: Text;
    changePassword: Text; currentPassword: Text; newPassword: Text; newPasswordAgain: Text; passwordChanged: Text; passwordMismatch: Text; passwordShort: Fn<[number]>;
  };
  people: {
    title: Text; text: Text; add: Text; edit: Text; name: Text; username: Text; usernameHint: Text; role: Text; password: Text;
    newPassword: Text; newPasswordHint: Text; active: Text; activeOn: Text; activeOff: Text; saved: Text; added: Text;
    shareLink: Text; linkCopied: Text; shareText: Fn<[string, string, string]>; lastLogin: Fn<[string]>; never: Text; off: Text; you: Text;
    logoutDevices: Text; loggedOutDevices: Text; empty: Text; startHere: Text;
  };
  appearance: { title: Text; theme: Text; modes: Record<ThemeMode, Text>; accent: Text; accents: Record<Accent, Text> };
  income: {
    title: Text; calendar: Text; financial: Text; fy: Fn<[number]>; prevYear: Text; nextYear: Text; collected: Text; rent: Text; electricity: Text;
    stillDue: Text; average: Text; byMonth: Text; byRoom: Text; empty: Text; note: Text; ofExpected: Fn<[string]>;
  };
  receipt: { send: Text; title: Text; total: Text; thanks: Text };
  deposit: {
    label: Text; amount: Text; status: Record<"Held" | "Returned", Text>; none: Text; edit: Text; saved: Text; onLeave: Text; returned: Text; kept: Text; stayNote: Text;
  };
  audit: { changed: Fn<[string, string]> };
  update: {
    readyTitle: Text; whatsNewTitle: Text; version: Fn<[string]>; updateNow: Text; later: Text; gotIt: Text; updating: Text;
    fallback: Text; updated: Fn<[string]>; whatsNew: Text; available: Fn<[string]>;
  };
  validation: { required: Text; number: Text; dueDay: Text; month: Text; rateTooHigh: Fn<[string]>; rateNeeded: Text };
}

export type ErrorCode =
  | "unknown" | "unknown_action" | "no_key" | "wrong_key" | "not_found" | "headers_changed" | "room_occupied" | "no_tenants"
  | "duplicate_month" | "invalid_month" | "invalid_number" | "invalid_status" | "invalid_due_day" | "required"
  | "signed_out" | "bad_login" | "locked_out" | "not_allowed" | "invalid_username" | "username_taken" | "weak_password" | "invalid_role" | "cant_change_self"
  | "network" | "timeout" | "http";

export const en: Strings = {
  monthNames: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  common: { save: "Save", cancel: "Cancel", saving: "Saving…", savingHint: "Updating your Google Sheet", retry: "Try again", edit: "Edit", delete: "Delete", call: "Call", optional: "optional", loadErrorTitle: "Couldn't load your data" },
  nav: { home: "Home", rooms: "Rooms", income: "Income", history: "History", settings: "Settings" },
  home: {
    title: "Collection", monthTotal: "This month's total", left: "Still due", older: (a) => `Also ${a} due from earlier months`, collected: "Collected", of: (a) => `of ${a}`, toCollect: "Still to collect", percent: (p) => `${p}% collected`,
    prevMonth: "Previous month", nextMonth: "Next month",
    owes: "To collect", needsBill: "Bill not made yet", paid: "Paid up", vacant: "Empty rooms",
    allCollected: "All collected", allCollectedText: "Nobody owes anything right now.",
    daysLate: (n) => (n === 1 ? "1 day late" : `${n} days late`), dueBy: (d) => `Due ${d}`, months: (n) => `${n} months`,
    whatsapp: "WhatsApp", markPaid: "Received", makeBill: "Make bill",
    reminder: (name, amount, month) => `Hello ${name}, your rent of ${amount} for ${month} is pending. Please pay when you can. Thank you.`,
    confirmTitle: "Mark as received?", confirmYes: "Yes, received",
    received: "Marked as received", paidUp: "Paid", noPhone: "No phone number saved",
    viewOnly: "View only: you can see everything but not change it", greeting: (name) => `Hello, ${name}`,
  },
  roomsList: { subtitle: (o, t) => `${o} of ${t} occupied`, perMonth: (a) => `${a} / month` },
  newRoom: { add: "Add room", title: "New room", added: "Room added" },
  install: {
    title: (name) => `Install ${name}`, text: "Opens from your home screen like an app, full screen.", button: "Install",
    iosSteps: "In Safari, tap Share, then 'Add to Home Screen'.", installed: "App installed", installedText: "You're using the installed app.", notNow: "Not now",
  },
  quickBill: {
    lastReading: (n) => `Last month: ${n}`,
    notYet: "Not yet", received: "Received",
    hideDetails: "Hide details",
    inlineLabel: (m) => `${m} meter reading`, readingPending: "Meter reading pending", generate: "Make bill", generated: (m, total) => `${m} bill made: ${total}`,
    fullForm: "Full form", preview: (total) => `Bill will be ${total}`, needsRent: "First bill: tap Make bill to set the rent",
    readingDown: (n) => `Lower than last month (${n}). Check it, or use Full form.`, checkRate: "Check the electricity rate: tap Make bill", needsStartReading: "Tap Make bill to add last month's reading",
  },
  errors: {
    unknown: "Something went wrong. Try again.",
    unknown_action: "This app is newer than the Sheet script. Update the Apps Script and deploy again.",
    no_key: "The Sheet has no access key yet. Run createAccessKey in the Apps Script editor.",
    wrong_key: "The access key is wrong. Reconnect from Settings with the right key.",
    not_found: "This record has changed in the Sheet. Reload and try again.",
    headers_changed: "Column names in the Sheet were changed. Put them back to the original names.",
    room_occupied: "This room already has tenants. Move them to History first.",
    no_tenants: "Add at least one tenant.",
    duplicate_month: "This month already has a bill.",
    invalid_month: "Choose a valid month.",
    invalid_number: "Amounts and readings must be numbers of 0 or more.",
    invalid_status: "Choose Paid, Due or N/A.",
    invalid_due_day: "Due day must be between 1 and 31.",
    required: "Fill in the required fields.",
    network: "Couldn't reach the Sheet. Check the internet and try again.",
    timeout: "The Sheet took too long to answer. Try again.",
    http: "The Sheet didn't answer. Try again.",
    signed_out: "You were logged out. Log in again.",
    bad_login: "Wrong username or password.",
    locked_out: "Too many wrong tries. Wait 15 minutes and try again.",
    not_allowed: "You don't have permission to do this.",
    invalid_username: "Username: 3 to 24 small letters or numbers (dot, dash and underscore are fine).",
    username_taken: "That username is already used.",
    weak_password: "Password must have at least 6 characters.",
    invalid_role: "Choose Owner, Editor or Viewer.",
    cant_change_self: "You can't remove your own Owner role or switch yourself off.",
  },
  gate: {
    connectTitle: "Connect your Google Sheet", connectText: "Both values come from the Apps Script setup (see the README). They stay on this device only.",
    keyOnlyText: "Enter the access key from the Apps Script editor. You only do this once on this device.",
    urlLabel: "Web app URL", urlError: "Paste the web app URL that ends in /exec", keyLabel: "Access key", keyError: "Paste the access key from the Apps Script editor", connect: "Connect",
    chooseTitle: "Choose a PIN",
    enterTitle: "Enter your PIN", enterText: "Tenant details are locked.", pinLabel: "PIN", pinAgain: "PIN again",
    pinDigits: (n) => `Enter ${n} digits`, pinMismatch: "The two PINs don't match", wrongPin: "Wrong PIN", savePin: "Save PIN", unlock: "Unlock",
    forgotPin: "Forgot PIN? Log in again",
    loginTitle: "Welcome back", loginText: "Log in with the username and password the owner gave you.", username: "Username", password: "Password",
    logIn: "Log in", loggingIn: "Logging in…", useKey: "Owner? Use the access key", useLogin: "Log in with a username instead",
    keyTitle: "Owner access key", showPassword: "Show password", hidePassword: "Hide password", fillBoth: "Enter your username and password",
  },
  payment: { Paid: "Paid", Due: "Due", "N/A": "N/A" },
  roomStatus: { Occupied: "Occupied", Vacant: "Vacant" },
  rooms: {
    totalDue: "Still to collect", nothingDue: "Everything is paid", thisMonth: (m) => `${m} bills`, occupied: (o, t) => `${o} of ${t} rooms occupied`,
    missingBills: (n) => (n === 1 ? "1 room has no bill for this month" : `${n} rooms have no bill for this month`),
    noBillYet: (m) => `No bill for ${m} yet`, vacantText: "No tenants right now", addTenants: "Add tenants", dueAmount: (a) => `${a} due`, settled: "Paid up",
    emptyTitle: "No rooms yet", emptyText: "Add your first room to start.",
  },
  room: {
    statRent: "Rent", statRate: "Per unit", statDue: "Due date", dueValue: (d) => `Day ${d}`, addMonthBill: (m) => `Add ${m} bill`,
    pendingPill: (a) => `${a} due`, options: "Room options", danger: "Tenants leaving",
    tenants: "Tenants", bills: "Monthly bills", addBill: "Add month", noBillsTitle: "No bills yet", noBillsText: "Add the first month's rent and meter reading.",
    rate: (r) => `${r} per unit`, dueDay: (d) => `Due on day ${d}`, since: (m) => `Since ${m}`, moveToHistory: "Move to History", roomSettings: "Room settings",
    vacantTitle: "This room is empty", vacantText: "Add the new tenants to start their monthly bills.", notFound: "This room isn't in the Sheet any more.",
    pageNotFound: "This page doesn't exist.", units: (u) => `${u} units`, noReading: "No reading", readingWentDown: "Reading is lower than last month", rent: "Rent", electricity: "Electricity",
    person: (n) => `Person ${n}`, addTenant: "Add person", markPaid: "Mark paid", markedPaid: "Marked as paid",
  },
  bill: {
    editTitle: "Edit bill", month: "Month", rent: "Rent", meterReading: "Meter reading", meterHint: "Leave empty if not read yet",
    rate: "Electricity / unit", rentStatus: "Rent", electricStatus: "Electricity", note: "Note",
    units: "Units used", charge: "Electricity", total: "Total", readingDownHint: "This reading is lower than last month's, so no electricity is charged. Check it.",
    saved: "Bill saved", deleted: "Bill deleted", deleteTitle: "Delete this bill?", deleteMessage: "It will be removed from the Sheet. This can't be undone.",
    firstMonthHint: "First month: electricity starts from next month's reading.",
    payment: "Payment", more: "Rent & electricity paid separately? Add a note", rentHint: "Monthly rent for this room", unitsCount: (n) => `${n} units`,
    rateHint: "Price of 1 unit, usually ₹5–15", lastRent: (amount) => `Last month: ${amount}`,
    duplicateMonth: (m) => `${m} already has a bill`, highUnits: (n) => `${n} units in one month is unusually high. Check the reading.`,
    previousReading: "Last month's reading", previousHint: "From your notebook. Empty for a new meter.",
    thisReading: "This month's reading", addPrevious: "Add last month's reading to charge it",
  },
  tenant: {
    newTitle: "New person", sectionPersonal: "Personal details", sectionFamily: "Family", saved: "Details saved", nameRequired: "Name is required",
    fields: {
      Name: "Name", Phone: "Phone", "Phone 2": "Second phone", Email: "Email", Aadhaar: "Aadhaar", PAN: "PAN", Address: "Address", City: "City",
      Purpose: "Purpose of stay", College: "School / college", "Father name": "Father's name", "Father phone": "Father's phone",
      "Father Aadhaar": "Father's Aadhaar", "Father address": "Father's address", "Mother name": "Mother's name", "Mother phone": "Mother's phone",
      "Mother Aadhaar": "Mother's Aadhaar", "Mother address": "Mother's address",
    },
  },
  startStay: {
    moreDetails: "Add more details (Aadhaar, address…)", lessDetails: "Fewer details",
    title: "Add tenants", startMonth: "Starting month", dueDay: "Rent due day", tenantN: (n) => `Person ${n}`, addPerson: "Add another person",
    removePerson: "Remove", started: "Tenants added", needOne: "Enter at least one name",
  },
  move: {
    title: "Move to History", endMonth: "Last month of stay", confirm: "Move to History", moved: "Moved to History. The room is now empty.",
    message: (names) => `${names} and all their bills will move to History. The room will show as empty.`,
  },
  roomSettings: { title: "Room settings", roomName: "Room name", electricRate: "Electricity rate / unit", dueDay: "Rent due day", notes: "Notes", saved: "Room saved" },
  history: {
    emptyTitle: "No past tenants", emptyText: "When tenants leave, use Move to History on their room. They will show up here.",
    range: (a, b) => `${a} – ${b}`, billsCount: (n) => (n === 1 ? "1 bill" : `${n} bills`), notFound: "This stay isn't in History.", readOnly: "Past stay: read only",
  },
  settings: {
    language: "Language", security: "PIN lock", lockNow: "Lock now", pinOffText: "Off. The app opens without a PIN on this device.",
    pinOnText: "On. The PIN is asked when the app opens.", setPin: "Set a PIN", removePin: "Turn off PIN", pinSet: "PIN turned on", pinRemoved: "PIN turned off",
    connection: "Google Sheet", connected: "Connected", reload: "Reload data", reloaded: "Data reloaded", syncing: "Syncing…",
    backupHint: "Weekly backups: in Apps Script, run setUpWeeklyBackup once.",
  },
  account: {
    title: "Account", roles: { Owner: "Owner", Editor: "Editor", Viewer: "Viewer" },
    roleText: { Owner: "Can change everything and manage people", Editor: "Can add bills, tenants and rooms", Viewer: "Can see everything but not change it" },
    ownerKey: "Logged in with the owner access key", ownerKeyHint: "Add yourself under People and log in with a password, so your changes show your name.",
    logout: "Log out", logoutTitle: "Log out of this device?", logoutMessage: "Your data stays in the Sheet. Log in again with your username and password.",
    logoutEverywhere: "Log out on all my devices", logoutEverywhereTitle: "Log out everywhere?", logoutEverywhereMessage: "Every phone and computer logged in as you will need the password again, this one too.",
    changePassword: "Change password", currentPassword: "Current password", newPassword: "New password", newPasswordAgain: "New password again",
    passwordChanged: "Password changed. Your other devices were logged out.", passwordMismatch: "The two passwords don't match", passwordShort: (n) => `At least ${n} characters`,
  },
  people: {
    title: "People", text: "Who can open the app, and what they can do.", add: "Add person", edit: "Edit person", name: "Name",
    username: "Username", usernameHint: "Small letters and numbers, like priya", role: "Role", password: "Password",
    newPassword: "New password", newPasswordHint: "Leave empty to keep their current password", active: "Can log in",
    activeOn: "Yes", activeOff: "Switched off", saved: "Saved", added: "Person added",
    shareLink: "Share login link", linkCopied: "Login link copied",
    shareText: (name, link, username) => `Hi ${name}, open RentBook here: ${link}\nUsername: ${username}\nI'll tell you the password separately.`,
    lastLogin: (d) => `Last login ${d}`, never: "Not logged in yet", off: "Switched off", you: "You",
    logoutDevices: "Log out their devices", loggedOutDevices: "Logged out of all their devices",
    empty: "Nobody added yet.", startHere: "Add yourself first as Owner, then log in with your own password.",
  },
  appearance: {
    title: "Appearance", theme: "Theme", modes: { system: "Auto", light: "Light", dark: "Dark" }, accent: "Accent colour",
    accents: { indigo: "Indigo", ocean: "Ocean", emerald: "Emerald", plum: "Plum", saffron: "Saffron", graphite: "Graphite" },
  },
  income: {
    title: "Income", calendar: "Jan–Dec", financial: "Apr–Mar", fy: (y) => `FY ${y}–${String(y + 1).slice(2)}`, prevYear: "Previous year", nextYear: "Next year",
    collected: "Collected", rent: "Rent", electricity: "Electricity", stillDue: "Still due", average: "Avg / month",
    byMonth: "Month by month", byRoom: "By room", empty: "No bills in this period yet.",
    note: "Counted by bill month, including tenants who have left.", ofExpected: (a) => `of ${a} billed`,
  },
  receipt: { send: "Send receipt", title: "Payment received", total: "Total received", thanks: "Thank you!" },
  deposit: {
    label: "Deposit", amount: "Security deposit", status: { Held: "Held", Returned: "Returned" }, none: "None", edit: "Stay details", saved: "Saved",
    onLeave: "Deposit", returned: "Returned", kept: "Not returned yet", stayNote: "Note",
  },
  audit: { changed: (name, when) => `Last changed by ${name} · ${when}` },
  update: {
    readyTitle: "New version ready", whatsNewTitle: "What's new", version: (v) => `Version ${v}`, updateNow: "Update now", later: "Later",
    gotIt: "Got it", updating: "Updating…", fallback: "Small fixes and improvements.", updated: (v) => `Updated to version ${v}`,
    whatsNew: "What's new", available: (v) => `Version ${v} is ready`,
  },
  validation: {
    required: "Required", number: "Enter a number", dueDay: "1 to 31", month: "Choose a month",
    rateTooHigh: (max) => `Too high for 1 unit (max ${max}). Is this the rent?`, rateNeeded: "Needed to charge electricity",
  },
};

export const hi: Strings = {
  monthNames: ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सित", "अक्टू", "नव", "दिस"],
  common: { save: "सेव करें", cancel: "रद्द करें", saving: "सेव हो रहा है…", savingHint: "Google शीट में सेव हो रहा है", retry: "फिर से कोशिश करें", edit: "बदलें", delete: "हटाएँ", call: "कॉल करें", optional: "ज़रूरी नहीं", loadErrorTitle: "डेटा लोड नहीं हो सका" },
  nav: { home: "होम", rooms: "कमरे", income: "आमदनी", history: "पुराने", settings: "सेटिंग्स" },
  home: {
    title: "वसूली", monthTotal: "इस महीने का कुल", left: "बाकी", older: (a) => `पिछले महीनों का ${a} भी बाकी`, collected: "आया", of: (a) => `${a} में से`, toCollect: "वसूलना बाकी", percent: (p) => `${p}% आ गया`,
    prevMonth: "पिछला महीना", nextMonth: "अगला महीना",
    owes: "वसूलना है", needsBill: "बिल बनाना बाकी", paid: "जमा हो गया", vacant: "खाली कमरे",
    allCollected: "सब आ गया", allCollectedText: "अभी किसी का कुछ बाकी नहीं है।",
    daysLate: (n) => `${n} दिन लेट`, dueBy: (d) => `${d} तक`, months: (n) => `${n} महीने`,
    whatsapp: "WhatsApp", markPaid: "मिल गया", makeBill: "बिल बनाएँ",
    reminder: (name, amount, month) => `नमस्ते ${name}, ${month} का किराया ${amount} बाकी है। कृपया जल्दी जमा कर दें। धन्यवाद।`,
    confirmTitle: "पैसा मिल गया?", confirmYes: "हाँ, मिल गया",
    received: "जमा हो गया", paidUp: "जमा", noPhone: "फ़ोन नंबर सेव नहीं है",
    viewOnly: "सिर्फ़ देखने के लिए: आप सब देख सकते हैं, बदल नहीं सकते", greeting: (name) => `नमस्ते, ${name}`,
  },
  roomsList: { subtitle: (o, t) => `${t} में से ${o} भरे हैं`, perMonth: (a) => `${a} / महीना` },
  newRoom: { add: "कमरा जोड़ें", title: "नया कमरा", added: "कमरा जुड़ गया" },
  install: {
    title: (name) => `${name} इंस्टॉल करें`, text: "होम स्क्रीन से ऐप की तरह, पूरी स्क्रीन पर खुलेगा।", button: "इंस्टॉल",
    iosSteps: "Safari में Share दबाएँ, फिर 'Add to Home Screen'।", installed: "ऐप इंस्टॉल है", installedText: "आप इंस्टॉल किया हुआ ऐप चला रहे हैं।", notNow: "अभी नहीं",
  },
  quickBill: {
    lastReading: (n) => `पिछले महीने: ${n}`,
    notYet: "अभी नहीं", received: "मिल गया",
    hideDetails: "कम दिखाएँ",
    inlineLabel: (m) => `${m} की मीटर रीडिंग`, readingPending: "बिजली की रीडिंग बाकी", generate: "बिल बनाएँ", generated: (m, total) => `${m} का बिल बन गया: ${total}`,
    fullForm: "पूरा फ़ॉर्म", preview: (total) => `बिल ${total} बनेगा`, needsRent: "पहला बिल: किराया भरने के लिए बिल बनाएँ दबाएँ",
    readingDown: (n) => `पिछले महीने (${n}) से कम है। जाँच लें, या पूरा फ़ॉर्म खोलें।`, checkRate: "बिजली रेट जाँचें: बिल बनाएँ दबाएँ", needsStartReading: "पिछली रीडिंग डालने के लिए बिल बनाएँ दबाएँ",
  },
  errors: {
    unknown: "कुछ गड़बड़ हो गई। फिर से कोशिश करें।",
    unknown_action: "ऐप शीट की स्क्रिप्ट से नया है। Apps Script अपडेट करके फिर से डिप्लॉय करें।",
    no_key: "शीट में अभी एक्सेस की नहीं है। Apps Script एडिटर में createAccessKey चलाएँ।",
    wrong_key: "एक्सेस की गलत है। सेटिंग्स से सही की के साथ फिर से जोड़ें।",
    not_found: "यह रिकॉर्ड शीट में बदल गया है। रीलोड करके फिर कोशिश करें।",
    headers_changed: "शीट में कॉलम के नाम बदल गए हैं। उन्हें पहले जैसा कर दें।",
    room_occupied: "इस कमरे में पहले से किरायेदार हैं। पहले उन्हें पुराने किरायेदारों में भेजें।",
    no_tenants: "कम से कम एक किरायेदार जोड़ें।",
    duplicate_month: "इस महीने का बिल पहले से है।",
    invalid_month: "सही महीना चुनें।",
    invalid_number: "रकम और रीडिंग 0 या उससे ज़्यादा की संख्या होनी चाहिए।",
    invalid_status: "जमा, बाकी या लागू नहीं में से चुनें।",
    invalid_due_day: "किराये की तारीख 1 से 31 के बीच होनी चाहिए।",
    required: "ज़रूरी जानकारी भरें।",
    network: "शीट से जुड़ नहीं सके। इंटरनेट देखें और फिर कोशिश करें।",
    timeout: "शीट ने जवाब देने में बहुत देर लगाई। फिर कोशिश करें।",
    http: "शीट ने जवाब नहीं दिया। फिर कोशिश करें।",
    signed_out: "आप लॉग आउट हो गए। फिर से लॉग इन करें।",
    bad_login: "यूज़रनेम या पासवर्ड गलत है।",
    locked_out: "बहुत बार गलत कोशिश हुई। 15 मिनट बाद फिर कोशिश करें।",
    not_allowed: "आपको यह करने की अनुमति नहीं है।",
    invalid_username: "यूज़रनेम: 3 से 24 छोटे अक्षर या अंक (डॉट, डैश और अंडरस्कोर चलेंगे)।",
    username_taken: "यह यूज़रनेम पहले से लिया हुआ है।",
    weak_password: "पासवर्ड कम से कम 6 अक्षर का होना चाहिए।",
    invalid_role: "मालिक, एडिटर या व्यूअर चुनें।",
    cant_change_self: "आप अपना मालिक का रोल नहीं हटा सकते, न खुद को बंद कर सकते हैं।",
  },
  gate: {
    connectTitle: "अपनी Google शीट जोड़ें", connectText: "दोनों जानकारी Apps Script सेटअप से मिलेगी (README देखें)। ये सिर्फ़ इसी फ़ोन में रहेंगी।",
    keyOnlyText: "Apps Script एडिटर वाली एक्सेस की डालें। इस फ़ोन पर यह सिर्फ़ एक बार करना है।",
    urlLabel: "वेब ऐप URL", urlError: "/exec पर खत्म होने वाला वेब ऐप URL डालें", keyLabel: "एक्सेस की", keyError: "Apps Script एडिटर वाली एक्सेस की डालें", connect: "जोड़ें",
    chooseTitle: "PIN चुनें",
    enterTitle: "अपना PIN डालें", enterText: "किरायेदारों की जानकारी लॉक है।", pinLabel: "PIN", pinAgain: "PIN दोबारा",
    pinDigits: (n) => `${n} अंक डालें`, pinMismatch: "दोनों PIN एक जैसे नहीं हैं", wrongPin: "गलत PIN", savePin: "PIN सेव करें", unlock: "खोलें",
    forgotPin: "PIN भूल गए? फिर से लॉग इन करें",
    loginTitle: "फिर से स्वागत है", loginText: "मालिक ने जो यूज़रनेम और पासवर्ड दिया है, उससे लॉग इन करें।", username: "यूज़रनेम", password: "पासवर्ड",
    logIn: "लॉग इन", loggingIn: "लॉग इन हो रहा है…", useKey: "मालिक हैं? एक्सेस की से खोलें", useLogin: "यूज़रनेम से लॉग इन करें",
    keyTitle: "मालिक की एक्सेस की", showPassword: "पासवर्ड दिखाएँ", hidePassword: "पासवर्ड छिपाएँ", fillBoth: "यूज़रनेम और पासवर्ड डालें",
  },
  payment: { Paid: "जमा", Due: "बाकी", "N/A": "लागू नहीं" },
  roomStatus: { Occupied: "भरा हुआ", Vacant: "खाली" },
  rooms: {
    totalDue: "वसूलना बाकी", nothingDue: "सब जमा हो गया", thisMonth: (m) => `${m} के बिल`, occupied: (o, t) => `${t} में से ${o} कमरे भरे हैं`,
    missingBills: (n) => `${n} कमरों का इस महीने का बिल नहीं बना`,
    noBillYet: (m) => `${m} का बिल अभी नहीं बना`, vacantText: "अभी कोई किरायेदार नहीं", addTenants: "किरायेदार जोड़ें", dueAmount: (a) => `${a} बाकी`, settled: "सब जमा",
    emptyTitle: "अभी कोई कमरा नहीं", emptyText: "शुरू करने के लिए पहला कमरा जोड़ें।",
  },
  room: {
    statRent: "किराया", statRate: "प्रति यूनिट", statDue: "तारीख", dueValue: (d) => `${d} तारीख`, addMonthBill: (m) => `${m} का बिल बनाएँ`,
    pendingPill: (a) => `${a} बाकी`, options: "कमरे के विकल्प", danger: "किरायेदार जा रहे हैं",
    tenants: "किरायेदार", bills: "महीने के बिल", addBill: "महीना जोड़ें", noBillsTitle: "अभी कोई बिल नहीं", noBillsText: "पहले महीने का किराया और मीटर रीडिंग जोड़ें।",
    rate: (r) => `${r} प्रति यूनिट`, dueDay: (d) => `हर महीने ${d} तारीख को`, since: (m) => `${m} से`, moveToHistory: "पुराने किरायेदारों में भेजें", roomSettings: "कमरे की सेटिंग",
    vacantTitle: "यह कमरा खाली है", vacantText: "नए किरायेदार जोड़ें ताकि उनके महीने के बिल शुरू हों।", notFound: "यह कमरा अब शीट में नहीं है।",
    pageNotFound: "यह पेज मौजूद नहीं है।", units: (u) => `${u} यूनिट`, noReading: "रीडिंग नहीं", readingWentDown: "रीडिंग पिछले महीने से कम है", rent: "किराया", electricity: "बिजली",
    person: (n) => `व्यक्ति ${n}`, addTenant: "व्यक्ति जोड़ें", markPaid: "जमा करें", markedPaid: "जमा हो गया",
  },
  bill: {
    editTitle: "बिल बदलें", month: "महीना", rent: "किराया", meterReading: "मीटर रीडिंग", meterHint: "अभी रीडिंग नहीं ली तो खाली छोड़ें",
    rate: "बिजली / यूनिट", rentStatus: "किराया", electricStatus: "बिजली", note: "नोट",
    units: "खर्च यूनिट", charge: "बिजली", total: "कुल", readingDownHint: "यह रीडिंग पिछले महीने से कम है, इसलिए बिजली नहीं जोड़ी गई। एक बार जाँच लें।",
    saved: "बिल सेव हो गया", deleted: "बिल हटा दिया", deleteTitle: "यह बिल हटाएँ?", deleteMessage: "यह शीट से हट जाएगा। इसे वापस नहीं ला सकते।",
    firstMonthHint: "पहला महीना: बिजली अगले महीने की रीडिंग से जुड़ेगी।",
    payment: "भुगतान", more: "किराया और बिजली अलग से जमा? नोट जोड़ें", rentHint: "इस कमरे का मासिक किराया", unitsCount: (n) => `${n} यूनिट`,
    rateHint: "1 यूनिट का दाम, आमतौर पर ₹5–15", lastRent: (amount) => `पिछले महीने: ${amount}`,
    duplicateMonth: (m) => `${m} का बिल पहले से बना है`, highUnits: (n) => `एक महीने में ${n} यूनिट बहुत ज़्यादा है। रीडिंग जाँच लें।`,
    previousReading: "पिछले महीने की रीडिंग", previousHint: "अपनी कॉपी से। नया मीटर हो तो खाली छोड़ें।",
    thisReading: "इस महीने की रीडिंग", addPrevious: "बिजली जोड़ने के लिए पिछली रीडिंग डालें",
  },
  tenant: {
    newTitle: "नया व्यक्ति", sectionPersonal: "व्यक्तिगत जानकारी", sectionFamily: "परिवार", saved: "जानकारी सेव हो गई", nameRequired: "नाम ज़रूरी है",
    fields: {
      Name: "नाम", Phone: "फ़ोन", "Phone 2": "दूसरा फ़ोन", Email: "ईमेल", Aadhaar: "आधार", PAN: "पैन", Address: "पता", City: "शहर",
      Purpose: "रहने का कारण", College: "स्कूल / कॉलेज", "Father name": "पिता का नाम", "Father phone": "पिता का फ़ोन",
      "Father Aadhaar": "पिता का आधार", "Father address": "पिता का पता", "Mother name": "माता का नाम", "Mother phone": "माता का फ़ोन",
      "Mother Aadhaar": "माता का आधार", "Mother address": "माता का पता",
    },
  },
  startStay: {
    moreDetails: "और जानकारी (आधार, पता…)", lessDetails: "कम जानकारी",
    title: "किरायेदार जोड़ें", startMonth: "किस महीने से", dueDay: "किराये की तारीख", tenantN: (n) => `व्यक्ति ${n}`, addPerson: "एक और व्यक्ति जोड़ें",
    removePerson: "हटाएँ", started: "किरायेदार जुड़ गए", needOne: "कम से कम एक नाम डालें",
  },
  move: {
    title: "पुराने किरायेदारों में भेजें", endMonth: "रहने का आखिरी महीना", confirm: "भेजें", moved: "पुराने किरायेदारों में भेज दिया। कमरा अब खाली है।",
    message: (names) => `${names} और उनके सारे बिल पुराने किरायेदारों में चले जाएँगे। कमरा खाली दिखेगा।`,
  },
  roomSettings: { title: "कमरे की सेटिंग", roomName: "कमरे का नाम", electricRate: "बिजली रेट / यूनिट", dueDay: "किराये की तारीख", notes: "नोट", saved: "कमरा सेव हो गया" },
  history: {
    emptyTitle: "कोई पुराना किरायेदार नहीं", emptyText: "किरायेदार जाने पर उनके कमरे में 'पुराने किरायेदारों में भेजें' दबाएँ। वे यहाँ दिखेंगे।",
    range: (a, b) => `${a} – ${b}`, billsCount: (n) => `${n} बिल`, notFound: "यह रिकॉर्ड पुराने किरायेदारों में नहीं है।", readOnly: "पुराना रिकॉर्ड: सिर्फ़ देखने के लिए",
  },
  settings: {
    language: "भाषा", security: "PIN लॉक", lockNow: "अभी लॉक करें", pinOffText: "बंद है। इस फ़ोन पर ऐप बिना PIN के खुलता है।",
    pinOnText: "चालू है। ऐप खोलते समय PIN पूछा जाएगा।", setPin: "PIN लगाएँ", removePin: "PIN हटाएँ", pinSet: "PIN चालू हो गया", pinRemoved: "PIN हटा दिया",
    connection: "Google शीट", connected: "जुड़ा हुआ है", reload: "डेटा रीलोड करें", reloaded: "डेटा रीलोड हो गया", syncing: "सिंक हो रहा है…",
    backupHint: "हर हफ़्ते बैकअप: Apps Script में एक बार setUpWeeklyBackup चलाएँ।",
  },
  account: {
    title: "खाता", roles: { Owner: "मालिक", Editor: "एडिटर", Viewer: "व्यूअर" },
    roleText: { Owner: "सब कुछ बदल सकते हैं और लोगों को जोड़ सकते हैं", Editor: "बिल, किरायेदार और कमरे जोड़ सकते हैं", Viewer: "सब देख सकते हैं, बदल नहीं सकते" },
    ownerKey: "मालिक की एक्सेस की से लॉग इन", ownerKeyHint: "'लोग' में खुद को जोड़ें और पासवर्ड से लॉग इन करें, ताकि आपके बदलाव आपके नाम से दिखें।",
    logout: "लॉग आउट", logoutTitle: "इस फ़ोन से लॉग आउट करें?", logoutMessage: "आपका डेटा शीट में ही रहेगा। अपने यूज़रनेम और पासवर्ड से फिर लॉग इन करें।",
    logoutEverywhere: "मेरे सभी फ़ोन से लॉग आउट", logoutEverywhereTitle: "हर जगह से लॉग आउट करें?", logoutEverywhereMessage: "आपके नाम से लॉग इन हर फ़ोन और कंप्यूटर को फिर से पासवर्ड चाहिए होगा, इसे भी।",
    changePassword: "पासवर्ड बदलें", currentPassword: "अभी का पासवर्ड", newPassword: "नया पासवर्ड", newPasswordAgain: "नया पासवर्ड दोबारा",
    passwordChanged: "पासवर्ड बदल गया। आपके बाकी फ़ोन लॉग आउट हो गए।", passwordMismatch: "दोनों पासवर्ड एक जैसे नहीं हैं", passwordShort: (n) => `कम से कम ${n} अक्षर`,
  },
  people: {
    title: "लोग", text: "कौन ऐप खोल सकता है, और क्या कर सकता है।", add: "व्यक्ति जोड़ें", edit: "व्यक्ति बदलें", name: "नाम",
    username: "यूज़रनेम", usernameHint: "छोटे अक्षर और अंक, जैसे priya", role: "रोल", password: "पासवर्ड",
    newPassword: "नया पासवर्ड", newPasswordHint: "पुराना पासवर्ड रखने के लिए खाली छोड़ें", active: "लॉग इन कर सकते हैं",
    activeOn: "हाँ", activeOff: "बंद", saved: "सेव हो गया", added: "व्यक्ति जुड़ गया",
    shareLink: "लॉग इन लिंक भेजें", linkCopied: "लॉग इन लिंक कॉपी हो गया",
    shareText: (name, link, username) => `नमस्ते ${name}, RentBook यहाँ खोलें: ${link}\nयूज़रनेम: ${username}\nपासवर्ड मैं अलग से बताऊँगा।`,
    lastLogin: (d) => `आखिरी लॉग इन ${d}`, never: "अभी तक लॉग इन नहीं किया", off: "बंद", you: "आप",
    logoutDevices: "इनके सभी फ़ोन से लॉग आउट", loggedOutDevices: "सभी फ़ोन से लॉग आउट कर दिया",
    empty: "अभी कोई नहीं जोड़ा।", startHere: "पहले खुद को मालिक के रूप में जोड़ें, फिर अपने पासवर्ड से लॉग इन करें।",
  },
  appearance: {
    title: "रूप-रंग", theme: "थीम", modes: { system: "ऑटो", light: "लाइट", dark: "डार्क" }, accent: "रंग",
    accents: { indigo: "इंडिगो", ocean: "नीला", emerald: "हरा", plum: "बैंगनी", saffron: "केसरिया", graphite: "ग्रेफ़ाइट" },
  },
  income: {
    title: "आमदनी", calendar: "जन–दिस", financial: "अप्रै–मार्च", fy: (y) => `वित्त वर्ष ${y}–${String(y + 1).slice(2)}`, prevYear: "पिछला साल", nextYear: "अगला साल",
    collected: "आया", rent: "किराया", electricity: "बिजली", stillDue: "बाकी", average: "औसत / महीना",
    byMonth: "महीने के हिसाब से", byRoom: "कमरे के हिसाब से", empty: "इस समय के कोई बिल नहीं हैं।",
    note: "बिल के महीने के हिसाब से, गए हुए किरायेदारों समेत।", ofExpected: (a) => `${a} के बिल में से`,
  },
  receipt: { send: "रसीद भेजें", title: "पैसा मिल गया", total: "कुल मिला", thanks: "धन्यवाद!" },
  deposit: {
    label: "जमानत", amount: "जमानत राशि", status: { Held: "रखी है", Returned: "लौटा दी" }, none: "नहीं", edit: "किराये की जानकारी", saved: "सेव हो गया",
    onLeave: "जमानत", returned: "लौटा दी", kept: "अभी नहीं लौटाई", stayNote: "नोट",
  },
  audit: { changed: (name, when) => `आखिरी बदलाव ${name} · ${when}` },
  update: {
    readyTitle: "नया वर्ज़न आ गया", whatsNewTitle: "नया क्या है", version: (v) => `वर्ज़न ${v}`, updateNow: "अभी अपडेट करें", later: "बाद में",
    gotIt: "ठीक है", updating: "अपडेट हो रहा है…", fallback: "छोटे सुधार और बेहतरी।", updated: (v) => `वर्ज़न ${v} में अपडेट हो गया`,
    whatsNew: "नया क्या है", available: (v) => `वर्ज़न ${v} तैयार है`,
  },
  validation: {
    required: "ज़रूरी है", number: "संख्या डालें", dueDay: "1 से 31", month: "महीना चुनें",
    rateTooHigh: (max) => `1 यूनिट के लिए बहुत ज़्यादा (अधिकतम ${max})। कहीं यह किराया तो नहीं?`, rateNeeded: "बिजली जोड़ने के लिए ज़रूरी",
  },
};
