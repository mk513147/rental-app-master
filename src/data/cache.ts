/* The last data read from the Sheet, kept on this device so the app opens instantly (and
 * shows something while Google asks to continue). Tied to the spreadsheet's id; cleared when
 * the device signs out or switches Sheet. */
import type { Me, RentalData } from "./types";
import { EMPTY_PROFILE } from "./types";

const CACHE_KEY = "rentbook_cache_v2";
const OLD_CACHE_KEY = "rental_app_cache_v1";

export interface Cached {
  key: string;
  data: RentalData;
  me?: Me;
}

export function readCachedData(key: string): Cached | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const cached = raw ? (JSON.parse(raw) as Cached) : null;
    if (!cached || cached.key !== key || !cached.data?.rooms) return null;
    return { ...cached, data: { ...cached.data, profile: { ...EMPTY_PROFILE, ...cached.data.profile } } };
  } catch {
    return null;
  }
}

export function writeCachedData(key: string, reply: { data: RentalData; me?: Me }): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ key, data: reply.data, me: reply.me }));
  } catch {
    // Storage full or blocked: the app just loads from the Sheet next time.
  }
}

export function clearCachedData(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(OLD_CACHE_KEY);
  } catch {
    // nothing stored
  }
}
