/* "Received": opens "Record payment" for the given bills (all of a tenant's dues, or one
 * bill), with the full amount filled in; a smaller amount is a part payment, put toward
 * the oldest dues first (see src/data/payments.ts). The screen updates at once and the
 * button shows "Saving…" while the bills are saved in one call; the toast comes once the
 * Sheet has them. With a phone number, it offers to send the tenant a WhatsApp receipt. */
import { useState } from "react";
import { errorCode } from "../../api/client";
import { amountDue } from "../../data/billing";
import { withBills } from "../../data/changes";
import { useStore } from "../../data/store";
import type { Bill, RentalData } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { useToast } from "../../ui/Toast";
import { askPayment } from "./PaymentSheet";
import { receiptHref } from "./receipt";

export function useMarkReceived() {
  const { run } = useStore();
  const i18n = useI18n();
  const { t, error } = i18n;
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  /** `key` identifies what is being marked (a stay or a bill), so only its button shows busy.
   * `room` names it in the receipt; `phone` (optional) is where the receipt can go. */
  const markReceived = async (key: string, bills: Bill[], where: string, room: string, phone?: string): Promise<void> => {
    const due = bills.filter((b) => amountDue(b) > 0);
    if (!due.length || busyId) return;
    const plan = await askPayment({ bills: due, where });
    if (!plan?.bills.length) return;
    // Shows as received at once; one call saves every bill, then the toast confirms it.
    setBusyId(key);
    const receipt = receiptHref(phone, room, plan, i18n);
    toast(t.common.saving, { pending: true });
    const apply = (data: RentalData) => withBills(data, plan.bills);
    const done = plan.left > 0 ? t.recordPayment.savedPart(formatMoney(plan.applied), formatMoney(plan.left)) : t.home.received;
    run({ action: "saveBills", bills: plan.bills }, apply)
      .catch(async (err: unknown) => {
        // A Sheet script from before batch saving: save the bills one by one instead.
        if (errorCode(err) !== "unknown_action") throw err;
        for (const bill of plan.bills) await run({ action: "saveBill", bill }, apply);
      })
      .then(() => toast(done, receipt ? { action: { label: t.receipt.send, onClick: () => window.open(receipt, "_blank", "noopener") } } : undefined))
      .catch((err: unknown) => toast(error(errorCode(err)), { tone: "error" }))
      .finally(() => setBusyId(null));
  };

  return { markReceived, busyId };
}
