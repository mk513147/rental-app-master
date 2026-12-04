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

export function numberToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}
