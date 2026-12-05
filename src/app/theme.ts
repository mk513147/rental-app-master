/* Appearance, remembered on this device: light / dark / follow the phone, and an accent
 * colour. Applied as data-theme / data-accent on <html>; global.css holds the colours.
 * index.html applies the saved choice before the first paint, so there is no flash. */
import { useSyncExternalStore } from "react";

export type ThemeMode = "system" | "light" | "dark";
export type Accent = "indigo" | "ocean" | "emerald" | "plum" | "saffron" | "graphite";

export const ACCENTS: { id: Accent; color: string }[] = [
  { id: "indigo", color: "#4f46e5" },
  { id: "ocean", color: "#0b72c9" },
  { id: "emerald", color: "#0f8a6a" },
  { id: "plum", color: "#9b3fc4" },
  { id: "saffron", color: "#c2410c" },
  { id: "graphite", color: "#334155" },
];

interface Appearance {
  mode: ThemeMode;
  accent: Accent;
}

const STORAGE_KEY = "rental_app_theme_v1"; // read by the inline script in index.html too
const DEFAULT: Appearance = { mode: "system", accent: "indigo" };
const listeners = new Set<() => void>();
let current: Appearance = read();
const darkQuery = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;

function read(): Appearance {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Appearance> | null;
    return {
      mode: saved?.mode === "light" || saved?.mode === "dark" || saved?.mode === "system" ? saved.mode : DEFAULT.mode,
      accent: ACCENTS.some((a) => a.id === saved?.accent) ? (saved!.accent as Accent) : DEFAULT.accent,
    };
  } catch {
    return DEFAULT;
  }
}

function isDark(mode: ThemeMode): boolean {
  return mode === "dark" || (mode === "system" && Boolean(darkQuery?.matches));
}

/** Puts the current choice on <html> and colours the phone's status bar to match. */
export function applyTheme(): void {
  const root = document.documentElement;
  const dark = isDark(current.mode);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.accent = current.accent;
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0e14" : "#f6f7fb");
}

export function setAppearance(change: Partial<Appearance>): void {
  current = { ...current, ...change };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Storage blocked: the choice lasts for this page load.
  }
  applyTheme();
  listeners.forEach((l) => l());
}

export function useAppearance(): Appearance {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => current);
}

export function setUpTheme(): void {
  applyTheme();
  darkQuery?.addEventListener("change", () => {
    if (current.mode === "system") applyTheme();
  });
}
