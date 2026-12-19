/* Which spreadsheet this device works with. Kept in localStorage on this device only; the
 * Google sign-in itself is in google.ts. Each Google account remembers its last Sheet, so
 * signing in again opens it straight away.
 */
import { useSyncExternalStore } from "react";
import { clearCachedData, writeCachedData, type Cached } from "../data/cache";

export interface Connection {
  spreadsheetId: string;
  /** The spreadsheet's name in Drive. */
  title: string;
  /** Dev only: made-up data kept in this browser instead of a Google Sheet. */
  demo?: boolean;
}

const STORAGE_KEY = "rentbook_connection_v2";
const LAST_SHEET_PREFIX = "rentbook_last_sheet_";
/** Before 2.0: the Apps Script URL and a login token. Removed on first start. */
const OLD_KEYS = ["rental_app_connection_v1"];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Connection | null = null;

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getConnection(): Connection | null {
  const raw = readRaw();
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<Connection>) : null;
    cached = parsed?.spreadsheetId ? { spreadsheetId: parsed.spreadsheetId, title: parsed.title ?? "", ...(parsed.demo ? { demo: true } : {}) } : null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Saves (or forgets) this device's Sheet. `seed` is data already loaded, so the app opens
 * with it. `email` remembers the Sheet for that Google account. */
export function setConnection(connection: Connection | null, options: { seed?: Omit<Cached, "key">; email?: string } = {}): void {
  // A different (or no) Sheet must never show the previous one's data.
  clearCachedData();
  if (connection && options.seed) writeCachedData(connection.spreadsheetId, options.seed);
  try {
    if (connection) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(connection));
      if (options.email && !connection.demo) localStorage.setItem(LAST_SHEET_PREFIX + options.email.toLowerCase(), JSON.stringify(connection));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage blocked (private mode): the app will ask again next time.
  }
  listeners.forEach((l) => l());
}

/** The Sheet this Google account used last on this device, if any. */
export function lastSheetFor(email: string): Connection | null {
  try {
    const raw = localStorage.getItem(LAST_SHEET_PREFIX + email.toLowerCase());
    const parsed = raw ? (JSON.parse(raw) as Connection) : null;
    return parsed?.spreadsheetId ? parsed : null;
  } catch {
    return null;
  }
}

/** Forgets the Sheet (and the account's memory of it), staying signed in, so the app looks
 * for the account's RentBook again: used when the Sheet was deleted or unshared. */
export function forgetSheet(email?: string): void {
  try {
    if (email) localStorage.removeItem(LAST_SHEET_PREFIX + email.toLowerCase());
  } catch {
    // nothing stored
  }
  setConnection(null);
}

export function useConnection(): Connection | null {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getConnection);
}

export function removeOldConnection(): void {
  try {
    OLD_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // nothing stored
  }
}

const BASE = () => `${location.origin}${import.meta.env.BASE_URL}`;

/** A link for a family member: open the app and pick this shared Sheet. */
export function familyLink(spreadsheetId: string): string {
  return `${BASE()}open#s=${encodeURIComponent(spreadsheetId)}`;
}

/** The Sheet id from a family link's #fragment (browsers never send it to any server). */
export function sharedSheetFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get("s");
}
