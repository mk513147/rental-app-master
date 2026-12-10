/* "Record payment": how much the tenant gave and when. The amount starts at everything
 * due, so a full payment is still one tap; a smaller amount is a part payment. Below, the
 * receipt shows where the money goes (oldest dues first, see src/data/payments.ts) and
 * what is still due after it. One sheet for the whole app: askPayment() opens it and
 * resolves with the plan to save, or null when it is closed. */
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { FiCheck } from "react-icons/fi";
import { MONEY_EPSILON } from "../../data/billing";
import { planPayment, today, totalDue, type PaymentPlan } from "../../data/payments";
import type { Bill } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { NumberField, TextField } from "../../ui/Field";
import { Sheet } from "../../ui/Sheet";
import styles from "./paymentSheet.module.css";
import { paymentLines } from "./receipt";

interface PaymentRequest {
  /** Bills with something due. */
  bills: Bill[];
  /** Shown under the title: the room, and the month when it is one bill. */
  where: string;
}

let open: (PaymentRequest & { id: number; resolve: (plan: PaymentPlan | null) => void }) | null = null;
let counter = 0;
const listeners = new Set<() => void>();
const set = (value: typeof open) => {
  open = value;
  listeners.forEach((l) => l());
};

export function askPayment(request: PaymentRequest): Promise<PaymentPlan | null> {
  open?.resolve(null);
  return new Promise((resolve) => set({ ...request, id: ++counter, resolve }));
}

export function PaymentHost() {
  const current = useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => open);
  if (!current) return null;
  const done = (plan: PaymentPlan | null) => {
    current.resolve(plan);
    set(null);
  };
  return <PaymentSheet key={current.id} bills={current.bills} where={current.where} onDone={done} />;
}

function PaymentSheet({ bills, where, onDone }: PaymentRequest & { onDone: (plan: PaymentPlan | null) => void }) {
  const i18n = useI18n();
  const { t } = i18n;
  const due = totalDue(bills);
  const [amount, setAmount] = useState(String(due));
  const [date, setDate] = useState(today());
  const [tried, setTried] = useState(false);

  const typed = parseNumberInput(amount);
  // A rupee over what's due is rounding (₹523.50 typed as 524), not an overpayment.
  const tooMuch = typed !== null && typed > due + 0.99;
  const amountError = tooMuch ? t.recordPayment.tooMuch(formatMoney(due)) : tried && !(typed !== null && typed > MONEY_EPSILON) ? t.recordPayment.amountNeeded : undefined;
  const dateError = tried && !/^\d{4}-\d{2}-\d{2}$/.test(date) ? t.recordPayment.dateNeeded : undefined;
  const plan = typed !== null && typed > MONEY_EPSILON && !tooMuch ? planPayment(bills, Math.min(typed, due), date) : null;
  const lines = plan ? paymentLines(plan, i18n) : [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!plan || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    onDone(plan);
  };

  return (
    <Sheet open onClose={() => onDone(null)} title={t.recordPayment.title} subtitle={where}
      footer={
        <>
          <Button onClick={() => onDone(null)}>{t.common.cancel}</Button>
          <Button className={styles.save} variant="primary" type="submit" form="payment-form" icon={<FiCheck />}>{t.recordPayment.save}</Button>
        </>
      }>
      <form id="payment-form" onSubmit={submit} noValidate>
        <div className={styles.fields}>
          <NumberField label={t.recordPayment.amount} prefix="₹" decimals={2} value={amount} onChange={setAmount}
            onFocus={(e) => e.currentTarget.select()} error={amountError} hint={t.recordPayment.fullDue(formatMoney(due))} />
          <TextField label={t.recordPayment.date} type="date" value={date} onChange={setDate} max={today()} error={dateError} />
        </div>

        {plan && (
          <div className={styles.receipt} aria-live="polite">
            <p className={styles.receiptTitle}>{t.recordPayment.goesTo}</p>
            {lines.map((line, i) => (
              <div key={i} className={styles.line}>
                <span>{line.label}</span>
                <span className="num">{line.value}</span>
              </div>
            ))}
            <div className={styles.total}>
              <span>{t.recordPayment.now}</span>
              <span className="num">{formatMoney(plan.applied)}</span>
            </div>
            {plan.left > 0 && (
              <div className={styles.left}>
                <span>{t.recordPayment.stillDue}</span>
                <span className="num">{formatMoney(plan.left)}</span>
              </div>
            )}
          </div>
        )}
      </form>
    </Sheet>
  );
}
