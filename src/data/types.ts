/* Records exactly as the Sheet stores them (column names are the keys), as read by
 * src/api/engine.ts. Derived bill columns (Units, Electric charge, Total) are not sent:
 * src/data/billing.ts computes them with the same rule as the Sheet formulas.
 */

export type PaymentStatus = "Paid" | "Due" | "N/A";
export type RoomStatus = "Occupied" | "Vacant";
export type DepositStatus = "Held" | "Returned" | "";
export type Role = "Owner" | "Editor" | "Viewer";

/** Who changed a row last, and when ("2026-12-04 14:05"); filled in by the script. */
export interface Audit {
  "Updated by"?: string;
  "Updated at"?: string;
}

/** "2026-12" */
export type MonthKey = string;

export interface Room extends Audit {
  RoomId: string;
  Room: string;
  "Electric rate": number | null;
  "Due day": number | null;
  Status: RoomStatus;
  Notes: string;
  /** "Block A", "2nd floor": groups rooms in the list. Empty when not used. (Added in 2.7.) */
  Building?: string;
}

export interface Stay extends Audit {
  StayId: string;
  RoomId: string;
  Room: string;
  "Due day": number | null;
  "Start month": MonthKey;
  "End month": MonthKey;
  Status: "Active" | "History";
  Note: string;
  Deposit?: number | null;
  "Deposit status"?: DepositStatus;
}

export const TENANT_FIELDS = [
  "Name", "Phone", "Phone 2", "Email", "Aadhaar", "PAN", "Address", "City", "Purpose", "College",
  "Father name", "Father phone", "Father Aadhaar", "Father address",
  "Mother name", "Mother phone", "Mother Aadhaar", "Mother address",
  "Guardian name", "Guardian relation", "Guardian phone", "Guardian address",
] as const;
export type TenantField = (typeof TENANT_FIELDS)[number];

export type Tenant = {
  TenantId: string; StayId: string; RoomId: string; Room: string; Person: number | null;
  /** "Tenant" when the person filled the form themselves (from a shared link). */
  "Filled by"?: string;
} & Record<TenantField, string> & Audit;

export interface Bill extends Audit {
  BillId: string;
  StayId: string;
  RoomId: string;
  Room: string;
  Month: MonthKey;
  "Entry date": string;
  Rent: number | null;
  "Meter reading": number | null;
  "Previous reading": number | null;
  Rate: number | null;
  "Rent status": PaymentStatus;
  "Electric status": PaymentStatus;
  Note: string;
  /** Money already received toward the parts still Due: a part payment, counted rent first.
   * Empty when nothing was paid in part. (Added in 2.6; older Sheets get the column.) */
  "Part paid"?: number | null;
  /** When money for this bill last came in: "2026-12-05". */
  "Paid on"?: string;
}

export interface RentalData {
  rooms: Room[];
  stays: Stay[];
  tenants: Tenant[];
  bills: Bill[];
  historyStays: Stay[];
  historyTenants: Tenant[];
  historyBills: Bill[];
  /** The owner's details from the Settings tab: shown on bills and on the tenant form. */
  profile: Profile;
}

export interface Profile {
  /** "Sharma Niwas": the house, as named on bills. */
  propertyName: string;
  ownerName: string;
  /** Where tenants send their filled-in forms (WhatsApp). */
  ownerPhone: string;
  /** "name@okbank": printed on bills with a QR code to pay. */
  upiId: string;
  address: string;
  /** Public key that tenant forms are locked with (only this Sheet holds the matching secret). */
  inviteKey: string;
}

export const EMPTY_PROFILE: Profile = { propertyName: "", ownerName: "", ownerPhone: "", upiId: "", address: "", inviteKey: "" };

/** A tenant without ids, as typed into the "new tenants" form. */
export type TenantDraft = Partial<Record<TenantField, string>>;

/** Who is using the app: their Google account, and what the Sheet lets them do.
 * Owner: owns the Sheet (manages people). Editor: can change data. Viewer: reads only. */
export interface Me {
  Name: string;
  Email: string;
  Role: Role;
}
