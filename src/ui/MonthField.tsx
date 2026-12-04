/* Month picker that looks the same on every phone and speaks the app's language:
 * a field showing "दिस 2026", opening a sheet with a year switcher and a 12-month grid.
 * Replaces <input type="month">, whose look and language depend on the browser. */
import { useId, useState } from "react";
import { FiCalendar, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { currentMonth, isMonthKey } from "../data/months";
import type { MonthKey } from "../data/types";
import { useI18n } from "../i18n/language";
import { cx } from "../lib/cx";
import { Field } from "./Field";
import fieldStyles from "./Field.module.css";
import styles from "./monthField.module.css";
import { Sheet } from "./Sheet";

interface MonthFieldProps {
  label: string;
  value: MonthKey;
  onChange: (value: MonthKey) => void;
  error?: string;
}

export function MonthField({ label, value, onChange, error }: MonthFieldProps) {
  const { t, month } = useI18n();
  const id = useId();
  const [open, setOpen] = useState(false);
  const valid = isMonthKey(value);
  const today = currentMonth();
  const [year, setYear] = useState(() => Number((valid ? value : today).slice(0, 4)));

  const openPicker = () => {
    setYear(Number((valid ? value : today).slice(0, 4)));
    setOpen(true);
  };
  const pick = (index: number) => {
    onChange(`${year}-${String(index + 1).padStart(2, "0")}`);
    setOpen(false);
  };

  return (
    <Field label={label} htmlFor={id} error={error}>
      <button id={id} type="button" className={cx(fieldStyles.input, styles.trigger, error && fieldStyles.invalid)} onClick={openPicker}
        aria-haspopup="dialog" aria-invalid={error ? true : undefined}>
        <span>{valid ? month(value) : "—"}</span>
        <FiCalendar className={styles.icon} aria-hidden />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <div className={styles.yearRow}>
          <button type="button" className={styles.yearArrow} onClick={() => setYear((y) => y - 1)} aria-label={String(year - 1)}><FiChevronLeft /></button>
          <span className={styles.year}>{year}</span>
          <button type="button" className={styles.yearArrow} onClick={() => setYear((y) => y + 1)} aria-label={String(year + 1)}><FiChevronRight /></button>
        </div>
        <div className={styles.grid} role="listbox" aria-label={label}>
          {t.monthNames.map((name, i) => {
            const key = `${year}-${String(i + 1).padStart(2, "0")}`;
            const selected = key === value;
            return (
              <button key={key} type="button" role="option" aria-selected={selected}
                className={cx(styles.month, selected && styles.selected, key === today && !selected && styles.today)} onClick={() => pick(i)}>
                {name}
              </button>
            );
          })}
        </div>
      </Sheet>
    </Field>
  );
}
