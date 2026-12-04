/* Records exactly as the Sheet stores them (column names are the keys), as returned by
 * apps-script/Code.gs. Derived bill columns (Units, Electric charge, Total) are not sent:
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
] as const;
export type TenantField = (typeof TENANT_FIELDS)[number];

export type Tenant = { TenantId: string; StayId: string; RoomId: string; Room: string; Person: number | null } & Record<TenantField, string> & Audit;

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
}

export interface RentalData {
  rooms: Room[];
  stays: Stay[];
  tenants: Tenant[];
  bills: Bill[];
  historyStays: Stay[];
  historyTenants: Tenant[];
  historyBills: Bill[];
}

/** A tenant without ids, as typed into the "new tenants" form. */
export type TenantDraft = Partial<Record<TenantField, string>>;

/** A person who can log in (from the Users tab; the password never leaves the script). */
export interface AppUser {
  UserId: string;
  Username: string;
  Name: string;
  Role: Role;
  Active: string;
  "Last login": string;
}

/** Who is using the app: a person, or the owner's master access key. */
export interface Me {
  UserId: string;
  Username: string;
  Name: string;
  Role: Role;
  viaKey?: boolean;
}
