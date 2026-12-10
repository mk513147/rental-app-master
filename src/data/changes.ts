/* Local guesses of what the Sheet will store after an action, so the screen can update
 * before the Sheet answers (see store.tsx). The Sheet's reply always replaces them. */
import { paidVersion } from "./billing";
import type { Bill, RentalData } from "./types";

let tempCounter = 0;

/** Replaces the bill with the same BillId, or adds it with a temporary id. */
export function withBill(data: RentalData, bill: Partial<Bill>): RentalData {
  const stay = data.stays.find((s) => s.StayId === bill.StayId);
  const full = {
    RoomId: stay?.RoomId ?? "", Room: stay?.Room ?? "", "Entry date": "", Note: "", ...bill,
    BillId: bill.BillId || `pending-${++tempCounter}`,
  } as Bill;
  const exists = data.bills.some((b) => b.BillId === full.BillId);
  return { ...data, bills: exists ? data.bills.map((b) => (b.BillId === full.BillId ? { ...b, ...full } : b)) : [...data.bills, full] };
}

/** Marks the given bills as received (only parts that have an amount). */
export function withBillsPaid(data: RentalData, bills: Bill[]): RentalData {
  const ids = new Set(bills.map((b) => b.BillId));
  return { ...data, bills: data.bills.map((b) => (ids.has(b.BillId) ? paidVersion(b) : b)) };
}

/** Replaces each given bill (same BillId) with the version given. */
export function withBills(data: RentalData, bills: Bill[]): RentalData {
  const byId = new Map(bills.map((b) => [b.BillId, b]));
  return { ...data, bills: data.bills.map((b) => byId.get(b.BillId) ?? b) };
}

export function withoutBill(data: RentalData, billId: string): RentalData {
  return { ...data, bills: data.bills.filter((b) => b.BillId !== billId) };
}
