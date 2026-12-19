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
    reminder: Fn<[string, string, string]>; reminderUpi: Fn<[string]>; confirmTitle: Text; confirmYes: Text; received: Text;
    paidUp: Text; noPhone: Text; viewOnly: Text; greeting: Fn<[string]>;
  };
  roomsList: { subtitle: Fn<[number, number]>; perMonth: Fn<[string]>; otherRooms: Text };
  newRoom: { add: Text; title: Text; added: Text };
  install: { title: Fn<[string]>; text: Text; button: Text; iosSteps: Text; installed: Text; installedText: Text; notNow: Text };
  shareApp: { title: Fn<[string]>; text: Text; share: Text; copy: Text; copied: Text; qr: Text; qrTitle: Text; qrText: Text; message: Fn<[string]> };
  quickBill: {
    lastReading: Fn<[number]>;
    notYet: Text; received: Text; hideDetails: Text;
    inlineLabel: Fn<[string]>; readingPending: Text; generate: Text; generated: Fn<[string, string]>; fullForm: Text; preview: Fn<[string]>; needsRent: Text; readingDown: Fn<[number]>; checkRate: Text; needsStartReading: Text;
  };
  errors: Record<ErrorCode, Text>;
  gate: {
    signIn: Text; signingIn: Text; notConfigured: Text; demo: Text; missingDrive: Text; signInFailed: Text;
    privacyNote: Text; privacyLink: Text; loadingAccount: Text; useOtherAccount: Text;
    whereTitle: Text; sharedTitle: Text; signedInAs: Fn<[string]>; openShared: Text; openSharedText: Text; createNew: Text; createNewText: Text;
    findingSheet: Text; familyHint: Text; sheetName: Fn<[string]>; pickerTitle: Text;
    chooseTitle: Text; enterTitle: Text; enterText: Text; pinLabel: Text; pinAgain: Text;
    pinDigits: Fn<[number]>; pinMismatch: Text; wrongPin: Text; savePin: Text; unlock: Text; forgotPin: Text;
  };
  landing: {
    badge: Text; titleStart: Text; titleAccent: Text; lead: Text; how: Text; perks: string[]; signInShort: Text;
    example: Text; sampleTenants: string[]; sampleRoom: Fn<[string]>; billSent: Fn<[string]>; billSentSub: Text; received: Fn<[string]>; receivedSub: Text;
    featuresEyebrow: Text; featuresTitle: Text; featuresLead: Text; featureTitles: string[]; featureTexts: string[]; locked: Text;
    stepsEyebrow: Text; stepsTitle: Text; stepTitles: string[]; stepTexts: string[];
    privacyEyebrow: Text; privacyTitle: Text; privacyLead: Text; privacyPoints: string[]; privacyRead: Text;
    ctaTitle: Text; ctaText: Text; footer: Text;
  };
  reauth: { title: Text; text: Text; blocked: Text; continueAs: Fn<[string]>; continue: Text; redirect: Text; notNow: Text };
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
    editTitle: Text; saveBeforeSend: Text; month: Text; rent: Text; meterReading: Text; meterHint: Text;
    rate: Text; rentStatus: Text; electricStatus: Text; note: Text; units: Text; charge: Text; total: Text;
    readingDownHint: Text; saved: Text; deleted: Text; deleteTitle: Text; deleteMessage: Text; firstMonthHint: Text;
    payment: Text; more: Text; rentHint: Text; unitsCount: Fn<[number]>; rateHint: Text; lastRent: Fn<[string]>;
    duplicateMonth: Fn<[string]>; highUnits: Fn<[number]>;
    previousReading: Text; previousHint: Text; thisReading: Text; addPrevious: Text;
  };
  tenant: {
    newTitle: Text; sectionPersonal: Text; sectionGuardian: Text; sectionFamily: Text; saved: Text; nameRequired: Text; filledByTenant: Text;
    fields: Record<TenantField, Text>;
  };
  startStay: {
    moreDetails: Text; lessDetails: Text;
    title: Text; startMonth: Text; dueDay: Text; tenantN: Fn<[number]>; addPerson: Text; removePerson: Text; started: Text; needOne: Text; sendForm: Text;
  };
  move: { title: Text; endMonth: Text; message: Fn<[string]>; confirm: Text; moved: Text };
  roomSettings: { title: Text; roomName: Text; electricRate: Text; dueDay: Text; notes: Text; saved: Text; building: Text; buildingHint: Text };
  history: { emptyTitle: Text; emptyText: Text; range: Fn<[string, string]>; billsCount: Fn<[number]>; notFound: Text; readOnly: Text };
  settings: {
    language: Text; security: Text; lockNow: Text; pinOffText: Text; pinOnText: Text; setPin: Text; removePin: Text; pinSet: Text; pinRemoved: Text;
    connection: Text; connected: Text; reload: Text; reloaded: Text; syncing: Text;
    backup: Text; backupName: Fn<[string, string]>; backupDone: Fn<[string]>; backupHint: Text;
  };
  account: {
    roles: Record<Role, Text>; roleText: Record<Role, Text>;
    logout: Text; logoutTitle: Text; logoutMessage: Text; findSheet: Text; openSheet: Text;
  };
  people: {
    title: Text; text: Text; add: Text; share: Text; email: Text; emailHint: Text; emailError: Text; access: Text; canEdit: Text; canView: Text;
    emailMessage: Fn<[string]>; sharedTitle: Text; sharedText: Text; sendLink: Text; linkText: Fn<[string, string]>; linkCopied: Text; done: Text;
    saved: Text; remove: Text; removeTitle: Text; removeMessage: Fn<[string]>; removed: Text; you: Text; empty: Text;
  };
  profile: {
    title: Text; text: Text; empty: Text; propertyName: Text; propertyHint: Text; ownerName: Text; ownerPhone: Text; ownerPhoneHint: Text; phoneError: Text;
    upiId: Text; upiHint: Text; upiError: Text; address: Text; saved: Text;
  };
  invite: {
    button: Text; title: Text; text: Text; needPhone: Text; saveAndContinue: Text; preparing: Text; keyFailed: Text; qrLabel: Fn<[string]>; scan: Text;
    sendToTenant: Text; share: Text; copy: Text; copied: Text; shareText: Fn<[string, string]>; whereItGoes: Fn<[string]>;
  };
  join: {
    brokenTitle: Text; brokenText: Text; title: Fn<[string]>; intro: Fn<[string, string]>; theOwner: Text;
    privacyTitle: Text; privacyLocked: Text; privacyOnlyOwner: Fn<[string]>; privacyNoServer: Text;
    aboutYou: Text; collegeLabel: Text; guardianText: Text; consent: Fn<[string]>; fixErrors: Text; needConsent: Text;
    phoneError: Text; aadhaarError: Text; submit: Text; locking: Text; message: Fn<[string, string, string]>;
    readyTitle: Text; readyText: Fn<[string]>; sendWhatsapp: Text; copy: Text; copied: Text; afterSend: Text;
  };
  importForm: {
    title: Text; nothing: Text; wrongBookTitle: Text; wrongBook: Text; text: Fn<[string, string]>; viewerNo: Text; room: Text; pickRoom: Text;
    matchHint: Fn<[string]>; addHint: Fn<[string]>; update: Fn<[string]>; addToStay: Fn<[string]>; vacantHint: Text; startStay: Text;
    updated: Fn<[string]>; added: Fn<[string]>;
  };
  billShare: {
    send: Text; title: Text; sendText: Text; sendPicture: Text; previewAlt: Fn<[string, string]>; making: Text; noUpi: Text; download: Text; saved: Text;
    shareCaption: Fn<[string, string]>; heading: Text; receiptHeading: Text; room: Text; month: Text; rent: Text; electricity: Text;
    unitsLine: Fn<[number, number, number]>; readingPending: Text; billTotal: Text; earlier: Text; toPay: Text; dueBy: Fn<[string]>;
    payUpi: Text; scanToPay: Text; paidStamp: Text; paidInFull: Text; thanks: Text; madeWith: Text;
    sendToTenant: Fn<[string]>; pasteInChat: Text; attachInChat: Text; received: Text;
  };
  appearance: { title: Text; theme: Text; modes: Record<ThemeMode, Text>; accent: Text; accents: Record<Accent, Text> };
  income: {
    title: Text; calendar: Text; financial: Text; fy: Fn<[number]>; prevYear: Text; nextYear: Text; collected: Text; rent: Text; electricity: Text;
    stillDue: Text; average: Text; byMonth: Text; byRoom: Text; empty: Text; note: Text; ofExpected: Fn<[string]>;
  };
  receipt: { send: Text; title: Text; total: Text; thanks: Text; date: Text; balance: Text };
  recordPayment: {
    title: Text; amount: Text; fullDue: Fn<[string]>; date: Text; amountNeeded: Text; tooMuch: Fn<[string]>; dateNeeded: Text;
    goesTo: Text; part: Text; now: Text; stillDue: Text; save: Text; savedPart: Fn<[string, string]>;
    receivedSoFar: Fn<[string]>; partPaid: Text; partPaidHint: Text;
  };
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
  | "unknown" | "unknown_action" | "not_found" | "headers_changed" | "room_occupied" | "no_tenants"
  | "duplicate_month" | "invalid_month" | "invalid_number" | "invalid_status" | "invalid_due_day" | "required"
  | "signed_out" | "not_allowed" | "drive_permission" | "sheet_missing" | "busy" | "api_disabled"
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
    reminderUpi: (upi) => `UPI: ${upi}`,
    confirmTitle: "Mark as received?", confirmYes: "Yes, received",
    received: "Marked as received", paidUp: "Paid", noPhone: "No phone number saved",
    viewOnly: "View only: you can see everything but not change it", greeting: (name) => `Hello, ${name}`,
  },
  roomsList: { subtitle: (o, t) => `${o} of ${t} occupied`, perMonth: (a) => `${a} / month`, otherRooms: "Other rooms" },
  newRoom: { add: "Add room", title: "New room", added: "Room added" },
  install: {
    title: (name) => `Install ${name}`, text: "Opens from your home screen like an app, full screen.", button: "Install",
    iosSteps: "In Safari, tap Share, then 'Add to Home Screen'.", installed: "App installed", installedText: "You're using the installed app.", notNow: "Not now",
  },
  shareApp: {
    title: (name) => `Share ${name}`, text: "Send the app link to another landlord, or to family who help with the rooms.",
    share: "Share link", copy: "Copy link", copied: "Link copied", qr: "QR code", qrTitle: "Scan to open the app", qrText: "Point the phone camera at this code.",
    message: (name) => `${name}: keep rent, electricity bills and tenants of your rooms in your own Google Sheet. Free to use:`,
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
    unknown_action: "This app version doesn't know that action. Update the app and try again.",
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
    network: "Couldn't reach Google. Check the internet and try again.",
    timeout: "Google took too long to answer. Try again.",
    http: "Google didn't answer. Try again in a minute.",
    signed_out: "Google sign-in ended. Tap Continue, or sign in again.",
    not_allowed: "You can only view this RentBook. Ask the owner for edit access.",
    drive_permission: "RentBook can't open your Sheet: the Google Drive permission wasn't given. Sign out, sign in again and tick the Drive box.",
    sheet_missing: "This Sheet was deleted or is no longer shared with you.",
    busy: "Google is busy right now. Wait a few seconds and try again.",
    api_disabled: "The Google Sheets or Drive API isn't turned on for this app yet (see SETUP.md).",
  },
  gate: {
    signIn: "Sign in with Google", signingIn: "Opening Google…",
    notConfigured: "Google sign-in isn't set up for this copy of the app yet (see SETUP.md).",
    demo: "Try with sample data (developer mode)",
    missingDrive: "RentBook needs the Google Drive permission to keep your Sheet. Sign in again and tick the box for Google Drive.",
    signInFailed: "Google sign-in didn't finish. Try again.",
    privacyNote: "RentBook only sees the Sheets it makes or you pick, never the rest of your Drive.", privacyLink: "Privacy",
    loadingAccount: "Signing in…", useOtherAccount: "Use another Google account",
    whereTitle: "Start your RentBook", sharedTitle: "Open the shared RentBook", signedInAs: (email) => `Signed in as ${email}.`,
    openShared: "Open the RentBook shared with me", openSharedText: "Pick it once; after that it opens straight away.",
    createNew: "Start a new RentBook", createNewText: "Makes a Google Sheet in your Drive.",
    findingSheet: "Looking for your RentBook…", familyHint: "Helping someone else with their rooms? Open the link they sent you instead.",
    sheetName: (name) => `RentBook – ${name}`, pickerTitle: "Choose your RentBook Sheet",
    chooseTitle: "Choose a PIN",
    enterTitle: "Enter your PIN", enterText: "Tenant details are locked.", pinLabel: "PIN", pinAgain: "PIN again",
    pinDigits: (n) => `Enter ${n} digits`, pinMismatch: "The two PINs don't match", wrongPin: "Wrong PIN", savePin: "Save PIN", unlock: "Unlock",
    forgotPin: "Forgot PIN? Sign in again",
  },
  landing: {
    badge: "New: tenants fill in their own details by link",
    titleStart: "Rent, bills and tenants,", titleAccent: "sorted.",
    lead: "RentBook is the simple rent register for house owners. Keep every room and tenant in one place, make electricity bills in seconds and send them on WhatsApp. Everything is saved in a Google Sheet in your own Drive.",
    how: "See how it works", perks: ["Free to use", "Works on any phone", "English and हिन्दी"], signInShort: "Sign in",
    example: "Example", sampleTenants: ["Amit Sharma", "Priya Verma", "Rohan Gupta", "Neha Singh"], sampleRoom: (n) => `Room ${n}`,
    billSent: (room) => `Bill sent to ${room}`, billSentSub: "on WhatsApp", received: (amount) => `${amount} received`, receivedSub: "Marked as paid",
    featuresEyebrow: "Features", featuresTitle: "Everything you need to run your rooms",
    featuresLead: "No more notebooks and calculators. RentBook keeps the record straight, month after month.",
    featureTitles: ["Rooms and tenants", "Bills in seconds", "Know who has paid", "Tenant forms by link"],
    featureTexts: [
      "Each room with its tenants, phone numbers, Aadhaar and guardian details, ready when you need them.",
      "Type the meter reading and rent plus electricity is worked out for you. The bill goes out on WhatsApp with a UPI QR code.",
      "See what's collected this month, what's still due and who is late, with a reminder one tap away.",
      "Send a link and the tenant fills in their own details. They arrive locked, so only you can open them.",
    ],
    locked: "Locked",
    stepsEyebrow: "How it works", stepsTitle: "Start in two minutes",
    stepTitles: ["Sign in with Google", "Add your rooms", "Make bills and collect"],
    stepTexts: [
      "RentBook makes a Google Sheet in your own Drive to keep everything.",
      "Add each room with its rent and electricity rate, then the tenants staying in it.",
      "Each month, type the meter reading, send the bill and mark it received when paid.",
    ],
    privacyEyebrow: "Privacy", privacyTitle: "Your data stays in your Google Drive",
    privacyLead: "RentBook has no server of its own. Your records live in a Google Sheet that you own, and you decide who else can see it.",
    privacyPoints: [
      "Saved only in a Google Sheet in your own Google Drive.",
      "RentBook can open only the Sheet it creates or one you pick (Google's drive.file permission). It can't see the rest of your Drive, your email or your contacts.",
      "Your data is never sold, shared, used for advertising or used to train AI.",
      "Share with family through Google Drive, and remove access at any time.",
    ],
    privacyRead: "Read the privacy policy",
    ctaTitle: "Ready to sort out your rent?", ctaText: "Sign in with Google and set up your first room in a couple of minutes. It's free.",
    footer: "Made for house owners who rent out rooms.",
  },
  reauth: {
    title: "Continue with Google", text: "Google asks you to confirm it's you every hour. Anything you typed is kept.",
    blocked: "The Google window didn't open. Tap Continue again, or sign in again (the app reloads).",
    continueAs: (email) => `Continue as ${email}`, continue: "Continue", redirect: "Sign in again", notNow: "Not now",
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
    editTitle: "Edit bill", saveBeforeSend: "Save your changes first, then send the bill", month: "Month", rent: "Rent", meterReading: "Meter reading", meterHint: "Leave empty if not read yet",
    rate: "Electricity / unit", rentStatus: "Rent", electricStatus: "Electricity", note: "Note",
    units: "Units used", charge: "Electricity", total: "Total", readingDownHint: "This reading is lower than last month's, so no electricity is charged. Check it.",
    saved: "Bill saved", deleted: "Bill deleted", deleteTitle: "Delete this bill?", deleteMessage: "It will be removed from the Sheet. This can't be undone.",
    firstMonthHint: "First month: electricity starts from next month's reading.",
    payment: "Payment", more: "Paid in part, or rent & electricity separately?", rentHint: "Monthly rent for this room", unitsCount: (n) => `${n} units`,
    rateHint: "Price of 1 unit, usually ₹5–15", lastRent: (amount) => `Last month: ${amount}`,
    duplicateMonth: (m) => `${m} already has a bill`, highUnits: (n) => `${n} units in one month is unusually high. Check the reading.`,
    previousReading: "Last month's reading", previousHint: "From your notebook. Empty for a new meter.",
    thisReading: "This month's reading", addPrevious: "Add last month's reading to charge it",
  },
  tenant: {
    newTitle: "New person", sectionPersonal: "Personal details", sectionGuardian: "Guardian / emergency contact", sectionFamily: "Parents",
    saved: "Details saved", nameRequired: "Name is required", filledByTenant: "Filled in by the tenant",
    fields: {
      Name: "Name", Phone: "Phone", "Phone 2": "Second phone", Email: "Email", Aadhaar: "Aadhaar", PAN: "PAN", Address: "Address", City: "City",
      Purpose: "Purpose of stay", College: "School / college", "Father name": "Father's name", "Father phone": "Father's phone",
      "Father Aadhaar": "Father's Aadhaar", "Father address": "Father's address", "Mother name": "Mother's name", "Mother phone": "Mother's phone",
      "Mother Aadhaar": "Mother's Aadhaar", "Mother address": "Mother's address",
      "Guardian name": "Guardian's name", "Guardian relation": "Relation (e.g. uncle, local guardian)", "Guardian phone": "Guardian's phone",
      "Guardian address": "Guardian's address",
    },
  },
  startStay: {
    moreDetails: "Add more details (Aadhaar, address, guardian…)", lessDetails: "Fewer details",
    title: "Add tenants", startMonth: "Starting month", dueDay: "Rent due day", tenantN: (n) => `Person ${n}`, addPerson: "Add another person",
    removePerson: "Remove", started: "Tenants added", needOne: "Enter at least one name",
    sendForm: "Or let the tenant fill in their own details →",
  },
  move: {
    title: "Move to History", endMonth: "Last month of stay", confirm: "Move to History", moved: "Moved to History. The room is now empty.",
    message: (names) => `${names} and all their bills will move to History. The room will show as empty.`,
  },
  roomSettings: { title: "Room settings", roomName: "Room name", electricRate: "Electricity rate / unit", dueDay: "Rent due day", notes: "Notes", saved: "Room saved",
    building: "Building / floor", buildingHint: "Groups rooms in the list, like \"Block A\" or \"1st floor\". Leave empty if you have one building." },
  history: {
    emptyTitle: "No past tenants", emptyText: "When tenants leave, use Move to History on their room. They will show up here.",
    range: (a, b) => `${a} – ${b}`, billsCount: (n) => (n === 1 ? "1 bill" : `${n} bills`), notFound: "This stay isn't in History.", readOnly: "Past stay: read only",
  },
  settings: {
    language: "Language", security: "PIN lock", lockNow: "Lock now", pinOffText: "Off. The app opens without a PIN on this device.",
    pinOnText: "On. The PIN is asked when the app opens.", setPin: "Set a PIN", removePin: "Turn off PIN", pinSet: "PIN turned on", pinRemoved: "PIN turned off",
    connection: "Google Sheet", connected: "Connected", reload: "Reload data", reloaded: "Data reloaded", syncing: "Syncing…",
    backup: "Make a backup copy", backupName: (title, date) => `${title} (backup ${date})`, backupDone: (name) => `Saved in your Drive as "${name}"`,
    backupHint: "Google also keeps every earlier version of the Sheet: open it, then File → Version history.",
  },
  account: {
    roles: { Owner: "Owner", Editor: "Editor", Viewer: "Viewer" },
    roleText: { Owner: "Owns this RentBook: can change everything and share it", Editor: "Can add bills, tenants and rooms", Viewer: "Can see everything but not change it" },
    logout: "Sign out", logoutTitle: "Sign out on this device?", logoutMessage: "Your data stays in your Google Sheet. Sign in with Google again any time.",
    findSheet: "Find my RentBook",
    openSheet: "Open in Google Sheets",
  },
  people: {
    title: "People", text: "Family members who can open this RentBook with their own Google account.", add: "Share with someone", share: "Share",
    email: "Their Google (Gmail) address", emailHint: "They sign in with this account.", emailError: "Enter an email address like name@gmail.com",
    access: "Access", canEdit: "Can edit", canView: "Can only view",
    emailMessage: (link) => `I've shared our RentBook with you. Open it in the app: ${link}`,
    sharedTitle: "Shared", sharedText: "Google has emailed them. Send them the app link too, so they can open it on their phone.",
    sendLink: "Send them the app link", linkText: (link, email) => `Hi! I've shared our RentBook with you. Open it here and sign in with ${email}:\n${link}`,
    linkCopied: "Link copied", done: "Done", saved: "Access changed", remove: "Remove access", removeTitle: "Remove access?",
    removeMessage: (name) => `${name} won't be able to open this RentBook any more.`, removed: "Access removed", you: "You",
    empty: "Only you can open it right now.",
  },
  profile: {
    title: "Your details", text: "Shown on bills you send and on the form tenants fill in.",
    empty: "Add your name, WhatsApp number and UPI ID: they go on bills and tenant forms.",
    propertyName: "House / property name", propertyHint: "e.g. Sharma Niwas", ownerName: "Your name", ownerPhone: "Your WhatsApp number",
    ownerPhoneHint: "Filled-in tenant forms come to this number.", phoneError: "Enter a 10-digit mobile number",
    upiId: "UPI ID", upiHint: "e.g. name@okaxis. Bills get a QR code to pay you.", upiError: "A UPI ID looks like name@bank", address: "Address", saved: "Details saved",
  },
  invite: {
    button: "Tenant form", title: "Let the tenant fill in their details",
    text: "Send this link, or let them scan the code. They fill in their details on their own phone and send them back to your WhatsApp. You check them and add them with one tap.",
    needPhone: "First, your WhatsApp number: the filled-in form comes back to it.", saveAndContinue: "Save and continue",
    preparing: "Getting the form ready…", keyFailed: "Couldn't get the form ready. Close this and try again.",
    qrLabel: (room) => `QR code of the tenant form for ${room}`, scan: "Scan with the phone camera to open the form",
    sendToTenant: "Send to the tenant on WhatsApp", share: "Share link", copy: "Copy link", copied: "Link copied",
    shareText: (room, link) => `Please fill in your details for ${room} here:\n${link}`,
    whereItGoes: (phone) => `Filled-in forms come back to ${phone} on WhatsApp.`,
  },
  join: {
    brokenTitle: "This link doesn't work", brokenText: "Part of the link is missing. Ask the owner to send it again.",
    title: (room) => `Your details for ${room}`, intro: (owner, property) => `${owner}${property ? ` (${property})` : ""} asked you to fill this in. It takes about 2 minutes.`,
    theOwner: "The house owner",
    privacyTitle: "Your details are safe",
    privacyLocked: "Your details are locked (encrypted) on this phone before they are sent.",
    privacyOnlyOwner: (owner) => `Your Aadhaar number and other details are not shared with anyone except the owner of the house (${owner}). Only they can unlock them.`,
    privacyNoServer: "This app has no server: your details are not stored or kept anywhere else.",
    aboutYou: "About you", collegeLabel: "College / workplace",
    guardianText: "Someone to call in an emergency: a parent, relative or local guardian.",
    consent: (owner) => `I agree to share these details with ${owner} for my rental record.`,
    fixErrors: "Please check the fields marked above.", needConsent: "Please tick the box to agree.",
    phoneError: "Enter a 10-digit mobile number", aadhaarError: "Aadhaar has 12 digits",
    submit: "Lock and send to owner", locking: "Locking your details…",
    message: (name, room, link) => `${name} – rental details for ${room}. Tap to add them to RentBook:\n${link}`,
    readyTitle: "Locked and ready", readyText: (owner) => `Tap the button, then press Send in WhatsApp. Only ${owner} can open it.`,
    sendWhatsapp: "Send on WhatsApp", copy: "Copy to send another way", copied: "Copied",
    afterSend: "Once it's sent you can close this page. Nothing is saved on this phone.",
  },
  importForm: {
    title: "Tenant details", nothing: "No form to open here.", wrongBookTitle: "This form can't be opened",
    wrongBook: "It was made for another RentBook, or the link was cut short. Ask the tenant to send it again.",
    text: (room, when) => `Filled in by the tenant for ${room} · ${when}`, viewerNo: "You can only view this RentBook, so you can't add them.",
    room: "Add to room", pickRoom: "Choose a room", matchHint: (name) => `${name} is already in this room: their details will be updated.`,
    addHint: (room) => `They'll be added to the people in ${room}.`, update: (name) => `Update ${name}`, addToStay: (room) => `Add to ${room}`,
    vacantHint: "This room is empty: their stay starts when you save.", startStay: "Start their stay",
    updated: (name) => `${name}'s details updated`, added: (room) => `Added to ${room}`,
  },
  billShare: {
    send: "Send bill", title: "Send bill", sendText: "Text", sendPicture: "Send picture",
    previewAlt: (room, month) => `Bill for ${room}, ${month}`, making: "Making the bill…",
    noUpi: "Add your UPI ID in Settings → Your details to put a pay QR code on bills.", download: "Save picture",
    saved: "Picture saved. Attach it in WhatsApp.", shareCaption: (room, month) => `Bill for ${room}, ${month}`,
    sendToTenant: (name) => `Send picture to ${name} on WhatsApp`,
    pasteInChat: "Picture copied. Paste it in the chat and send.", attachInChat: "Picture saved. Attach it in the chat and send.",
    received: "Received",
    heading: "Rent bill", receiptHeading: "Payment receipt", room: "Room", month: "Month", rent: "Rent", electricity: "Electricity",
    unitsLine: (units, prev, cur) => `${units} units (${prev} → ${cur})`, readingPending: "Meter reading to be added", billTotal: "Bill total",
    earlier: "Earlier due", toPay: "To pay", dueBy: (date) => `by ${date}`, payUpi: "Pay by UPI", scanToPay: "Scan with any UPI app (GPay, PhonePe, Paytm)",
    paidStamp: "PAID", paidInFull: "Paid in full", thanks: "Thank you!", madeWith: "Made with RentBook",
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
  receipt: { send: "Send receipt", title: "Payment received", total: "Total received", thanks: "Thank you!", date: "Date", balance: "Still due" },
  recordPayment: {
    title: "Record payment", amount: "Amount received", fullDue: (a) => `Full amount due: ${a}`, date: "Received on",
    amountNeeded: "Type the amount received", tooMuch: (a) => `That's more than what's due (${a})`, dateNeeded: "Pick the date",
    goesTo: "Clears the oldest dues first", part: "part", now: "Received now", stillDue: "Still due after this",
    save: "Save payment", savedPart: (paid, left) => `${paid} recorded · ${left} still due`,
    receivedSoFar: (a) => `${a} received`, partPaid: "Part payment received", partPaidHint: "Money already received toward what's still due",
  },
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
    reminderUpi: (upi) => `UPI: ${upi}`,
    confirmTitle: "पैसा मिल गया?", confirmYes: "हाँ, मिल गया",
    received: "जमा हो गया", paidUp: "जमा", noPhone: "फ़ोन नंबर सेव नहीं है",
    viewOnly: "सिर्फ़ देखने के लिए: आप सब देख सकते हैं, बदल नहीं सकते", greeting: (name) => `नमस्ते, ${name}`,
  },
  roomsList: { subtitle: (o, t) => `${t} में से ${o} भरे हैं`, perMonth: (a) => `${a} / महीना`, otherRooms: "बाकी कमरे" },
  newRoom: { add: "कमरा जोड़ें", title: "नया कमरा", added: "कमरा जुड़ गया" },
  install: {
    title: (name) => `${name} इंस्टॉल करें`, text: "होम स्क्रीन से ऐप की तरह, पूरी स्क्रीन पर खुलेगा।", button: "इंस्टॉल",
    iosSteps: "Safari में Share दबाएँ, फिर 'Add to Home Screen'।", installed: "ऐप इंस्टॉल है", installedText: "आप इंस्टॉल किया हुआ ऐप चला रहे हैं।", notNow: "अभी नहीं",
  },
  shareApp: {
    title: (name) => `${name} शेयर करें`, text: "ऐप का लिंक किसी दूसरे मकान मालिक या कमरों में मदद करने वाले परिवार को भेजें।",
    share: "लिंक शेयर करें", copy: "लिंक कॉपी करें", copied: "लिंक कॉपी हो गया", qr: "QR कोड", qrTitle: "ऐप खोलने के लिए स्कैन करें", qrText: "फ़ोन का कैमरा इस कोड पर रखें।",
    message: (name) => `${name}: कमरों का किराया, बिजली बिल और किरायेदार अपनी Google शीट में रखें। मुफ़्त:`,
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
    unknown_action: "ऐप का यह वर्ज़न यह काम नहीं जानता। ऐप अपडेट करके फिर कोशिश करें।",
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
    network: "Google से जुड़ नहीं सके। इंटरनेट देखें और फिर कोशिश करें।",
    timeout: "Google ने जवाब देने में बहुत देर लगाई। फिर कोशिश करें।",
    http: "Google ने जवाब नहीं दिया। एक मिनट बाद फिर कोशिश करें।",
    signed_out: "Google साइन-इन खत्म हो गया। जारी रखें दबाएँ, या फिर से साइन इन करें।",
    not_allowed: "आप यह RentBook सिर्फ़ देख सकते हैं। बदलने की अनुमति मालिक से माँगें।",
    drive_permission: "RentBook आपकी शीट नहीं खोल सकता: Google Drive की अनुमति नहीं दी गई। साइन आउट करके फिर साइन इन करें और Drive वाला बॉक्स टिक करें।",
    sheet_missing: "यह शीट हटा दी गई है या अब आपके साथ शेयर नहीं है।",
    busy: "Google अभी व्यस्त है। कुछ सेकंड रुककर फिर कोशिश करें।",
    api_disabled: "इस ऐप के लिए Google Sheets या Drive API अभी चालू नहीं है (SETUP.md देखें)।",
  },
  gate: {
    signIn: "Google से साइन इन करें", signingIn: "Google खुल रहा है…",
    notConfigured: "ऐप की इस कॉपी में अभी Google साइन-इन सेट नहीं है (SETUP.md देखें)।",
    demo: "नमूना डेटा से आज़माएँ (डेवलपर मोड)",
    missingDrive: "आपकी शीट रखने के लिए RentBook को Google Drive की अनुमति चाहिए। फिर से साइन इन करें और Google Drive वाला बॉक्स टिक करें।",
    signInFailed: "Google साइन-इन पूरा नहीं हुआ। फिर कोशिश करें।",
    privacyNote: "RentBook सिर्फ़ वही शीट देखता है जो उसने बनाई या आपने चुनी, आपकी बाकी Drive कभी नहीं।", privacyLink: "प्राइवेसी",
    loadingAccount: "साइन इन हो रहा है…", useOtherAccount: "दूसरा Google खाता इस्तेमाल करें",
    whereTitle: "अपना RentBook शुरू करें", sharedTitle: "शेयर किया गया RentBook खोलें", signedInAs: (email) => `${email} से साइन इन है।`,
    openShared: "मेरे साथ शेयर किया गया RentBook खोलें", openSharedText: "एक बार चुन लें; फिर यह सीधे खुलेगा।",
    createNew: "नया RentBook शुरू करें", createNewText: "आपकी Drive में एक Google शीट बनेगी।",
    findingSheet: "आपका RentBook ढूँढ रहे हैं…", familyHint: "किसी और के कमरों में मदद कर रहे हैं? उनका भेजा हुआ लिंक खोलें।",
    sheetName: (name) => `RentBook – ${name}`, pickerTitle: "अपनी RentBook शीट चुनें",
    chooseTitle: "PIN चुनें",
    enterTitle: "अपना PIN डालें", enterText: "किरायेदारों की जानकारी लॉक है।", pinLabel: "PIN", pinAgain: "PIN दोबारा",
    pinDigits: (n) => `${n} अंक डालें`, pinMismatch: "दोनों PIN एक जैसे नहीं हैं", wrongPin: "गलत PIN", savePin: "PIN सेव करें", unlock: "खोलें",
    forgotPin: "PIN भूल गए? फिर से साइन इन करें",
  },
  landing: {
    badge: "नया: किरायेदार लिंक से अपनी जानकारी खुद भरें",
    titleStart: "किराया, बिल और किरायेदार,", titleAccent: "सब एक जगह।",
    lead: "RentBook मकान मालिकों का आसान किराया रजिस्टर है। हर कमरा और किरायेदार एक जगह रखें, बिजली का बिल सेकंडों में बनाएँ और WhatsApp पर भेजें। सब कुछ आपकी अपनी Drive की Google शीट में सेव होता है।",
    how: "देखें कैसे काम करता है", perks: ["मुफ़्त", "हर फ़ोन पर चलता है", "हिन्दी और English"], signInShort: "साइन इन",
    example: "उदाहरण", sampleTenants: ["अमित शर्मा", "प्रिया वर्मा", "रोहन गुप्ता", "नेहा सिंह"], sampleRoom: (n) => `कमरा ${n}`,
    billSent: (room) => `${room} को बिल भेजा`, billSentSub: "WhatsApp पर", received: (amount) => `${amount} मिल गए`, receivedSub: "भुगतान दर्ज हुआ",
    featuresEyebrow: "सुविधाएँ", featuresTitle: "कमरे चलाने के लिए सब कुछ",
    featuresLead: "अब कॉपी और कैलकुलेटर की ज़रूरत नहीं। RentBook हर महीने का हिसाब ठीक रखता है।",
    featureTitles: ["कमरे और किरायेदार", "सेकंडों में बिल", "किसने दिया, किसका बाकी", "लिंक से किरायेदार फ़ॉर्म"],
    featureTexts: [
      "हर कमरा, उसके किरायेदार, फ़ोन नंबर, आधार और अभिभावक की जानकारी, ज़रूरत पड़ने पर तैयार।",
      "मीटर रीडिंग डालें, किराया और बिजली अपने आप जुड़ जाते हैं। बिल UPI QR कोड के साथ WhatsApp पर चला जाता है।",
      "इस महीने कितना आया, कितना बाकी है और किसकी देरी है, सब दिखता है। याद दिलाना बस एक टैप दूर।",
      "लिंक भेजें, किरायेदार अपनी जानकारी खुद भरेंगे। जानकारी लॉक होकर आती है, सिर्फ़ आप खोल सकते हैं।",
    ],
    locked: "लॉक",
    stepsEyebrow: "कैसे काम करता है", stepsTitle: "दो मिनट में शुरू करें",
    stepTitles: ["Google से साइन इन करें", "अपने कमरे जोड़ें", "बिल बनाएँ, किराया लें"],
    stepTexts: [
      "RentBook सब कुछ रखने के लिए आपकी अपनी Drive में एक Google शीट बनाता है।",
      "हर कमरा उसके किराये और बिजली की दर के साथ जोड़ें, फिर उसमें रहने वाले किरायेदार।",
      "हर महीने मीटर रीडिंग डालें, बिल भेजें और पैसे मिलने पर उसे मिला हुआ दर्ज करें।",
    ],
    privacyEyebrow: "प्राइवेसी", privacyTitle: "आपकी जानकारी आपकी Google Drive में रहती है",
    privacyLead: "RentBook का अपना कोई सर्वर नहीं है। आपका रिकॉर्ड आपकी अपनी Google शीट में रहता है, और उसे और कौन देखे, यह आप तय करते हैं।",
    privacyPoints: [
      "सिर्फ़ आपकी अपनी Google Drive की Google शीट में सेव होता है।",
      "RentBook सिर्फ़ वही शीट खोल सकता है जो उसने बनाई या आपने चुनी (Google की drive.file अनुमति)। आपकी बाकी Drive, ईमेल या कॉन्टैक्ट वह नहीं देख सकता।",
      "आपकी जानकारी कभी बेची, शेयर, विज्ञापन या AI ट्रेनिंग के लिए इस्तेमाल नहीं की जाती।",
      "Google Drive से परिवार के साथ शेयर करें, और जब चाहें एक्सेस हटा दें।",
    ],
    privacyRead: "प्राइवेसी पॉलिसी पढ़ें",
    ctaTitle: "किराये का हिसाब आसान बनाएँ?", ctaText: "Google से साइन इन करें और कुछ ही मिनटों में अपना पहला कमरा जोड़ें। यह मुफ़्त है।",
    footer: "कमरे किराये पर देने वाले मकान मालिकों के लिए।",
  },
  reauth: {
    title: "Google के साथ जारी रखें", text: "Google हर घंटे पूछता है कि यह आप ही हैं। आपने जो भरा है, वह बना रहेगा।",
    blocked: "Google की विंडो नहीं खुली। फिर से जारी रखें दबाएँ, या फिर से साइन इन करें (ऐप दोबारा खुलेगा)।",
    continueAs: (email) => `${email} से जारी रखें`, continue: "जारी रखें", redirect: "फिर से साइन इन करें", notNow: "अभी नहीं",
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
    editTitle: "बिल बदलें", saveBeforeSend: "पहले बदलाव सेव करें, फिर बिल भेजें", month: "महीना", rent: "किराया", meterReading: "मीटर रीडिंग", meterHint: "अभी रीडिंग नहीं ली तो खाली छोड़ें",
    rate: "बिजली / यूनिट", rentStatus: "किराया", electricStatus: "बिजली", note: "नोट",
    units: "खर्च यूनिट", charge: "बिजली", total: "कुल", readingDownHint: "यह रीडिंग पिछले महीने से कम है, इसलिए बिजली नहीं जोड़ी गई। एक बार जाँच लें।",
    saved: "बिल सेव हो गया", deleted: "बिल हटा दिया", deleteTitle: "यह बिल हटाएँ?", deleteMessage: "यह शीट से हट जाएगा। इसे वापस नहीं ला सकते।",
    firstMonthHint: "पहला महीना: बिजली अगले महीने की रीडिंग से जुड़ेगी।",
    payment: "भुगतान", more: "आंशिक भुगतान, या किराया और बिजली अलग से?", rentHint: "इस कमरे का मासिक किराया", unitsCount: (n) => `${n} यूनिट`,
    rateHint: "1 यूनिट का दाम, आमतौर पर ₹5–15", lastRent: (amount) => `पिछले महीने: ${amount}`,
    duplicateMonth: (m) => `${m} का बिल पहले से बना है`, highUnits: (n) => `एक महीने में ${n} यूनिट बहुत ज़्यादा है। रीडिंग जाँच लें।`,
    previousReading: "पिछले महीने की रीडिंग", previousHint: "अपनी कॉपी से। नया मीटर हो तो खाली छोड़ें।",
    thisReading: "इस महीने की रीडिंग", addPrevious: "बिजली जोड़ने के लिए पिछली रीडिंग डालें",
  },
  tenant: {
    newTitle: "नया व्यक्ति", sectionPersonal: "व्यक्तिगत जानकारी", sectionGuardian: "अभिभावक / आपात संपर्क", sectionFamily: "माता-पिता",
    saved: "जानकारी सेव हो गई", nameRequired: "नाम ज़रूरी है", filledByTenant: "किरायेदार ने खुद भरा",
    fields: {
      Name: "नाम", Phone: "फ़ोन", "Phone 2": "दूसरा फ़ोन", Email: "ईमेल", Aadhaar: "आधार", PAN: "पैन", Address: "पता", City: "शहर",
      Purpose: "रहने का कारण", College: "स्कूल / कॉलेज", "Father name": "पिता का नाम", "Father phone": "पिता का फ़ोन",
      "Father Aadhaar": "पिता का आधार", "Father address": "पिता का पता", "Mother name": "माता का नाम", "Mother phone": "माता का फ़ोन",
      "Mother Aadhaar": "माता का आधार", "Mother address": "माता का पता",
      "Guardian name": "अभिभावक का नाम", "Guardian relation": "रिश्ता (जैसे चाचा, लोकल गार्जियन)", "Guardian phone": "अभिभावक का फ़ोन",
      "Guardian address": "अभिभावक का पता",
    },
  },
  startStay: {
    moreDetails: "और जानकारी (आधार, पता, अभिभावक…)", lessDetails: "कम जानकारी",
    title: "किरायेदार जोड़ें", startMonth: "किस महीने से", dueDay: "किराये की तारीख", tenantN: (n) => `व्यक्ति ${n}`, addPerson: "एक और व्यक्ति जोड़ें",
    removePerson: "हटाएँ", started: "किरायेदार जुड़ गए", needOne: "कम से कम एक नाम डालें",
    sendForm: "या किरायेदार से खुद जानकारी भरवाएँ →",
  },
  move: {
    title: "पुराने किरायेदारों में भेजें", endMonth: "रहने का आखिरी महीना", confirm: "भेजें", moved: "पुराने किरायेदारों में भेज दिया। कमरा अब खाली है।",
    message: (names) => `${names} और उनके सारे बिल पुराने किरायेदारों में चले जाएँगे। कमरा खाली दिखेगा।`,
  },
  roomSettings: { title: "कमरे की सेटिंग", roomName: "कमरे का नाम", electricRate: "बिजली रेट / यूनिट", dueDay: "किराये की तारीख", notes: "नोट", saved: "कमरा सेव हो गया",
    building: "बिल्डिंग / मंज़िल", buildingHint: "लिस्ट में कमरों को समूह में दिखाता है, जैसे \"ब्लॉक A\" या \"पहली मंज़िल\"। एक ही बिल्डिंग हो तो खाली छोड़ें।" },
  history: {
    emptyTitle: "कोई पुराना किरायेदार नहीं", emptyText: "किरायेदार जाने पर उनके कमरे में 'पुराने किरायेदारों में भेजें' दबाएँ। वे यहाँ दिखेंगे।",
    range: (a, b) => `${a} – ${b}`, billsCount: (n) => `${n} बिल`, notFound: "यह रिकॉर्ड पुराने किरायेदारों में नहीं है।", readOnly: "पुराना रिकॉर्ड: सिर्फ़ देखने के लिए",
  },
  settings: {
    language: "भाषा", security: "PIN लॉक", lockNow: "अभी लॉक करें", pinOffText: "बंद है। इस फ़ोन पर ऐप बिना PIN के खुलता है।",
    pinOnText: "चालू है। ऐप खोलते समय PIN पूछा जाएगा।", setPin: "PIN लगाएँ", removePin: "PIN हटाएँ", pinSet: "PIN चालू हो गया", pinRemoved: "PIN हटा दिया",
    connection: "Google शीट", connected: "जुड़ा हुआ है", reload: "डेटा रीलोड करें", reloaded: "डेटा रीलोड हो गया", syncing: "सिंक हो रहा है…",
    backup: "बैकअप कॉपी बनाएँ", backupName: (title, date) => `${title} (बैकअप ${date})`, backupDone: (name) => `आपकी Drive में "${name}" नाम से सेव हो गया`,
    backupHint: "Google शीट का हर पुराना वर्ज़न भी रखता है: शीट खोलें, फिर File → Version history।",
  },
  account: {
    roles: { Owner: "मालिक", Editor: "एडिटर", Viewer: "व्यूअर" },
    roleText: { Owner: "यह RentBook इनका है: सब कुछ बदल सकते हैं और शेयर कर सकते हैं", Editor: "बिल, किरायेदार और कमरे जोड़ सकते हैं", Viewer: "सब देख सकते हैं, बदल नहीं सकते" },
    logout: "साइन आउट", logoutTitle: "इस फ़ोन से साइन आउट करें?", logoutMessage: "आपका डेटा आपकी Google शीट में ही रहेगा। कभी भी Google से फिर साइन इन करें।",
    findSheet: "मेरा RentBook ढूँढें",
    openSheet: "Google Sheets में खोलें",
  },
  people: {
    title: "लोग", text: "परिवार के लोग जो अपने Google खाते से यह RentBook खोल सकते हैं।", add: "किसी के साथ शेयर करें", share: "शेयर करें",
    email: "उनका Google (Gmail) पता", emailHint: "वे इसी खाते से साइन इन करेंगे।", emailError: "name@gmail.com जैसा ईमेल पता डालें",
    access: "अनुमति", canEdit: "बदल सकते हैं", canView: "सिर्फ़ देख सकते हैं",
    emailMessage: (link) => `मैंने अपना RentBook आपके साथ शेयर किया है। ऐप में खोलें: ${link}`,
    sharedTitle: "शेयर हो गया", sharedText: "Google ने उन्हें ईमेल भेज दिया है। ऐप का लिंक भी भेज दें, ताकि वे फ़ोन पर खोल सकें।",
    sendLink: "उन्हें ऐप का लिंक भेजें", linkText: (link, email) => `नमस्ते! मैंने अपना RentBook आपके साथ शेयर किया है। यहाँ खोलें और ${email} से साइन इन करें:\n${link}`,
    linkCopied: "लिंक कॉपी हो गया", done: "हो गया", saved: "अनुमति बदल गई", remove: "अनुमति हटाएँ", removeTitle: "अनुमति हटाएँ?",
    removeMessage: (name) => `${name} अब यह RentBook नहीं खोल पाएँगे।`, removed: "अनुमति हटा दी", you: "आप",
    empty: "अभी सिर्फ़ आप इसे खोल सकते हैं।",
  },
  profile: {
    title: "आपकी जानकारी", text: "आपके भेजे बिलों पर और किरायेदार वाले फ़ॉर्म पर दिखती है।",
    empty: "अपना नाम, WhatsApp नंबर और UPI ID डालें: ये बिलों और किरायेदार फ़ॉर्म पर दिखेंगे।",
    propertyName: "मकान / प्रॉपर्टी का नाम", propertyHint: "जैसे शर्मा निवास", ownerName: "आपका नाम", ownerPhone: "आपका WhatsApp नंबर",
    ownerPhoneHint: "किरायेदारों के भरे फ़ॉर्म इसी नंबर पर आएँगे।", phoneError: "10 अंकों का मोबाइल नंबर डालें",
    upiId: "UPI ID", upiHint: "जैसे name@okaxis. बिलों पर पैसे भेजने का QR कोड बनेगा।", upiError: "UPI ID name@bank जैसी होती है", address: "पता", saved: "जानकारी सेव हो गई",
  },
  invite: {
    button: "किरायेदार फ़ॉर्म", title: "किरायेदार से उनकी जानकारी भरवाएँ",
    text: "यह लिंक भेजें, या कोड स्कैन करवाएँ। किरायेदार अपने फ़ोन पर जानकारी भरकर आपके WhatsApp पर भेजेंगे। आप देखकर एक टैप में जोड़ लें।",
    needPhone: "पहले अपना WhatsApp नंबर डालें: भरा हुआ फ़ॉर्म इसी पर आएगा।", saveAndContinue: "सेव करके आगे बढ़ें",
    preparing: "फ़ॉर्म तैयार हो रहा है…", keyFailed: "फ़ॉर्म तैयार नहीं हो सका। इसे बंद करके फिर कोशिश करें।",
    qrLabel: (room) => `${room} के किरायेदार फ़ॉर्म का QR कोड`, scan: "फ़ॉर्म खोलने के लिए फ़ोन के कैमरे से स्कैन करें",
    sendToTenant: "किरायेदार को WhatsApp पर भेजें", share: "लिंक शेयर करें", copy: "लिंक कॉपी करें", copied: "लिंक कॉपी हो गया",
    shareText: (room, link) => `कृपया ${room} के लिए अपनी जानकारी यहाँ भरें:\n${link}`,
    whereItGoes: (phone) => `भरे हुए फ़ॉर्म WhatsApp पर ${phone} पर आएँगे।`,
  },
  join: {
    brokenTitle: "यह लिंक काम नहीं कर रहा", brokenText: "लिंक का कुछ हिस्सा कट गया है। मकान मालिक से फिर से भेजने को कहें।",
    title: (room) => `${room} के लिए आपकी जानकारी`, intro: (owner, property) => `${owner}${property ? ` (${property})` : ""} ने यह भरने को कहा है। लगभग 2 मिनट लगेंगे।`,
    theOwner: "मकान मालिक",
    privacyTitle: "आपकी जानकारी सुरक्षित है",
    privacyLocked: "भेजने से पहले आपकी जानकारी इसी फ़ोन पर लॉक (एन्क्रिप्ट) हो जाती है।",
    privacyOnlyOwner: (owner) => `आपका आधार नंबर और बाकी जानकारी मकान मालिक (${owner}) के अलावा किसी के साथ शेयर नहीं होती। सिर्फ़ वही इसे खोल सकते हैं।`,
    privacyNoServer: "इस ऐप का कोई सर्वर नहीं है: आपकी जानकारी कहीं और न सेव होती है, न रखी जाती है।",
    aboutYou: "आपके बारे में", collegeLabel: "कॉलेज / काम की जगह",
    guardianText: "आपात स्थिति में किसे फ़ोन करें: माता-पिता, रिश्तेदार या लोकल गार्जियन।",
    consent: (owner) => `मैं किराये के रिकॉर्ड के लिए यह जानकारी ${owner} के साथ शेयर करने के लिए सहमत हूँ।`,
    fixErrors: "ऊपर लाल निशान वाले खाने जाँच लें।", needConsent: "सहमति के लिए बॉक्स टिक करें।",
    phoneError: "10 अंकों का मोबाइल नंबर डालें", aadhaarError: "आधार में 12 अंक होते हैं",
    submit: "लॉक करके मालिक को भेजें", locking: "जानकारी लॉक हो रही है…",
    message: (name, room, link) => `${name} – ${room} के लिए किरायेदार की जानकारी। RentBook में जोड़ने के लिए टैप करें:\n${link}`,
    readyTitle: "लॉक हो गया, भेजने को तैयार", readyText: (owner) => `बटन दबाएँ, फिर WhatsApp में Send दबाएँ। इसे सिर्फ़ ${owner} खोल सकते हैं।`,
    sendWhatsapp: "WhatsApp पर भेजें", copy: "दूसरे तरीके से भेजने के लिए कॉपी करें", copied: "कॉपी हो गया",
    afterSend: "भेजने के बाद यह पेज बंद कर सकते हैं। इस फ़ोन पर कुछ सेव नहीं होता।",
  },
  importForm: {
    title: "किरायेदार की जानकारी", nothing: "यहाँ खोलने को कोई फ़ॉर्म नहीं है।", wrongBookTitle: "यह फ़ॉर्म नहीं खुल सकता",
    wrongBook: "यह किसी दूसरे RentBook के लिए बना था, या लिंक कट गया। किरायेदार से फिर से भेजने को कहें।",
    text: (room, when) => `${room} के लिए किरायेदार ने भरा · ${when}`, viewerNo: "आप यह RentBook सिर्फ़ देख सकते हैं, इसलिए इन्हें जोड़ नहीं सकते।",
    room: "किस कमरे में जोड़ें", pickRoom: "कमरा चुनें", matchHint: (name) => `${name} पहले से इस कमरे में हैं: उनकी जानकारी अपडेट होगी।`,
    addHint: (room) => `इन्हें ${room} के लोगों में जोड़ा जाएगा।`, update: (name) => `${name} की जानकारी अपडेट करें`, addToStay: (room) => `${room} में जोड़ें`,
    vacantHint: "यह कमरा खाली है: सेव करने पर इनका रहना शुरू होगा।", startStay: "इनका रहना शुरू करें",
    updated: (name) => `${name} की जानकारी अपडेट हो गई`, added: (room) => `${room} में जुड़ गए`,
  },
  billShare: {
    send: "बिल भेजें", title: "बिल भेजें", sendText: "टेक्स्ट", sendPicture: "फ़ोटो भेजें",
    previewAlt: (room, month) => `${room} का बिल, ${month}`, making: "बिल बन रहा है…",
    noUpi: "बिलों पर पैसे भेजने का QR कोड लगाने के लिए सेटिंग्स → आपकी जानकारी में UPI ID डालें।", download: "फ़ोटो सेव करें",
    saved: "फ़ोटो सेव हो गई। WhatsApp में लगाकर भेजें।", shareCaption: (room, month) => `${room} का बिल, ${month}`,
    sendToTenant: (name) => `${name} को WhatsApp पर फ़ोटो भेजें`,
    pasteInChat: "फ़ोटो कॉपी हो गई। चैट में पेस्ट करके भेजें।", attachInChat: "फ़ोटो सेव हो गई। चैट में लगाकर भेजें।",
    received: "मिल चुका",
    heading: "किराये का बिल", receiptHeading: "भुगतान की रसीद", room: "कमरा", month: "महीना", rent: "किराया", electricity: "बिजली",
    unitsLine: (units, prev, cur) => `${units} यूनिट (${prev} → ${cur})`, readingPending: "मीटर रीडिंग बाकी", billTotal: "बिल का कुल",
    earlier: "पिछला बाकी", toPay: "देना है", dueBy: (date) => `${date} तक`, payUpi: "UPI से भुगतान", scanToPay: "किसी भी UPI ऐप (GPay, PhonePe, Paytm) से स्कैन करें",
    paidStamp: "जमा", paidInFull: "पूरा जमा हो गया", thanks: "धन्यवाद!", madeWith: "RentBook से बना",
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
  receipt: { send: "रसीद भेजें", title: "पैसा मिल गया", total: "कुल मिला", thanks: "धन्यवाद!", date: "तारीख", balance: "बाकी" },
  recordPayment: {
    title: "भुगतान दर्ज करें", amount: "मिली रकम", fullDue: (a) => `पूरा बकाया: ${a}`, date: "मिलने की तारीख",
    amountNeeded: "मिली रकम डालें", tooMuch: (a) => `यह बकाया (${a}) से ज़्यादा है`, dateNeeded: "तारीख चुनें",
    goesTo: "सबसे पुराना बकाया पहले चुकता होगा", part: "आंशिक", now: "अभी मिला", stillDue: "इसके बाद बाकी",
    save: "भुगतान सेव करें", savedPart: (paid, left) => `${paid} दर्ज · ${left} बाकी`,
    receivedSoFar: (a) => `${a} मिले`, partPaid: "आंशिक भुगतान मिला", partPaidHint: "बाकी रकम में से पहले ही मिला पैसा",
  },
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
