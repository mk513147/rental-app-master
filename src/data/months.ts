import type { MonthKey } from "./types";

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function isMonthKey(value: string): boolean {
  return MONTH_KEY.test(value);
}

export function toMonthKey(date: Date): MonthKey {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function currentMonth(now: Date = new Date()): MonthKey {
  return toMonthKey(now);
}

export function addMonths(month: MonthKey, count: number): MonthKey {
  const [y, m] = month.split("-").map(Number);
  return toMonthKey(new Date(y, m - 1 + count, 1));
}

/** "Dec 2026", or with another language's month names. */
export function formatMonthWith(month: MonthKey, names: string[] = MONTH_NAMES): string {
  const match = MONTH_KEY.exec(month);
  if (!match) return month || "";
  return `${names[Number(match[2]) - 1]} ${match[1]}`;
}

/** Month keys sort correctly as plain strings. */
export function compareMonths(a: MonthKey, b: MonthKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
