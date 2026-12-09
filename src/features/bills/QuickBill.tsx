/* Type this month's meter reading (or leave it empty), tap "Make bill": the bill is created
 * with last month's rent and the room's rate, marked Due. Without a reading the
 * electricity stays Due until the reading is added on the room page. The first bill has
 * no rent to copy, so "Make bill" opens the bill form to type it; so does a room rate that
 * can't be right (₹2800 a unit: the rent typed in the rate box), and so does having no
 * earlier reading (the form asks for last month's, from paper). The box takes digits only;
 * a reading lower than last month's is stopped, an unusually high one only warned about.
 * The form waits for the Sheet (spinner, input locked) so the bill shows only once saved.
 * Used on Home (rooms still without a bill) and at the top of a room. */
import { useState, type FormEvent } from "react";
import { FiFilePlus } from "react-icons/fi";
import { billAmounts, HIGH_UNITS, nextBillDefaults, rateTooHigh, readingWentDown } from "../../data/billing";
import type { Bill, Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { cleanNumberInput, formatMoney, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { useSave } from "../common/useSave";
import { openBillShare, savedBillId } from "./billShareHost";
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
  const { total, units } = billAmounts(draft);
  const wentDown = readingWentDown(draft);
  const highUnits = units !== null && units > HIGH_UNITS;
  // Nothing to copy, or nothing sensible to copy: the bill form asks instead.
  const rateMissing = next.Rate === null && next["Previous reading"] !== null;
  const noStartReading = next["Previous reading"] === null;
  const needsForm = next.Rent === null || rateTooHigh(next.Rate) || rateMissing || noStartReading;
  const id = `quick-${stayId}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (needsForm) return onFullForm();
    if (wentDown && next["Previous reading"] !== null) return setError(t.quickBill.readingDown(next["Previous reading"]));
    const bill = {
      StayId: stayId, Month: next.Month, Rent: next.Rent, "Meter reading": value, "Previous reading": next["Previous reading"],
      Rate: next.Rate, "Rent status": "Due" as const, "Electric status": next["Previous reading"] === null ? ("N/A" as const) : ("Due" as const), Note: "",
    };
    // The toast offers "Send bill"; the bill's id is known once the Sheet has saved it.
    const sent = { id: null as string | null };
    const reply = await save({ action: "saveBill", bill }, {
      message: t.quickBill.generated(month(next.Month), formatMoney(total)),
      action: { label: t.billShare.send, onClick: () => sent.id && openBillShare(room.RoomId, sent.id) },
    });
    sent.id = savedBillId(reply, stayId, next.Month);
    if (reply) setReading("");
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label className={styles.label} htmlFor={id}>{t.quickBill.inlineLabel(month(next.Month))}</label>
      <div className={styles.row}>
        <input id={id} className={styles.input + " num"} inputMode="decimal" autoComplete="off" value={reading} readOnly={busy}
          onChange={(e) => {
            setReading(cleanNumberInput(e.target.value, 2));
            setError(undefined);
          }} placeholder={next["Previous reading"] !== null ? String(next["Previous reading"]) : "0"}
          aria-invalid={error ? true : undefined} />
        <Button type="submit" variant="primary" icon={<FiFilePlus />} loading={busy}>{busy ? t.common.saving : t.quickBill.generate}</Button>
      </div>
      <div className={styles.foot}>
        <span className={error ? styles.error : highUnits ? styles.warn : undefined}>
          {error
            ?? (next.Rent === null ? t.quickBill.needsRent
              : noStartReading ? t.quickBill.needsStartReading
              : rateTooHigh(next.Rate) || rateMissing ? t.quickBill.checkRate
              : highUnits && units !== null ? t.bill.highUnits(Math.round(units))
              : t.quickBill.preview(formatMoney(total)))}
        </span>
        <button type="button" className={styles.link} onClick={onFullForm} disabled={busy}>{t.quickBill.fullForm}</button>
      </div>
    </form>
  );
}
