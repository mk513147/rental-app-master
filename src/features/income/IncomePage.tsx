/* Income: what came in over a year (Jan–Dec or the Apr–Mar financial year), month by month
 * and room by room. Counted by bill month, including tenants who have left. */
import { useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiTrendingUp } from "react-icons/fi";
import { incomeReport, periodMonths, periodYearOf, type MonthIncome } from "../../data/income";
import { currentMonth } from "../../data/months";
import { useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import { formatMoney } from "../../lib/format";
import { EmptyState } from "../../ui/feedback";
import { Group } from "../../ui/Group";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { Segmented } from "../../ui/Segmented";
import { useCountUp } from "../../ui/useCountUp";
import styles from "./income.module.css";

const FY_KEY = "rental_app_income_fy_v1";

function savedFinancial(): boolean {
  try {
    return localStorage.getItem(FY_KEY) === "1";
  } catch {
    return false;
  }
}

export function IncomePage() {
  const { state, reload } = useStore();
  const { t, month: monthLabel } = useI18n();
  const today = currentMonth();
  const [financial, setFinancial] = useState(savedFinancial);
  const [year, setYear] = useState(() => periodYearOf(today, savedFinancial()));
  const [picked, setPicked] = useState<string | null>(null);

  const months = useMemo(() => periodMonths(year, financial), [year, financial]);
  const report = useMemo(() => (state.status === "ready" ? incomeReport(state.data, months) : null), [state, months]);
  const collected = useCountUp(report?.totals.collected ?? 0);

  if (state.status === "loading") return <LoadingCards count={3} height={140} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  if (!report) return null;

  const switchPeriod = (fy: "cal" | "fy") => {
    const next = fy === "fy";
    setFinancial(next);
    setYear(periodYearOf(today, next));
    setPicked(null);
    try {
      localStorage.setItem(FY_KEY, next ? "1" : "0");
    } catch {
      // not remembered
    }
  };
  const isLatest = months.includes(today) || months[0] > today;
  const max = Math.max(1, ...report.months.map((m) => m.billed));
  const selected = report.months.find((m) => m.month === picked)
    ?? report.months.find((m) => m.month === today)
    ?? [...report.months].reverse().find((m) => m.billed > 0)
    ?? report.months[0];
  const maxRoom = Math.max(1, ...report.rooms.map((r) => r.collected));
  const periodLabel = financial ? t.income.fy(year) : String(year);
  const shortMonth = (m: string) => monthLabel(m).split(" ")[0];

  return (
    <div className={"stagger " + styles.page}>
      <Segmented label={t.income.title} value={financial ? "fy" : "cal"} onChange={switchPeriod}
        options={[{ value: "cal", label: t.income.calendar }, { value: "fy", label: t.income.financial }]} />

      <section className={styles.hero}>
        <div className={styles.yearRow}>
          <button type="button" className={styles.yearArrow} aria-label={t.income.prevYear} onClick={() => { setYear((y) => y - 1); setPicked(null); }}><FiChevronLeft /></button>
          <span className={styles.year} key={periodLabel}>{periodLabel}</span>
          <button type="button" className={styles.yearArrow} aria-label={t.income.nextYear} disabled={isLatest} onClick={() => { setYear((y) => y + 1); setPicked(null); }}><FiChevronRight /></button>
        </div>
        <p className={styles.heroLabel}>{t.income.collected}</p>
        <p className={styles.heroTotal + " num"}>{formatMoney(collected)}</p>
        <p className={styles.heroSub}>{t.income.ofExpected(formatMoney(report.totals.billed))}</p>
        <div className={styles.heroStats}>
          <HeroStat label={t.income.rent} value={report.totals.rent} />
          <HeroStat label={t.income.electricity} value={report.totals.electricity} />
          <HeroStat label={t.income.average} value={report.average} />
        </div>
      </section>

      {report.totals.billed === 0 ? (
        <EmptyState icon={<FiTrendingUp />} title={t.income.empty} />
      ) : (
        <>
          <Group title={t.income.byMonth} variant="padded">
            <div className={styles.chart} role="list">
              {report.months.map((m, i) => (
                <Bar key={m.month} m={m} max={max} index={i} label={shortMonth(m.month)} active={m.month === selected.month}
                  future={m.month > today} onPick={() => setPicked(m.month)} />
              ))}
            </div>
            <div className={styles.legend} aria-hidden>
              <span><i className={styles.keyRent} />{t.income.rent}</span>
              <span><i className={styles.keyElectric} />{t.income.electricity}</span>
              <span><i className={styles.keyDue} />{t.income.stillDue}</span>
            </div>
            <div className={styles.detail} key={selected.month}>
              <p className={styles.detailTitle}>{monthLabel(selected.month)}</p>
              <div className={styles.detailRows}>
                <DetailRow label={t.income.rent} value={selected.rent} />
                <DetailRow label={t.income.electricity} value={selected.electricity} />
                <DetailRow label={t.income.stillDue} value={selected.due} tone={selected.due > 0 ? "due" : undefined} />
              </div>
            </div>
          </Group>

          <Group title={t.income.byRoom} count={report.rooms.length}>
            <ul className={styles.rooms}>
              {report.rooms.map((r) => (
                <li key={r.roomId} className={styles.roomRow}>
                  <div className={styles.roomTop}>
                    <span className={styles.roomName}>{r.room}</span>
                    <span className={styles.roomAmount + " num"}>{formatMoney(r.collected)}</span>
                  </div>
                  <div className={styles.roomTrack}><div className={styles.roomFill} style={{ transform: `scaleX(${r.collected / maxRoom})` }} /></div>
                  {r.due > 0 && <span className={styles.roomDue}>{t.rooms.dueAmount(formatMoney(r.due))}</span>}
                </li>
              ))}
            </ul>
          </Group>
          <p className={styles.note}>{t.income.note}</p>
        </>
      )}
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: number }) {
  const shown = useCountUp(value);
  return (
    <div className={styles.heroStat}>
      <span className={styles.heroStatLabel}>{label}</span>
      <span className={styles.heroStatValue + " num"}>{formatMoney(shown)}</span>
    </div>
  );
}

function Bar({ m, max, index, label, active, future, onPick }: { m: MonthIncome; max: number; index: number; label: string; active: boolean; future: boolean; onPick: () => void }) {
  const pct = (n: number) => `${(n / max) * 100}%`;
  return (
    <button type="button" role="listitem" className={cx(styles.bar, active && styles.barActive, future && styles.barFuture)} onClick={onPick}
      aria-label={`${label}: ${formatMoney(m.collected)}`} aria-pressed={active}>
      <span className={styles.barTrack}>
        <span className={styles.barStack} style={{ animationDelay: `${index * 30}ms` }}>
          {m.due > 0 && <span className={styles.segDue} style={{ height: pct(m.due) }} />}
          {m.electricity > 0 && <span className={styles.segElectric} style={{ height: pct(m.electricity) }} />}
          {m.rent > 0 && <span className={styles.segRent} style={{ height: pct(m.rent) }} />}
        </span>
      </span>
      <span className={styles.barLabel}>{label}</span>
    </button>
  );
}

function DetailRow({ label, value, tone }: { label: string; value: number; tone?: "due" }) {
  return (
    <div className={styles.detailRow}>
      <span>{label}</span>
      <span className={cx("num", tone === "due" && styles.dueText)}>{formatMoney(value)}</span>
    </div>
  );
}
