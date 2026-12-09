/* What the app can ask of the Sheet. src/api/engine.ts carries each one out. */
import type { Bill, DepositStatus, Profile, Room, Stay, Tenant, TenantDraft } from "../data/types";

/** A tenant as typed in the "new tenants" form, plus who filled it in. */
export type NewTenant = TenantDraft & { "Filled by"?: string };

export type Action =
  | { action: "load" }
  | { action: "saveRoom"; room: Partial<Room> }
  | { action: "saveStay"; stay: Pick<Stay, "StayId"> & Partial<Pick<Stay, "Deposit" | "Deposit status" | "Note">> }
  | { action: "saveTenant"; tenant: Partial<Tenant> }
  | { action: "saveBill"; bill: Partial<Bill> }
  | { action: "saveBills"; bills: Partial<Bill>[] }
  | { action: "deleteBill"; billId: string }
  | { action: "startStay"; stay: Pick<Stay, "RoomId" | "Due day" | "Start month"> & { Deposit?: number | null }; tenants: NewTenant[] }
  | { action: "moveToHistory"; stayId: string; endMonth: string; depositStatus?: DepositStatus }
  | { action: "saveProfile"; profile: Partial<Omit<Profile, "inviteKey">> }
  /** Stores the key pair tenant forms are locked with, unless the Sheet already has one. */
  | { action: "setInviteKeys"; publicKey: string; secret: string };

export type WriteAction = Exclude<Action, { action: "load" }>;
