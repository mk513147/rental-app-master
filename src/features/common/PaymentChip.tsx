import type { PaymentStatus } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Chip, type ChipTone } from "../../ui/feedback";

const TONE: Record<PaymentStatus, ChipTone> = { Paid: "paid", Due: "due", "N/A": "neutral" };

/** "Rent: Paid" style chip; the label is translated, the stored value stays English. */
export function PaymentChip({ status, label }: { status: PaymentStatus; label?: string }) {
  const { t } = useI18n();
  return <Chip tone={TONE[status] ?? "neutral"}>{label ? `${label}: ` : ""}{t.payment[status] ?? status}</Chip>;
}
