/* Type this month's meter reading (or leave it empty), tap "Make bill": the bill is created
 * with last month's rent and the room's rate, marked Due. Without a reading the
 * electricity stays Due until the reading is added on the room page. The first bill has
 * no rent to copy, so "Make bill" opens the bill form to type it.
 * The form waits for the Sheet (spinner, input locked) so the bill shows only once saved.
 * Used on Home (rooms still without a bill) and at the top of a room. */
import { useState, type FormEvent } from "react";
import { FiFilePlus } from "react-icons/fi";
import { billAmounts, nextBillDefaults } from "../../data/billing";
import type { Bill, Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { useSave } from "../common/useSave";
import styles from "./quickBill.module.css";

interface QuickBillProps {
  stayId: string;
  room: Room;
  stayBills: Bill[];
  /** Opens the full bill form, for changing month, rent or rate. */
  onFullForm: () => void;
}

export function QuickBill({ stayId, room, stayBills, onFullForm }: QuickBillProps) {
  const { t, month } = useI18n();
  const { save, busy } = useSave();
  const [reading, setReading] = useState("");
  const [error, setError] = useState<string>();
  const next = nextBillDefaults(stayBills, room);
  const value = parseNumberInput(reading);
  const draft = { Rent: next.Rent, "Meter reading": value, "Previous reading": next["Previous reading"], Rate: next.Rate };
  const total = billAmounts(draft).total;
  const id = `quick-${stayId}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (value !== null && !(Number.isFinite(value) && value >= 0)) return setError(t.validation.number);
    // Without a rent from an earlier bill there is nothing to copy: use the full form.
    if (next.Rent === null) return onFullForm();
    const bill = {
      StayId: stayId, Month: next.Month, Rent: next.Rent, "Meter reading": value, "Previous reading": next["Previous reading"],
      Rate: next.Rate, "Rent status": "Due" as const, "Electric status": next["Previous reading"] === null ? ("N/A" as const) : ("Due" as const), Note: "",
    };
    const ok = await save({ action: "saveBill", bill }, t.quickBill.generated(month(next.Month), formatMoney(total)));
    if (ok) setReading("");
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label className={styles.label} htmlFor={id}>{t.quickBill.inlineLabel(month(next.Month))}</label>
      <div className={styles.row}>
        <input id={id} className={styles.input + " num"} inputMode="decimal" autoComplete="off" value={reading} readOnly={busy}
          onChange={(e) => setReading(e.target.value)} placeholder={next["Previous reading"] !== null ? String(next["Previous reading"]) : "0"}
          aria-invalid={error ? true : undefined} />
        <Button type="submit" variant="primary" icon={<FiFilePlus />} loading={busy}>{busy ? t.common.saving : t.quickBill.generate}</Button>
      </div>
      <div className={styles.foot}>
        <span className={error ? styles.error : undefined}>
          {error ?? (next.Rent !== null ? t.quickBill.preview(formatMoney(total)) : t.quickBill.needsRent)}
        </span>
        <button type="button" className={styles.link} onClick={onFullForm} disabled={busy}>{t.quickBill.fullForm}</button>
      </div>
    </form>
  );
}
