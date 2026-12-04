/* Talks to apps-script/Code.gs. Every action returns the full, fresh data set, so the app
 * never drifts from the Sheet. POST with a text/plain body: a
 * "simple" request, which Apps Script accepts without a CORS preflight.
 * Errors carry a code (not text), so the screen can show them in the chosen language.
 */
import type { Bill, RentalData, Room, Stay, Tenant, TenantDraft } from "../data/types";
import type { Connection } from "./connection";

const TIMEOUT_MS = 30000;

export type Action =
  | { action: "load" }
  | { action: "saveRoom"; room: Partial<Room> }
  | { action: "saveTenant"; tenant: Partial<Tenant> }
  | { action: "saveBill"; bill: Partial<Bill> }
  | { action: "saveBills"; bills: Partial<Bill>[] }
  | { action: "deleteBill"; billId: string }
  | { action: "startStay"; stay: Pick<Stay, "RoomId" | "Due day" | "Start month">; tenants: TenantDraft[] }
  | { action: "moveToHistory"; stayId: string; endMonth: string };

export interface ApiReply {
  data: RentalData;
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

interface RawReply {
  ok: boolean;
  code?: string;
  data?: RentalData;
}

export async function callApi(connection: Connection, body: Action): Promise<ApiReply> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  let reply: RawReply;
  try {
    const res = await fetch(connection.url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ key: connection.key, ...body }),
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) throw new ApiError("http");
    reply = (await res.json()) as RawReply;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(controller.signal.aborted ? "timeout" : "network");
  } finally {
    window.clearTimeout(timer);
  }
  if (!reply.ok || !reply.data) throw new ApiError(reply.code || "unknown");
  return { data: reply.data };
}
