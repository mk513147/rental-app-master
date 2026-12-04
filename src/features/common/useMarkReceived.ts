/* "Received": marks every Due part of the given bills as Paid (see paidVersion), after a
 * receipt-style confirmation listing what is being marked. The screen updates at once;
 * all bills are saved in one call in the background. */
import { useState } from "react";
import { errorCode } from "../../api/client";
import { amountDue, billAmounts, paidVersion } from "../../data/billing";
import { withBillsPaid } from "../../data/changes";
import { useStore } from "../../data/store";
import type { Bill, RentalData } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { useConfirm, type ConfirmLine } from "../../ui/Confirm";
import { useToast } from "../../ui/Toast";

export function useMarkReceived() {
  const { run } = useStore();
  const { t, error, month } = useI18n();
  const ask = useConfirm();
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  /** One receipt line per Due part that has an amount. */
  const receiptLines = (bills: Bill[]): ConfirmLine[] =>
    bills.flatMap((bill) => {
      const { units, charge } = billAmounts(bill);
      const lines: ConfirmLine[] = [];
      if (bill["Rent status"] === "Due") lines.push({ label: `${month(bill.Month)} · ${t.room.rent}`, value: formatMoney(bill.Rent ?? 0) });
      if (bill["Electric status"] === "Due" && charge !== null) {
        lines.push({ label: `${month(bill.Month)} · ${t.room.electricity} (${t.room.units(units ?? 0)})`, value: formatMoney(charge) });
      }
      return lines;
    });

  /** `key` identifies what is being marked (a stay or a bill), so only its button shows busy. */
  const markReceived = async (key: string, bills: Bill[], where: string): Promise<void> => {
    const due = bills.filter((b) => amountDue(b) > 0);
    if (!due.length || busyId) return;
    const total = due.reduce((sum, b) => sum + amountDue(b), 0);
    const ok = await ask({
      title: t.home.confirmTitle,
      message: where,
      lines: receiptLines(due),
      total: { label: t.bill.total, value: formatMoney(total) },
      confirmLabel: t.home.confirmYes,
    });
    if (!ok) return;
    // Shows as received at once; one call saves every bill in the background.
    setBusyId(key);
    toast(t.home.received);
    const apply = (data: RentalData) => withBillsPaid(data, due);
    run({ action: "saveBills", bills: due.map(paidVersion) }, apply)
      .catch(async (err: unknown) => {
        // A Sheet script from before batch saving: save the bills one by one instead.
        if (errorCode(err) !== "unknown_action") throw err;
        for (const bill of due) await run({ action: "saveBill", bill: paidVersion(bill) }, apply);
      })
      .catch((err: unknown) => toast(error(errorCode(err)), { tone: "error" }))
      .finally(() => setBusyId(null));
  };

  return { markReceived, busyId };
}
