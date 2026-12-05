/* Talks to apps-script/Code.gs. Every data action returns the full, fresh data set, so the
 * app never drifts from the Sheet. POST with a text/plain body: a "simple" request, which
 * Apps Script accepts without a CORS preflight.
 * Errors carry a code (not text), so the screen can show them in the chosen language.
 */
import type { AppUser, Bill, DepositStatus, Me, RentalData, Role, Room, Stay, Tenant, TenantDraft } from "../data/types";
import type { Connection } from "./connection";

const TIMEOUT_MS = 30000;

/** Calls still on their way to or from the Sheet, so an app update can wait for them. */
let inFlight = 0;

/** Resolves once no call is in flight (or after `maxMs`, so an update never hangs). */
export async function whenApiIdle(maxMs = 15000): Promise<void> {
  const until = Date.now() + maxMs;
  while (inFlight > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 150));
}

export interface UserInput {
  UserId?: string;
  Username?: string;
  Name?: string;
  Role?: Role;
  Active?: boolean;
  /** Only when setting or resetting it. */
  Password?: string;
}

export type Action =
  | { action: "load" }
  | { action: "saveRoom"; room: Partial<Room> }
  | { action: "saveStay"; stay: Pick<Stay, "StayId"> & Partial<Pick<Stay, "Deposit" | "Deposit status" | "Note">> }
  | { action: "saveTenant"; tenant: Partial<Tenant> }
  | { action: "saveBill"; bill: Partial<Bill> }
  | { action: "saveBills"; bills: Partial<Bill>[] }
  | { action: "deleteBill"; billId: string }
  | { action: "startStay"; stay: Pick<Stay, "RoomId" | "Due day" | "Start month"> & { Deposit?: number | null }; tenants: TenantDraft[] }
  | { action: "moveToHistory"; stayId: string; endMonth: string; depositStatus?: DepositStatus }
  | { action: "saveUser"; user: UserInput }
  | { action: "logoutUser"; userId: string }
  | { action: "changePassword"; current: string; next: string };

/** Actions that end a session: the script answers with no data. */
export type SessionAction = { action: "logout" } | { action: "logoutEverywhere" };

export interface ApiReply {
  data: RentalData;
  me?: Me;
  /** Only for owners. */
  users?: AppUser[];
}

export interface LoginReply extends ApiReply {
  token: string;
}

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** The error code of anything thrown by callApi. */
export function errorCode(err: unknown): string {
  return err instanceof ApiError ? err.code : "unknown";
}

interface RawReply extends Partial<LoginReply> {
  ok: boolean;
  code?: string;
}

async function post(url: string, body: object): Promise<RawReply> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  inFlight += 1;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) throw new ApiError("http");
    const reply = (await res.json()) as RawReply;
    if (!reply.ok) throw new ApiError(reply.code || "unknown");
    return reply;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(controller.signal.aborted ? "timeout" : "network");
  } finally {
    window.clearTimeout(timer);
    inFlight -= 1;
  }
}

function credentials(connection: Connection): { token: string } | { key: string } {
  return connection.token ? { token: connection.token } : { key: connection.key ?? "" };
}

export async function callApi(connection: Connection, body: Action): Promise<ApiReply> {
  const reply = await post(connection.url, { ...credentials(connection), ...body });
  if (!reply.data) throw new ApiError("unknown");
  return { data: reply.data, me: reply.me, users: reply.users };
}

/** Ends this device's session (or every session of this person). */
export async function endSession(connection: Connection, body: SessionAction): Promise<void> {
  await post(connection.url, { ...credentials(connection), ...body });
}

export async function login(url: string, username: string, password: string): Promise<LoginReply> {
  const reply = await post(url, { action: "login", username, password });
  if (!reply.token || !reply.data) throw new ApiError("unknown");
  return { token: reply.token, data: reply.data, me: reply.me, users: reply.users };
}
