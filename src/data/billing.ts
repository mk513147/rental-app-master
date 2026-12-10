/* Bill maths. The same rule lives in the Sheet as row formulas (apps-script/Code.gs,
 * billFormula_), so the app and the Sheet always show the same numbers:
 *   units  = this reading − previous reading, only when both exist, this one isn't 0,
 *            and the meter went up (a lower reading is a typo, not negative usage)
 *   charge = units × rate, only when there are units and a rate
 *   total  = rent + charge
 */
import { addMonths, compareMonths, currentMonth } from "./months";
import type { Bill, MonthKey, PaymentStatus, Room } from "./types";

export interface BillAmounts {
  units: number | null;
  charge: number | null;
  total: number;
}

const has = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);

/** Highest believable price of one unit of electricity. Home tariffs are about ₹3–15, and
 * landlords charge a little more; anything above this is a slip, usually the rent typed in
 * the wrong box. */
export const MAX_RATE = 50;
/** More units than this in one month is unusual for a rented room: a reading worth checking. */
export const HIGH_UNITS = 1000;

/** True for a per-unit rate no electricity costs (e.g. ₹2800: the rent in the wrong box). */
export function rateTooHigh(rate: number | null | undefined): boolean {
  return has(rate) && rate > MAX_RATE;
}

export function billAmounts(bill: Pick<Bill, "Rent" | "Meter reading" | "Previous reading" | "Rate">): BillAmounts {
  const reading = bill["Meter reading"];
  const previous = bill["Previous reading"];
  const units = has(reading) && has(previous) && reading !== 0 && reading >= previous ? reading - previous : null;
  const charge = units !== null && has(bill.Rate) ? units * bill.Rate : null;
  return { units, charge, total: (has(bill.Rent) ? bill.Rent : 0) + (charge ?? 0) };
}

/** True when the reading is lower than last month's, so no charge could be worked out. */
export function readingWentDown(bill: Pick<Bill, "Meter reading" | "Previous reading">): boolean {
  const reading = bill["Meter reading"];
  const previous = bill["Previous reading"];
  return has(reading) && has(previous) && reading !== 0 && reading < previous;
}

/** Electricity is marked Due but can't be worked out yet: the meter reading is missing. */
export function readingPending(bill: Bill): boolean {
  return bill["Electric status"] === "Due" && billAmounts(bill).charge === null;
}

/** The bill after "received": only parts with an amount become Paid; electricity
 * without a meter reading stays Due. */
export function paidVersion(bill: Bill): Bill {
  const hasCharge = billAmounts(bill).charge !== null;
  return {
    ...bill,
    "Rent status": bill["Rent status"] === "Due" ? "Paid" : bill["Rent status"],
    "Electric status": bill["Electric status"] === "Due" && hasCharge ? "Paid" : bill["Electric status"],
    // Anything paid in part is now paid in full.
    "Part paid": null,
  };
}

/** The bill columns that decide what is owed and what came in. */
export type BillMoney = Pick<Bill, "Rent" | "Meter reading" | "Previous reading" | "Rate" | "Rent status" | "Electric status" | "Part paid">;

export interface Parts {
  rent: number;
  electricity: number;
}

/** Below this, money left over is rounding, not rupees. */
export const MONEY_EPSILON = 0.005;
export const roundMoney = (n: number) => Math.round(n * 100) / 100;

/** The parts marked Due that have an amount (electricity without a reading has none yet). */
export function dueParts(bill: BillMoney): Parts {
  const { charge } = billAmounts(bill);
  return {
    rent: bill["Rent status"] === "Due" ? bill.Rent ?? 0 : 0,
    electricity: bill["Electric status"] === "Due" ? charge ?? 0 : 0,
  };
}

/** A part payment held on the bill, put toward its Due parts, rent first. Never more than
 * those parts add up to: an older app may have marked them Paid without clearing it. */
export function partPaid(bill: BillMoney): Parts {
  const due = dueParts(bill);
  const held = has(bill["Part paid"]) ? Math.max(0, bill["Part paid"]) : 0;
  const rent = Math.min(held, due.rent);
  return { rent, electricity: Math.min(held - rent, due.electricity) };
}

/** What is still owed on a bill: the parts marked Due, less any part payment. */
export function amountDue(bill: BillMoney): number {
  const due = dueParts(bill);
  const part = partPaid(bill);
  return roundMoney(due.rent - part.rent + due.electricity - part.electricity);
}

/** What has come in on a bill: the parts marked Paid, plus any part payment. */
export function amountReceived(bill: BillMoney): Parts & { total: number } {
  const { charge } = billAmounts(bill);
  const part = partPaid(bill);
  const rent = (bill["Rent status"] === "Paid" ? bill.Rent ?? 0 : 0) + part.rent;
  const electricity = (bill["Electric status"] === "Paid" ? charge ?? 0 : 0) + part.electricity;
  return { rent, electricity, total: roundMoney(rent + electricity) };
}

/** The bill holding `held` rupees toward its Due parts: each part the money covers becomes
 * Paid (rent first), and what is left stays as "Part paid" (empty when nothing is). */
export function withHeld<T extends BillMoney>(bill: T, held: number): T {
  const due = dueParts(bill);
  let rentStatus = bill["Rent status"];
  let electricStatus = bill["Electric status"];
  let left = roundMoney(Math.max(0, held));
  if (due.rent > 0 && left >= due.rent - MONEY_EPSILON) {
    rentStatus = "Paid";
    left = roundMoney(left - due.rent);
  }
  // Electricity only once the rent is paid: the money goes to rent first.
  if (rentStatus !== "Due" || due.rent === 0) {
    if (due.electricity > 0 && left >= due.electricity - MONEY_EPSILON) {
      electricStatus = "Paid";
      left = roundMoney(left - due.electricity);
    }
  }
  const stillDue = rentStatus === "Due" || electricStatus === "Due";
  return { ...bill, "Rent status": rentStatus, "Electric status": electricStatus, "Part paid": stillDue && left > MONEY_EPSILON ? left : null } as T;
}

export function isSettled(bill: Bill): boolean {
  return bill["Rent status"] !== "Due" && bill["Electric status"] !== "Due";
}

/** Oldest first. */
export function sortBills(bills: Bill[]): Bill[] {
  return [...bills].sort((a, b) => compareMonths(a.Month, b.Month));
}

/** Last meter reading that was actually entered (0 counts: a new meter starts at 0).
 * Before any: the starting reading typed on the first bill (from the paper records kept
 * before the app), so that number carries on until the meter is next read. */
export function lastReading(bills: Bill[]): number | null {
  const sorted = sortBills(bills);
  for (let i = sorted.length - 1; i >= 0; i--) {
    const reading = sorted[i]["Meter reading"];
    if (has(reading)) return reading;
  }
  const start = sorted[0]?.["Previous reading"];
  return has(start) ? start : null;
}

export interface NewBillDefaults {
  Month: MonthKey;
  Rent: number | null;
  "Previous reading": number | null;
  Rate: number | null;
  "Electric status": PaymentStatus;
}

/** Sensible starting values for the next month's bill of a stay. */
export function nextBillDefaults(stayBills: Bill[], room: Room | undefined, now: Date = new Date()): NewBillDefaults {
  const sorted = sortBills(stayBills);
  const last = sorted[sorted.length - 1];
  const previous = lastReading(sorted);
  return {
    Month: last ? addMonths(last.Month, 1) : currentMonth(now),
    Rent: last?.Rent ?? null,
    "Previous reading": previous,
    // The room's rate, unless it's clearly a mistake; then what the last bill was charged at.
    Rate: [room?.["Electric rate"], last?.Rate].find((rate): rate is number => has(rate) && !rateTooHigh(rate)) ?? null,
    // The first month has no earlier reading, so there is no electricity to charge yet.
    "Electric status": previous === null ? "N/A" : "Due",
  };
}
