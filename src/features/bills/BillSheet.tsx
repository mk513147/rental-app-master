/* Make a month's bill, or edit one. One short screen:
 *   Month | Rent            (rent copied from last month; typed in on the first bill)
 *   Meter reading | Rate    (last month's reading shown under the field)
 *   On a tenant's first bill in the app there's no earlier reading to carry over, so a
 *   "Last month's reading" box asks for it (from the paper records kept before the app):
 *   with it, the first month's electricity is charged like any other.
 *   Rent + electricity = total, worked out live with the same rule as the Sheet
 *   Payment: Not yet / Received
 * Separate rent/electricity statuses, a part payment and a note sit behind one link.
 * Number boxes take digits only. Slips a landlord can make are caught: the same month
 * twice and a per-unit rate that is really the rent (shown at once); no rent, or a reading
 * with no rate (on saving). A lower or unusually high reading only warns, since a replaced
 * meter or a heater-heavy month can be real. */
import { useRef, useState, type FormEvent } from "react";
import { FiChevronDown, FiChevronUp, FiSend, FiTrash2 } from "react-icons/fi";
import { amountReceived, billAmounts, HIGH_UNITS, lastReading, MAX_RATE, MONEY_EPSILON, nextBillDefaults, rateTooHigh, readingWentDown, sortBills, withHeld } from "../../data/billing";
import { withBill, withoutBill } from "../../data/changes";
import { compareMonths, isMonthKey } from "../../data/months";
import { today } from "../../data/payments";
import type { Bill, PaymentStatus, Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney, numberToInput, parseNumberInput } from "../../lib/format";
import { Button, IconButton } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { NumberField, TextAreaField } from "../../ui/Field";
import { MonthField } from "../../ui/MonthField";
import { Segmented } from "../../ui/Segmented";
import { Sheet } from "../../ui/Sheet";
import { AuditLine } from "../common/AuditLine";
import { useSave } from "../common/useSave";
import { openBillShare, savedBillId } from "./billShareHost";
import styles from "./bills.module.css";

interface BillSheetProps {
  stayId: string;
  room: Room;
  stayBills: Bill[];
  /** The bill being edited; a new month when absent. */
  bill?: Bill;
  onClose: () => void;
}

const STATUSES: PaymentStatus[] = ["Paid", "Due", "N/A"];
type Received = "no" | "yes";
/** Readings can have decimals; keep 1500.5 − 487.2 from showing as 1013.3000000000001. */
const round2 = (n: number) => Math.round(n * 100) / 100;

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
    partPaid: numberToInput(bill?.["Part paid"]),
  };
}

export function BillSheet(props: BillSheetProps) {
  const { bill, stayId, onClose } = props;
  const { t, month } = useI18n();
  const ask = useConfirm();
  const { save, busy } = useSave();
  const [initial] = useState(() => initialForm(props));
  const [form, setForm] = useState(initial);
  // Unsaved edits: the bill in the Sheet is still the old one, so it can't be sent yet.
  const edited = (Object.keys(initial) as (keyof typeof initial)[]).some((k) => form[k] !== initial[k]);
  const mixedStatuses = Boolean(bill) && bill!["Electric status"] !== "N/A" && bill!["Rent status"] !== bill!["Electric status"];
  const [showDetails, setShowDetails] = useState(mixedStatuses || Boolean(bill?.Note) || Boolean(bill?.["Part paid"]));
  const [tried, setTried] = useState(false);
  const sentBill = useRef({ id: null as string | null });
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const numbers = { Rent: parseNumberInput(form.Rent), reading: parseNumberInput(form.reading), previous: parseNumberInput(form.previous), Rate: parseNumberInput(form.Rate) };
  const amounts = billAmounts({ Rent: numbers.Rent, "Meter reading": numbers.reading, "Previous reading": numbers.previous, Rate: numbers.Rate });
  const wentDown = readingWentDown({ "Meter reading": numbers.reading, "Previous reading": numbers.previous });
  const highUnits = amounts.units !== null && amounts.units > HIGH_UNITS;
  const earlierBills = sortBills(props.stayBills).filter((b) => b.BillId !== bill?.BillId && compareMonths(b.Month, form.Month) < 0);
  // What rent the bill before this one charged, to catch a typo.
  const lastRent = earlierBills[earlierBills.length - 1]?.Rent ?? null;
  // Nothing earlier in the app to carry the reading over from: it's typed in from paper.
  const previousTyped = lastReading(earlierBills) === null;
  const duplicate = isMonthKey(form.Month) && props.stayBills.some((b) => b.Month === form.Month && b.BillId !== bill?.BillId);

  type Key = "Month" | "Rent" | "Rate";
  // Shown as soon as they happen: a clear slip, not a field still to fill in.
  const now: Partial<Record<Key, string>> = {
    Month: duplicate ? t.bill.duplicateMonth(month(form.Month)) : undefined,
    Rate: rateTooHigh(numbers.Rate) ? t.validation.rateTooHigh(formatMoney(MAX_RATE)) : undefined,
  };
  // Shown once Save has been tried.
  const later: Partial<Record<Key, string>> = {
    Month: !isMonthKey(form.Month) ? t.validation.month : undefined,
    Rent: numbers.Rent === null ? t.validation.required : undefined,
    Rate: numbers.Rate === null && numbers.previous !== null && numbers.reading !== null ? t.validation.rateNeeded : undefined,
  };
  const hasErrors = [...Object.values(now), ...Object.values(later)].some(Boolean);
  const show = (key: Key) => now[key] ?? (tried ? later[key] : undefined);
  const received: Received = form.rentStatus === "Paid" ? "yes" : "no";

  /** The statuses the one "Payment" toggle stands for. Electricity is only Paid when there is
   * an amount to pay: no earlier reading means nothing to charge (N/A), a missing reading
   * keeps it Due until it is added. A saved bill set to N/A on purpose stays N/A. */
  const chosenNA = Boolean(bill) && bill!["Electric status"] === "N/A" && bill!["Previous reading"] !== null;
  const quickStatuses = () => ({
    rentStatus: form.rentStatus,
    electricStatus: (numbers.previous === null || chosenNA
      ? "N/A"
      : received === "yes" && amounts.charge !== null ? "Paid" : "Due") as PaymentStatus,
  });

  const toggleDetails = () => {
    if (!showDetails) setForm((f) => ({ ...f, ...quickStatuses() })); // start from what the toggle meant
    setShowDetails((v) => !v);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (hasErrors) return;
    const statuses = showDetails ? { rentStatus: form.rentStatus, electricStatus: form.electricStatus } : quickStatuses();
    // A part payment that covers a whole part marks it Paid; none is kept once nothing is due.
    const held = showDetails ? parseNumberInput(form.partPaid) ?? 0 : bill?.["Part paid"] ?? 0;
    const money = withHeld({
      Rent: numbers.Rent, "Meter reading": numbers.reading, "Previous reading": numbers.previous, Rate: numbers.Rate,
      "Rent status": statuses.rentStatus, "Electric status": statuses.electricStatus, "Part paid": null,
    }, Number.isFinite(held) ? held : 0);
    // Money came in with this change: that's the day it was paid.
    const paymentChanged = !bill || bill["Rent status"] !== money["Rent status"] || bill["Electric status"] !== money["Electric status"]
      || (bill["Part paid"] ?? null) !== money["Part paid"];
    const before = bill ? amountReceived(bill).total : 0;
    const after = amountReceived(money).total;
    const paidOn = after <= MONEY_EPSILON ? "" : paymentChanged && after > before + MONEY_EPSILON ? today() : bill?.["Paid on"] ?? "";
    const next = {
      ...(bill ? { BillId: bill.BillId, "Entry date": bill["Entry date"] } : {}),
      StayId: stayId, Month: form.Month, ...money, Note: form.Note, "Paid on": paidOn,
    };
    // The saved bill offers "Send bill" in its toast; the id is known once the Sheet has it.
    const sendId = sentBill.current;
    const saved = await save({ action: "saveBill", bill: next },
      { message: t.bill.saved, action: { label: t.billShare.send, onClick: () => sendId.id && openBillShare(props.room.RoomId, sendId.id) } },
      (data) => withBill(data, next));
    sendId.id = savedBillId(saved, stayId, form.Month);
    if (saved) onClose();
  };

  const remove = async () => {
    if (!bill || !(await ask({ title: t.bill.deleteTitle, message: t.bill.deleteMessage, confirmLabel: t.common.delete, danger: true }))) return;
    if (await save({ action: "deleteBill", billId: bill.BillId }, t.bill.deleted, (data) => withoutBill(data, bill.BillId))) onClose();
  };

  const statusOptions = STATUSES.map((s) => ({ value: s, label: t.payment[s] }));
  return (
    <Sheet open busy={busy} onClose={onClose} size="full" title={bill ? t.bill.editTitle : t.quickBill.generate} subtitle={props.room.Room}
      footer={
        <>
          {bill && <IconButton label={t.common.delete} icon={<FiTrash2 />} className={styles.deleteButton} onClick={remove} />}
          {bill && !bill.BillId.startsWith("pending-") && (
            <IconButton label={edited ? t.bill.saveBeforeSend : t.billShare.send} icon={<FiSend />} className={styles.sendButton} disabled={edited || busy}
              onClick={() => openBillShare(props.room.RoomId, bill.BillId)} />
          )}
          <Button className={styles.saveButton} variant="primary" type="submit" form="bill-form" loading={busy}>
            {bill ? t.common.save : t.quickBill.generate}
          </Button>
        </>
      }>
      <form id="bill-form" onSubmit={submit} noValidate>
        <div className={styles.grid2}>
          <MonthField label={t.bill.month} value={form.Month} onChange={set("Month")} error={show("Month")} />
          <NumberField label={t.bill.rent} prefix="₹" value={form.Rent} onChange={set("Rent")} autoFocus={!bill && numbers.Rent === null}
            error={show("Rent")} hint={numbers.Rent === null ? t.bill.rentHint : lastRent !== null && lastRent !== numbers.Rent ? t.bill.lastRent(formatMoney(lastRent)) : undefined} />
          {previousTyped && (
            <NumberField label={t.bill.previousReading} className="num" decimals={2} value={form.previous} onChange={set("previous")}
              placeholder="0" hint={t.bill.previousHint} />
          )}
          <NumberField label={previousTyped ? t.bill.thisReading : t.bill.meterReading} className="num" decimals={2} value={form.reading} onChange={set("reading")}
            placeholder={numbers.previous !== null ? String(numbers.previous) : "0"} autoFocus={!bill && numbers.Rent !== null}
            hint={!previousTyped && numbers.previous !== null ? t.quickBill.lastReading(numbers.previous) : undefined} />
          <NumberField label={t.bill.rate} prefix="₹" decimals={2} maxDigits={4} value={form.Rate} onChange={set("Rate")} placeholder="0"
            error={show("Rate")} hint={t.bill.rateHint} />
        </div>
        {wentDown && <p className={styles.hintWarn}>{t.bill.readingDownHint}</p>}
        {highUnits && amounts.units !== null && <p className={styles.hintWarn}>{t.bill.highUnits(round2(amounts.units))}</p>}

        <div className={styles.result} aria-live="polite">
          <div className={styles.resultRow}>
            <span>{t.bill.rent}</span>
            <span className="num">{numbers.Rent !== null ? formatMoney(numbers.Rent) : "–"}</span>
          </div>
          <div className={styles.resultRow}>
            <span>
              {t.bill.charge}
              {amounts.units !== null && numbers.Rate !== null && (
                <span className={styles.resultSub + " num"}>{t.bill.unitsCount(round2(amounts.units))} × {formatMoney(numbers.Rate)}</span>
              )}
              {numbers.previous !== null && numbers.reading === null && <span className={styles.resultSub}>{t.quickBill.readingPending}</span>}
              {numbers.previous === null && <span className={styles.resultSub}>{t.bill.addPrevious}</span>}
            </span>
            <span className="num">{amounts.charge !== null ? formatMoney(amounts.charge) : "–"}</span>
          </div>
          <div className={styles.resultTotal}><span>{t.bill.total}</span><span className="num">{numbers.Rent !== null ? formatMoney(amounts.total) : "–"}</span></div>
        </div>

        {!showDetails && (
          <div className={styles.statusGroup}>
            <span className={styles.statusLabel}>{t.bill.payment}</span>
            <Segmented label={t.bill.payment} value={received} onChange={(v) => set("rentStatus")(v === "yes" ? "Paid" : "Due")}
              options={[{ value: "no", label: t.quickBill.notYet }, { value: "yes", label: t.quickBill.received }]} />
          </div>
        )}

        <button type="button" className={styles.disclosure} onClick={toggleDetails} aria-expanded={showDetails}>
          {showDetails ? <FiChevronUp aria-hidden /> : <FiChevronDown aria-hidden />}
          {showDetails ? t.quickBill.hideDetails : t.bill.more}
        </button>

        {showDetails && (
          <div className={styles.details}>
            <div className={styles.statusGroup}>
              <span className={styles.statusLabel}>{t.bill.rentStatus}</span>
              <Segmented label={t.bill.rentStatus} options={statusOptions} value={form.rentStatus} onChange={set("rentStatus")} />
            </div>
            <div className={styles.statusGroup}>
              <span className={styles.statusLabel}>{t.bill.electricStatus}</span>
              <Segmented label={t.bill.electricStatus} options={statusOptions} value={form.electricStatus} onChange={set("electricStatus")} />
            </div>
            <NumberField label={t.recordPayment.partPaid} prefix="₹" decimals={2} optional value={form.partPaid} onChange={set("partPaid")}
              placeholder="0" hint={t.recordPayment.partPaidHint} />
            <TextAreaField label={t.bill.note} optional value={form.Note} onChange={set("Note")} />
          </div>
        )}
        <AuditLine record={bill} />
      </form>
    </Sheet>
  );
}
