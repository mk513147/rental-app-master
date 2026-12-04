/* "View only" switch (Settings), saved on this phone. While it is on the app shows
 * everything and hides every button that would change something. */
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "rental_app_view_only_v1";
const listeners = new Set<() => void>();
let inMemory = false; // fallback when storage is blocked

export function isViewOnly(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return inMemory;
  }
}

export function setViewOnly(on: boolean): void {
  inMemory = on;
  try {
    if (on) localStorage.setItem(STORAGE_KEY, "1");
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the switch lasts for this page load.
  }
  listeners.forEach((l) => l());
}

export function useViewOnly(): boolean {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, isViewOnly);
}
