const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** "₹6,270" */
export function formatMoney(amount: number): string {
  return money.format(amount);
}

/** Empty input → null; otherwise a number, or NaN when it isn't one. */
export function parseNumberInput(text: string): number | null {
  const trimmed = text.trim().replace(/,/g, "");
  return trimmed === "" ? null : Number(trimmed);
}

/** What a number box keeps of what was typed or pasted: digits only ("₹6,000" → "6000"),
 * Hindi-keyboard digits turned into 0–9, at most one decimal point when `decimals` allows
 * one, and no more than `maxDigits` before the point. Letters are dropped as they're typed. */
export function cleanNumberInput(text: string, decimals = 0, maxDigits = 9): string {
  const ascii = text.replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966));
  const [whole, ...rest] = ascii.replace(decimals ? /[^\d.]/g : /\D/g, "").split(".");
  const digits = whole.replace(/^0+(?=\d)/, "").slice(0, maxDigits);
  return rest.length ? `${digits || "0"}.${rest.join("").slice(0, decimals)}` : digits;
}

export function numberToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

/** "2026-12-05" → "5 Dec" (or "5 Dec 2026"), with the language's month names. */
export function formatDay(date: string, monthNames: string[], withYear = false): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return `${d} ${monthNames[m - 1]}${withYear ? ` ${y}` : ""}`;
}
