/* "Received": marks every Due part of the given bills as Paid (see paidVersion), after a
 * receipt-style confirmation listing what is being marked. The screen updates at once and
 * the button shows "Saving…" while all bills are saved in one call; the toast comes once
 * the Sheet has them. With a phone number, it offers to send the tenant a WhatsApp receipt. */
import { useState } from "react";
import { errorCode } from "../../api/client";
import { amountDue, paidVersion } from "../../data/billing";
import { withBillsPaid } from "../../data/changes";
import { useStore } from "../../data/store";
import type { Bill, RentalData } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { useConfirm } from "../../ui/Confirm";
import { useToast } from "../../ui/Toast";
import { receiptHref, receiptLines } from "./receipt";

export function useMarkReceived() {
  const { run } = useStore();
  const i18n = useI18n();
  const { t, error } = i18n;
  const ask = useConfirm();
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  /** `key` identifies what is being marked (a stay or a bill), so only its button shows busy.
   * `room` names it in the receipt; `phone` (optional) is where the receipt can go. */
  const markReceived = async (key: string, bills: Bill[], where: string, room: string, phone?: string): Promise<void> => {
    const due = bills.filter((b) => amountDue(b) > 0);
    if (!due.length || busyId) return;
    const total = due.reduce((sum, b) => sum + amountDue(b), 0);
    const lines = receiptLines(due, "Due", i18n);
    const ok = await ask({
      title: t.home.confirmTitle,
      message: where,
      lines,
      total: { label: t.bill.total, value: formatMoney(total) },
      confirmLabel: t.home.confirmYes,
    });
    if (!ok) return;
    // Shows as received at once; one call saves every bill, then the toast confirms it.
    setBusyId(key);
    const receipt = receiptHref(phone, room, lines, i18n);
    toast(t.common.saving, { pending: true });
    const apply = (data: RentalData) => withBillsPaid(data, due);
    run({ action: "saveBills", bills: due.map(paidVersion) }, apply)
      .catch(async (err: unknown) => {
        // A Sheet script from before batch saving: save the bills one by one instead.
        if (errorCode(err) !== "unknown_action") throw err;
        for (const bill of due) await run({ action: "saveBill", bill: paidVersion(bill) }, apply);
      })
      .then(() => toast(t.home.received, receipt ? { action: { label: t.receipt.send, onClick: () => window.open(receipt, "_blank", "noopener") } } : undefined))
      .catch((err: unknown) => toast(error(errorCode(err)), { tone: "error" }))
      .finally(() => setBusyId(null));
  };

  return { markReceived, busyId };
}
