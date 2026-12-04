/* The Income screen's numbers: what was collected per month and per room in a year (Jan–Dec)
 * or an Indian financial year (Apr–Mar). Counted by bill month, current and past tenants
 * alike. Pure, for tests. */
import { amountDue, billAmounts } from "./billing";
import { addMonths } from "./months";
import type { Bill, MonthKey, RentalData } from "./types";

export interface Amounts {
  rent: number;
  electricity: number;
  /** rent + electricity received */
  collected: number;
  /** what the bills add up to */
  billed: number;
  /** still marked Due */
  due: number;
}

export interface MonthIncome extends Amounts {
  month: MonthKey;
}

export interface RoomIncome extends Amounts {
  roomId: string;
  room: string;
}

export interface IncomeReport {
  months: MonthIncome[];
  totals: Amounts;
  /** Most collected first. */
  rooms: RoomIncome[];
  /** Collected per month, over the months that have bills. */
  average: number;
}

const zero = (): Amounts => ({ rent: 0, electricity: 0, collected: 0, billed: 0, due: 0 });

function add(target: Amounts, bill: Bill): void {
  const { charge, total } = billAmounts(bill);
  const rent = bill["Rent status"] === "Paid" ? bill.Rent ?? 0 : 0;
  const electricity = bill["Electric status"] === "Paid" ? charge ?? 0 : 0;
  target.rent += rent;
  target.electricity += electricity;
  target.collected += rent + electricity;
  target.billed += total;
  target.due += amountDue(bill);
}

/** The 12 months of a calendar year, or of the financial year starting in April of `year`. */
export function periodMonths(year: number, financial: boolean): MonthKey[] {
  const first = `${year}-${financial ? "04" : "01"}`;
  return Array.from({ length: 12 }, (_, i) => addMonths(first, i));
}

/** The year whose period contains `month` (for a financial year: the April it starts in). */
export function periodYearOf(month: MonthKey, financial: boolean): number {
  const [y, m] = month.split("-").map(Number);
  return financial && m < 4 ? y - 1 : y;
}

export function incomeReport(data: RentalData, months: MonthKey[]): IncomeReport {
  const byMonth = new Map(months.map((month) => [month, { month, ...zero() } as MonthIncome]));
  const byRoom = new Map<string, RoomIncome>();
  const totals = zero();
  const roomName = new Map(data.rooms.map((r) => [r.RoomId, r.Room]));

  for (const bill of [...data.bills, ...data.historyBills]) {
    const month = byMonth.get(bill.Month);
    if (!month) continue;
    add(month, bill);
    add(totals, bill);
    let room = byRoom.get(bill.RoomId);
    if (!room) {
      room = { roomId: bill.RoomId, room: roomName.get(bill.RoomId) ?? bill.Room, ...zero() };
      byRoom.set(bill.RoomId, room);
    }
    add(room, bill);
  }

  const list = [...byMonth.values()];
  const withBills = list.filter((m) => m.billed > 0).length;
  return {
    months: list,
    totals,
    rooms: [...byRoom.values()].sort((a, b) => b.collected - a.collected || a.room.localeCompare(b.room)),
    average: withBills ? Math.round(totals.collected / withBills) : 0,
  };
}
