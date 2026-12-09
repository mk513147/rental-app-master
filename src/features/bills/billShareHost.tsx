/* One "Send bill" sheet for the whole app, so any screen (or a toast after making a bill)
 * can open it: openBillShare(roomId, billId). */
import { useSyncExternalStore } from "react";
import type { ApiReply } from "../../api/client";
import { BillShareSheet } from "./BillShareSheet";

let open: { roomId: string; billId: string } | null = null;
const listeners = new Set<() => void>();
const set = (value: typeof open) => {
  open = value;
  listeners.forEach((l) => l());
};

export function openBillShare(roomId: string, billId: string): void {
  set({ roomId, billId });
}

/** The bill a save just made or changed: the one for this stay and month in the reply. */
export function savedBillId(reply: ApiReply | null, stayId: string, month: string): string | null {
  return reply?.data.bills.find((b) => b.StayId === stayId && b.Month === month)?.BillId ?? null;
}

export function BillShareHost() {
  const current = useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => open);
  return current ? <BillShareSheet key={current.billId} roomId={current.roomId} billId={current.billId} onClose={() => set(null)} /> : null;
}
