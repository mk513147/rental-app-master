/* Monthly bills, newest first, one calm row each. Used by a room (editable) and by History
 * (read only). One pill per row: "Paid" or "₹X due". */
import { FiAlertTriangle, FiCheck } from "react-icons/fi";
import { amountDue, billAmounts, partPaid, readingPending, readingWentDown } from "../../data/billing";
import type { Bill } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import { formatDay, formatMoney } from "../../lib/format";
import { Button } from "../../ui/Button";
import styles from "./bills.module.css";

interface BillListProps {
  bills: Bill[];
  onOpen?: (bill: Bill) => void;
  onMarkPaid?: (bill: Bill) => void;
  busyId?: string | null;
}

export function BillList({ bills, onOpen, onMarkPaid, busyId }: BillListProps) {
  return (
    <ul className={styles.list}>
      {[...bills].reverse().map((bill) => <BillRow key={bill.BillId} bill={bill} onOpen={onOpen} onMarkPaid={onMarkPaid} busyId={busyId} />)}
    </ul>
  );
}

function BillRow({ bill, onOpen, onMarkPaid, busyId }: { bill: Bill } & Omit<BillListProps, "bills">) {
  const { t, month } = useI18n();
  const { units, charge, total } = billAmounts(bill);
  const due = amountDue(bill);
  const part = partPaid(bill);
  const inPart = part.rent + part.electricity;
  const paidOn = bill["Paid on"] ? formatDay(bill["Paid on"], t.monthNames) : "";
  const content = (
    <>
      <span className={styles.rowMain}>
        <span className={styles.month}>{month(bill.Month)}</span>
        <span className={styles.breakdown + " num"}>
          {t.room.rent} {formatMoney(bill.Rent ?? 0)}
          {charge !== null && <> · {t.room.electricity} {formatMoney(charge)} ({t.room.units(units ?? 0)})</>}
        </span>
        {inPart > 0 && (
          <span className={styles.partPaid + " num"}>{t.recordPayment.receivedSoFar(formatMoney(inPart))}{paidOn && ` · ${paidOn}`}</span>
        )}
        {readingWentDown(bill) && <span className={styles.warn}><FiAlertTriangle aria-hidden /> {t.room.readingWentDown}</span>}
      </span>
      <span className={styles.rowEnd}>
        <span className={styles.total + " num"}>{formatMoney(total)}</span>
        {due > 0 ? (
          <span className={cx(styles.pill, styles.pillDue)}>{t.room.pendingPill(formatMoney(due))}</span>
        ) : readingPending(bill) ? (
          <span className={cx(styles.pill, styles.pillDue)}>{t.quickBill.readingPending}</span>
        ) : (
          <span className={cx(styles.pill, styles.pillPaid)}><FiCheck aria-hidden /> {t.home.paidUp}{paidOn && ` · ${paidOn}`}</span>
        )}
      </span>
    </>
  );
  return (
    <li className={styles.item}>
      {onOpen ? <button type="button" className={styles.row} onClick={() => onOpen(bill)}>{content}</button> : <div className={styles.row}>{content}</div>}
      {onMarkPaid && due > 0 && (
        <div className={styles.rowAction}>
          <Button size="sm" icon={<FiCheck />} loading={busyId === bill.BillId} onClick={() => onMarkPaid(bill)}>
            {busyId === bill.BillId ? t.common.saving : t.home.markPaid}
          </Button>
        </div>
      )}
    </li>
  );
}
