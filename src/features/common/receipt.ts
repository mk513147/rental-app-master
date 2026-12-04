/* Receipt lines ("Dec 2026 · Rent  ₹6,000") for the "Mark as received?" confirmation, and
 * the same receipt as a WhatsApp message for the tenant. */
import { billAmounts } from "../../data/billing";
import type { Bill, PaymentStatus } from "../../data/types";
import type { I18n } from "../../i18n/language";
import { whatsappHref } from "../../lib/contact";
import { formatMoney } from "../../lib/format";
import type { ConfirmLine } from "../../ui/Confirm";

/** One line per part of each bill that is in `status` and has an amount. */
export function receiptLines(bills: Bill[], status: PaymentStatus, { t, month }: Pick<I18n, "t" | "month">): ConfirmLine[] {
  return bills.flatMap((bill) => {
    const { units, charge } = billAmounts(bill);
    const lines: ConfirmLine[] = [];
    if (bill["Rent status"] === status) lines.push({ label: `${month(bill.Month)} · ${t.room.rent}`, value: formatMoney(bill.Rent ?? 0) });
    if (bill["Electric status"] === status && charge !== null) {
      lines.push({ label: `${month(bill.Month)} · ${t.room.electricity} (${t.room.units(units ?? 0)})`, value: formatMoney(charge) });
    }
    return lines;
  });
}

/** A wa.me link with the receipt, or null without a usable phone number. */
export function receiptHref(phone: string | undefined, room: string, lines: ConfirmLine[], i18n: Pick<I18n, "t">): string | null {
  if (!phone || !lines.length) return null;
  const { t } = i18n;
  const total = lines.reduce((sum, l) => sum + Number(l.value.replace(/[^\d.-]/g, "")), 0);
  const text = [
    `${t.receipt.title} · ${room}`,
    ...lines.map((l) => `${l.label}: ${l.value}`),
    `${t.receipt.total}: ${formatMoney(total)}`,
    t.receipt.thanks,
  ].join("\n");
  return whatsappHref(phone, text);
}
