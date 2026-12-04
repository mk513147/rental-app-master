/* Where the Sheet backend lives (Apps Script /exec URL) and how this device proves who it
 * is: a login token (after a username + password login) or the owner's master access key.
 * The URL of the live Sheet is built in (it returns nothing without a token or key); the
 * token or key is kept in localStorage on this device only, never in the code or the repo.
 * Setup links put values in the #fragment (e.g. /connect#u=priya), which browsers never
 * send to any server.
 */
import { useSyncExternalStore } from "react";
import { clearCachedData, writeCachedData, type Cached } from "../data/cache";

export interface Connection {
  url: string;
  /** The owner's master access key (first setup, or when every password is forgotten). */
  key?: string;
  /** A login session from the Users tab. */
  token?: string;
}

/** The live Sheet's web app. Dev builds leave it out so they talk to the local mock instead. */
const LIVE_SHEET_API_URL = "https://script.google.com/macros/s/AKfycbzrj_oY1SeAqtrKmbv6Q9ocursCuHi8PShrL8nfivxmymotuxQrSxh868thMeE8i_aQ/exec";
export const BUILT_IN_API_URL: string | null = import.meta.env.DEV ? null : LIVE_SHEET_API_URL;

const STORAGE_KEY = "rental_app_connection_v1";
const API_URL_PATTERNS = [
  /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/exec$/, // local mock API (vite-plugins/mockSheetApi.ts)
];
const MIN_KEY_LENGTH = 8;

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Connection | null = null;

export function isValidApiUrl(url: string): boolean {
  return API_URL_PATTERNS.some((p) => p.test(url.trim()));
}

export function isValidKey(key: string): boolean {
  return key.trim().length >= MIN_KEY_LENGTH;
}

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
    // The live app always uses its built-in URL, so a device saved with an older deployment's
    // URL moves to the current one by itself. Only dev builds use a saved URL.
    const url = BUILT_IN_API_URL || parsed?.url || "";
    const token = typeof parsed?.token === "string" && parsed.token ? parsed.token : undefined;
    const key = !token && isValidKey(parsed?.key ?? "") ? parsed!.key!.trim() : undefined;
    cached = parsed && isValidApiUrl(url) && (token || key) ? { url, ...(token ? { token } : { key }) } : null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Saves (or forgets) this device's connection. `seed` is the data a login already brought,
 * so the app opens with it instead of loading again. */
export function setConnection(connection: Connection | null, seed?: Omit<Cached, "url">): void {
  // A different (or no) connection must never show the previous one's data.
  clearCachedData();
  if (connection && seed) writeCachedData(connection.url.trim(), seed);
  try {
    if (connection) {
      const saved = connection.token ? { url: connection.url.trim(), token: connection.token } : { url: connection.url.trim(), key: connection.key?.trim() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    }
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the app will ask again next time.
  }
  listeners.forEach((l) => l());
}

export function useConnection(): Connection | null {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getConnection);
}

/** Reads url / key / username from a setup or login link's #fragment, if present. */
export function connectionFromHash(hash: string): { url?: string; key?: string; username?: string } {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return { url: params.get("url") ?? undefined, key: params.get("key") ?? undefined, username: params.get("u") ?? undefined };
}

/** A link that opens the login screen with the username filled in (never a password). */
export function loginLink(username: string): string {
  return `${location.origin}${import.meta.env.BASE_URL}connect#u=${encodeURIComponent(username)}`;
}
