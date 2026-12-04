/* Where the Sheet backend lives (Apps Script /exec URL) and the access key it requires.
 * The URL of the live Sheet is built in (it returns nothing without the key); the key is
 * typed once per device and kept in localStorage there, never in the code or the repo.
 * A setup link (/connect#url=...&key=...) can fill both in one tap; the values sit in the
 * #fragment, which browsers never send to any server.
 */
import { useSyncExternalStore } from "react";
import { clearCachedData } from "../data/cache";

export interface Connection {
  url: string;
  key: string;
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
    cached = parsed && isValidApiUrl(url) && isValidKey(parsed.key ?? "") ? { url, key: parsed.key! } : null;
  } catch {
    cached = null;
  }
  return cached;
}

export function setConnection(connection: Connection | null): void {
  // A different (or no) connection must never show the previous one's data.
  clearCachedData();
  try {
    if (connection) localStorage.setItem(STORAGE_KEY, JSON.stringify({ url: connection.url.trim(), key: connection.key.trim() }));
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

/** Reads url/key from a setup link's #fragment, if present. */
export function connectionFromHash(hash: string): Partial<Connection> {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return { url: params.get("url") ?? undefined, key: params.get("key") ?? undefined };
}
