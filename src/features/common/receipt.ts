/* Receipt lines ("Dec 2026 · Rent  ₹6,000") for a payment being recorded, and the same
 * receipt as a WhatsApp message for the tenant. */
import { billAmounts } from "../../data/billing";
import type { PaymentPlan } from "../../data/payments";
import type { I18n } from "../../i18n/language";
import { whatsappHref } from "../../lib/contact";
import { formatDay, formatMoney } from "../../lib/format";
import type { ConfirmLine } from "../../ui/Confirm";

/** One line per part of a bill the payment goes to; "(part)" when it doesn't cover it all. */
export function paymentLines(plan: Pick<PaymentPlan, "lines">, { t, month }: Pick<I18n, "t" | "month">): ConfirmLine[] {
  return plan.lines.map(({ bill, part, amount, owed }) => {
    const what = part === "rent" ? t.room.rent : `${t.room.electricity} (${t.room.units(billAmounts(bill).units ?? 0)})`;
    const partial = amount < owed - 0.005 ? ` · ${t.recordPayment.part}` : "";
    return { label: `${month(bill.Month)} · ${what}${partial}`, value: formatMoney(amount) };
  });
}

/** A wa.me link with the receipt, or null without a usable phone number. */
export function receiptHref(phone: string | undefined, room: string, plan: PaymentPlan, i18n: Pick<I18n, "t" | "month">): string | null {
  const lines = paymentLines(plan, i18n);
  if (!phone || !lines.length) return null;
  const { t } = i18n;
  const text = [
    `${t.receipt.title} · ${room}`,
    `${t.receipt.date}: ${formatDay(plan.date, t.monthNames, true)}`,
    ...lines.map((l) => `${l.label}: ${l.value}`),
    `${t.receipt.total}: ${formatMoney(plan.applied)}`,
    ...(plan.left > 0 ? [`${t.receipt.balance}: ${formatMoney(plan.left)}`] : []),
    t.receipt.thanks,
  ].join("\n");
  return whatsappHref(phone, text);
}
