/* The last reply the Sheet sent, kept on this device so the app opens instantly.
 * Tied to the Sheet's URL; cleared when the device logs out or loses access. */
import type { AppUser, Me, RentalData } from "./types";

const CACHE_KEY = "rental_app_cache_v1";

export interface Cached {
  url: string;
  data: RentalData;
  me?: Me;
  users?: AppUser[];
}

export function readCachedData(url: string): Cached | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const cached = raw ? (JSON.parse(raw) as Cached) : null;
    return cached && cached.url === url && cached.data?.rooms ? cached : null;
  } catch {
    return null;
  }
}

export function writeCachedData(url: string, reply: { data: RentalData; me?: Me; users?: AppUser[] }): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ url, data: reply.data, me: reply.me, users: reply.users }));
  } catch {
    // Storage full or blocked: the app just loads from the Sheet next time.
  }
}

export function clearCachedData(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // nothing stored
  }
}
