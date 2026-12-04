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
  };
}

/** What is still owed on a bill: the parts marked Due. */
export function amountDue(bill: Bill): number {
  const { charge } = billAmounts(bill);
  return (bill["Rent status"] === "Due" ? bill.Rent ?? 0 : 0) + (bill["Electric status"] === "Due" ? charge ?? 0 : 0);
}

export function isSettled(bill: Bill): boolean {
  return bill["Rent status"] !== "Due" && bill["Electric status"] !== "Due";
}

/** Oldest first. */
export function sortBills(bills: Bill[]): Bill[] {
  return [...bills].sort((a, b) => compareMonths(a.Month, b.Month));
}

/** Last meter reading that was actually entered (0 counts: a new meter starts at 0). */
export function lastReading(bills: Bill[]): number | null {
  const sorted = sortBills(bills);
  for (let i = sorted.length - 1; i >= 0; i--) {
    const reading = sorted[i]["Meter reading"];
    if (has(reading)) return reading;
  }
  return null;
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
    Rate: room?.["Electric rate"] ?? last?.Rate ?? null,
    // The first month has no earlier reading, so there is no electricity to charge yet.
    "Electric status": previous === null ? "N/A" : "Due",
  };
}
