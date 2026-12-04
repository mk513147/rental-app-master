/* Add a month's bill, or edit one. The quick path is one field (today's meter reading)
 * and one question (money received?); month, rent, rate, previous reading, separate
 * statuses and a note sit behind "Change". Totals follow the same rule as the Sheet. */
import { useState, type FormEvent } from "react";
import { FiChevronDown, FiChevronUp, FiTrash2 } from "react-icons/fi";
import { billAmounts, nextBillDefaults, readingWentDown } from "../../data/billing";
import { withBill, withoutBill } from "../../data/changes";
import { isMonthKey } from "../../data/months";
import type { Bill, PaymentStatus, Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney, numberToInput, parseNumberInput } from "../../lib/format";
import { Button, IconButton } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { TextAreaField, TextField } from "../../ui/Field";
import { MonthField } from "../../ui/MonthField";
import { Segmented } from "../../ui/Segmented";
import { Sheet } from "../../ui/Sheet";
import { AuditLine } from "../common/AuditLine";
import { receiptHref, receiptLines } from "../common/receipt";
import { useSave } from "../common/useSave";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import styles from "./bills.module.css";

interface BillSheetProps {
  stayId: string;
  room: Room;
  stayBills: Bill[];
  /** The bill being edited; a new month when absent. */
  bill?: Bill;
  /** The tenant's phone, for sending a receipt of a paid bill. */
  phone?: string;
  onClose: () => void;
}

const STATUSES: PaymentStatus[] = ["Paid", "Due", "N/A"];
type Received = "no" | "yes";

function initialForm({ bill, stayBills, room }: BillSheetProps) {
  const source = bill ?? { ...nextBillDefaults(stayBills, room), "Meter reading": null, "Rent status": "Due" as PaymentStatus, Note: "" };
  return {
    Month: source.Month,
    Rent: numberToInput(source.Rent),
    reading: numberToInput(source["Meter reading"]),
    previous: numberToInput(source["Previous reading"]),
    Rate: numberToInput(source.Rate),
    rentStatus: source["Rent status"],
    electricStatus: source["Electric status"],
    Note: source.Note,
  };
}

const validNumber = (n: number | null) => n === null || (Number.isFinite(n) && n >= 0);

export function BillSheet(props: BillSheetProps) {
  const { bill, stayId, onClose } = props;
  const i18n = useI18n();
  const { t, month } = i18n;
  const ask = useConfirm();
  const { save, busy } = useSave();
  const [form, setForm] = useState(() => initialForm(props));
  const mixedStatuses = Boolean(bill) && bill!["Electric status"] !== "N/A" && bill!["Rent status"] !== bill!["Electric status"];
  const [showDetails, setShowDetails] = useState(mixedStatuses || Boolean(bill?.Note));
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const numbers = { Rent: parseNumberInput(form.Rent), reading: parseNumberInput(form.reading), previous: parseNumberInput(form.previous), Rate: parseNumberInput(form.Rate) };
  const amounts = billAmounts({ Rent: numbers.Rent, "Meter reading": numbers.reading, "Previous reading": numbers.previous, Rate: numbers.Rate });
  const wentDown = readingWentDown({ "Meter reading": numbers.reading, "Previous reading": numbers.previous });
  const errors = {
    Month: !isMonthKey(form.Month) ? t.validation.month : undefined,
    Rent: numbers.Rent === null ? t.validation.required : !validNumber(numbers.Rent) ? t.validation.number : undefined,
    reading: !validNumber(numbers.reading) ? t.validation.number : undefined,
    previous: !validNumber(numbers.previous) ? t.validation.number : undefined,
    Rate: !validNumber(numbers.Rate) ? t.validation.number : undefined,
  };
  const show = (e: string | undefined) => (tried ? e : undefined);
  const received: Received = form.rentStatus === "Paid" ? "yes" : "no";

  // The quick toggle sets both parts; no previous reading means no electricity to charge yet.
  const setReceived = (value: Received) => {
    const status: PaymentStatus = value === "yes" ? "Paid" : "Due";
    setForm((f) => ({ ...f, rentStatus: status, electricStatus: numbers.previous === null ? "N/A" : status }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) {
      if (errors.Month || errors.Rent || errors.Rate) setShowDetails(true);
      return;
    }
    const next = {
      ...(bill ? { BillId: bill.BillId, "Entry date": bill["Entry date"] } : {}),
      StayId: stayId, Month: form.Month, Rent: numbers.Rent, "Meter reading": numbers.reading, "Previous reading": numbers.previous,
      Rate: numbers.Rate, "Rent status": form.rentStatus, "Electric status": form.electricStatus, Note: form.Note,
    };
    const saved = await save({ action: "saveBill", bill: next }, t.bill.saved, (data) => withBill(data, next));
    if (saved) onClose();
  };

  const remove = async () => {
    if (!bill || !(await ask({ title: t.bill.deleteTitle, message: t.bill.deleteMessage, confirmLabel: t.common.delete, danger: true }))) return;
    if (await save({ action: "deleteBill", billId: bill.BillId }, t.bill.deleted, (data) => withoutBill(data, bill.BillId))) onClose();
  };

  const statusOptions = STATUSES.map((s) => ({ value: s, label: t.payment[s] }));
  // A receipt for what this bill has already been paid (as saved, not as being edited).
  const receipt = bill ? receiptHref(props.phone, props.room.Room, receiptLines([bill], "Paid", i18n), i18n) : null;
  return (
    <Sheet open onClose={onClose} size="full" title={isMonthKey(form.Month) ? t.quickBill.forMonth(month(form.Month)) : t.bill.newTitle} subtitle={props.room.Room}
      footer={
        <>
          {bill && <IconButton label={t.common.delete} icon={<FiTrash2 />} className={styles.deleteButton} onClick={remove} disabled={busy} />}
          {receipt && (
            <a className={styles.receiptButton} href={receipt} target="_blank" rel="noreferrer" aria-label={t.receipt.send} title={t.receipt.send}><WhatsAppIcon /></a>
          )}
          <Button className={styles.saveButton} variant="primary" type="submit" form="bill-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>
        </>
      }>
      <form id="bill-form" onSubmit={submit} noValidate>
        <label className={styles.bigLabel} htmlFor="bill-reading">{t.quickBill.readingLabel}</label>
        <input id="bill-reading" className={styles.bigInput + " num"} inputMode="decimal" autoComplete="off" autoFocus={!bill}
          value={form.reading} onChange={(e) => set("reading")(e.target.value)} placeholder={numbers.previous !== null ? String(numbers.previous) : "0"}
          aria-invalid={show(errors.reading) ? true : undefined} />
        <p className={styles.bigHint}>
          {show(errors.reading) ?? (numbers.previous !== null ? t.quickBill.lastReading(numbers.previous) : t.quickBill.noLastReading)}
        </p>
        {wentDown && <p className={styles.hint + " " + styles.hintWarn}>{t.bill.readingDownHint}</p>}

        <div className={styles.result} aria-live="polite">
          <div className={styles.resultRow}><span>{t.bill.rent}</span><span className="num">{formatMoney(numbers.Rent ?? 0)}</span></div>
          <div className={styles.resultRow}>
            <span>{t.bill.charge}</span>
            <span className="num">
              {amounts.charge !== null && amounts.units !== null && numbers.Rate !== null
                ? t.quickBill.calc(amounts.units, formatMoney(numbers.Rate), formatMoney(amounts.charge))
                : "–"}
            </span>
          </div>
          <div className={styles.resultTotal}><span>{t.bill.total}</span><span className="num">{formatMoney(amounts.total)}</span></div>
        </div>

        {!showDetails && (
          <div className={styles.statusGroup}>
            <span className={styles.statusLabel}>{t.quickBill.receivedQ}</span>
            <Segmented label={t.quickBill.receivedQ} value={received} onChange={setReceived}
              options={[{ value: "no", label: t.quickBill.notYet }, { value: "yes", label: t.quickBill.received }]} />
          </div>
        )}

        <button type="button" className={styles.disclosure} onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails}>
          {showDetails ? <FiChevronUp aria-hidden /> : <FiChevronDown aria-hidden />}
          {showDetails ? t.quickBill.hideDetails : t.quickBill.editDetails}
        </button>

        {showDetails && (
          <div className={styles.details}>
            <div className={styles.grid2}>
              <MonthField label={t.bill.month} value={form.Month} onChange={set("Month")} error={show(errors.Month)} />
              <TextField label={t.bill.rent} prefix="₹" inputMode="numeric" value={form.Rent} onChange={set("Rent")} error={show(errors.Rent)} />
              {/* Comes from last month's bill and is saved with this one; shown, never typed. */}
              <TextField label={t.bill.previousReading} value={form.previous || "–"} onChange={() => undefined} readOnly tabIndex={-1} aria-readonly="true" />
              <TextField label={t.bill.rate} prefix="₹" inputMode="decimal" value={form.Rate} onChange={set("Rate")} error={show(errors.Rate)} />
            </div>
            <div className={styles.statusGroup}>
              <span className={styles.statusLabel}>{t.bill.rentStatus}</span>
              <Segmented label={t.bill.rentStatus} options={statusOptions} value={form.rentStatus} onChange={set("rentStatus")} />
            </div>
            <div className={styles.statusGroup}>
              <span className={styles.statusLabel}>{t.bill.electricStatus}</span>
              <Segmented label={t.bill.electricStatus} options={statusOptions} value={form.electricStatus} onChange={set("electricStatus")} />
            </div>
            <TextAreaField label={t.bill.note} optional value={form.Note} onChange={set("Note")} />
          </div>
        )}
        <AuditLine record={bill} />
      </form>
    </Sheet>
  );
}
