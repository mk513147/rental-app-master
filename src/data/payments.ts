/* "Record payment": money a tenant hands over, put toward what they owe. It clears the
 * oldest dues first (each month's rent, then its electricity), so a part payment, a late
 * electricity bill or a lump sum for several months all work the same way. Whatever does
 * not cover a whole part stays on that bill as "Part paid". Pure, for tests. */
import { amountDue, dueParts, MONEY_EPSILON, partPaid, roundMoney, sortBills, withHeld } from "./billing";
import type { Bill } from "./types";

export interface PaymentLine {
  bill: Bill;
  part: "rent" | "electricity";
  /** Put toward this part now. */
  amount: number;
  /** What this part still owed before the payment. */
  owed: number;
}

export interface PaymentPlan {
  /** The bills the payment changes, as they will be saved. */
  bills: Bill[];
  lines: PaymentLine[];
  /** "2026-12-05" */
  date: string;
  /** Money put toward the bills (never more than they owe). */
  applied: number;
  /** Still owed on the given bills afterwards. */
  left: number;
}

/** Today on this device, "2026-12-05". */
export function today(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function totalDue(bills: Bill[]): number {
  return roundMoney(bills.reduce((sum, b) => sum + amountDue(b), 0));
}

export function planPayment(bills: Bill[], amount: number, date: string): PaymentPlan {
  let money = roundMoney(Math.max(0, amount));
  const changed: Bill[] = [];
  const lines: PaymentLine[] = [];
  for (const bill of sortBills(bills)) {
    if (money <= MONEY_EPSILON) break;
    const due = dueParts(bill);
    const part = partPaid(bill);
    const owedRent = roundMoney(due.rent - part.rent);
    const owedElectricity = roundMoney(due.electricity - part.electricity);
    const toRent = Math.min(money, owedRent);
    money = roundMoney(money - toRent);
    const toElectricity = Math.min(money, owedElectricity);
    money = roundMoney(money - toElectricity);
    if (toRent > MONEY_EPSILON) lines.push({ bill, part: "rent", amount: roundMoney(toRent), owed: owedRent });
    if (toElectricity > MONEY_EPSILON) lines.push({ bill, part: "electricity", amount: roundMoney(toElectricity), owed: owedElectricity });
    if (toRent + toElectricity <= MONEY_EPSILON) continue;
    const held = part.rent + part.electricity + toRent + toElectricity;
    changed.push({ ...withHeld(bill, held), "Paid on": date });
  }
  const applied = roundMoney(Math.max(0, amount) - money);
  return { bills: changed, lines, date, applied, left: roundMoney(totalDue(bills) - applied) };
}
