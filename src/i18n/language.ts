/* The chosen language (English or Hindi), remembered on this device. The first time, it
 * follows the phone's language. */
import { useSyncExternalStore } from "react";
import { formatMonthWith } from "../data/months";
import type { MonthKey } from "../data/types";
import { en, hi, type ErrorCode, type Strings } from "./strings";

export type Language = "en" | "hi";
export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी" },
];

const STORAGE_KEY = "rental_app_language_v1";
const STRINGS: Record<Language, Strings> = { en, hi };
const listeners = new Set<() => void>();
let inMemory: Language | null = null;

function phoneLanguage(): Language {
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("hi") ? "hi" : "en";
}

export function getLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "hi") return saved;
  } catch {
    // Storage blocked: fall through.
  }
  return inMemory ?? phoneLanguage();
}

export function setLanguage(language: Language): void {
  inMemory = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage blocked: the choice lasts for this page load.
  }
  document.documentElement.lang = language;
  listeners.forEach((l) => l());
}

export function useLanguage(): Language {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getLanguage);
}

export interface I18n {
  t: Strings;
  language: Language;
  /** "Dec 2026" / "दिस 2026" */
  month: (key: MonthKey) => string;
  /** A backend or network error in the chosen language. */
  error: (code: string | undefined) => string;
}

export function useI18n(): I18n {
  const language = useLanguage();
  const t = STRINGS[language];
  return {
    t,
    language,
    month: (key) => formatMonthWith(key, t.monthNames),
    error: (code) => (code && code in t.errors ? t.errors[code as ErrorCode] : t.errors.unknown),
  };
}
