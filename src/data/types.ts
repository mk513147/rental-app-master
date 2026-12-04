/* Records exactly as the Sheet stores them (column names are the keys), as returned by
 * apps-script/Code.gs. Derived bill columns (Units, Electric charge, Total) are not sent:
 * src/data/billing.ts computes them with the same rule as the Sheet formulas.
 */

export type PaymentStatus = "Paid" | "Due" | "N/A";
export type RoomStatus = "Occupied" | "Vacant";

/** "2026-12" */
export type MonthKey = string;

export interface Room {
  RoomId: string;
  Room: string;
  "Electric rate": number | null;
  "Due day": number | null;
  Status: RoomStatus;
  Notes: string;
}

export interface Stay {
  StayId: string;
  RoomId: string;
  Room: string;
  "Due day": number | null;
  "Start month": MonthKey;
  "End month": MonthKey;
  Status: "Active" | "History";
  Note: string;
}

export const TENANT_FIELDS = [
  "Name", "Phone", "Phone 2", "Email", "Aadhaar", "PAN", "Address", "City", "Purpose", "College",
  "Father name", "Father phone", "Father Aadhaar", "Father address",
  "Mother name", "Mother phone", "Mother Aadhaar", "Mother address",
] as const;
export type TenantField = (typeof TENANT_FIELDS)[number];

export type Tenant = { TenantId: string; StayId: string; RoomId: string; Room: string; Person: number | null } & Record<TenantField, string>;

export interface Bill {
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
