/* The home screen's view of one month: how much was expected, how much came in, and
 * which rooms still owe, still need a bill, are paid up, or are empty. Pure, for tests. */
import { amountDue, billAmounts, readingPending } from "./billing";
import { roomViews, type RoomView } from "./selectors";
import type { Bill, MonthKey, RentalData } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface OwesRow {
  view: RoomView;
  /** Everything still Due for this stay, across months. */
  amount: number;
  /** Oldest month with something Due. */
  oldestMonth: MonthKey;
  /** Days past the rent due date of that oldest month; 0 when not late yet. */
  daysLate: number;
  dueBills: Bill[];
}

export interface Collection {
  month: MonthKey;
  /** Sum of this month's bills. */
  expected: number;
  /** Part of this month's bills marked Paid. */
  collected: number;
  /** Everything still Due, all months. */
  pending: number;
  owes: OwesRow[];
  needsBill: RoomView[];
  paid: RoomView[];
  vacant: RoomView[];
}

/** The day rent falls due in `month` (a due day of 31 in February means its last day). */
export function dueDate(month: MonthKey, dueDay: number | null): Date {
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return new Date(y, m - 1, Math.min(Math.max(dueDay ?? 1, 1), lastDay));
}

export function daysLate(month: MonthKey, dueDay: number | null, today: Date): number {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((start.getTime() - dueDate(month, dueDay).getTime()) / DAY_MS));
}

function collectedOn(bill: Bill): number {
  const { charge } = billAmounts(bill);
  return (bill["Rent status"] === "Paid" ? bill.Rent ?? 0 : 0) + (bill["Electric status"] === "Paid" ? charge ?? 0 : 0);
}

export function collection(data: RentalData, month: MonthKey, today: Date = new Date()): Collection {
  const views = roomViews(data, month);
  const result: Collection = { month, expected: 0, collected: 0, pending: 0, owes: [], needsBill: [], paid: [], vacant: [] };

  for (const view of views) {
    const active = view.active;
    if (!active) {
      result.vacant.push(view);
      continue;
    }
    if (view.monthBill) {
      result.expected += billAmounts(view.monthBill).total;
      result.collected += collectedOn(view.monthBill);
    }
    // Only amounts that exist count: electricity without a meter reading stays Due on the
    // bill (see the room page) but is not collected here.
    const dueBills = active.bills.filter((b) => amountDue(b) > 0);
    const unreadMeter = active.bills.some(readingPending);
    if (dueBills.length) {
      const oldest = dueBills[0];
      result.pending += active.due;
      result.owes.push({ view, amount: active.due, oldestMonth: oldest.Month, daysLate: daysLate(oldest.Month, active.stay["Due day"], today), dueBills });
    } else if (!view.monthBill) {
      result.needsBill.push(view);
    } else if (!unreadMeter) {
      result.paid.push(view);
    }
    if (dueBills.length && !view.monthBill) result.needsBill.push(view);
  }
  // Most overdue first, then the biggest amount.
  result.owes.sort((a, b) => b.daysLate - a.daysLate || b.amount - a.amount);
  return result;
}
