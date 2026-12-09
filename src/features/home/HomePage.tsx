/* Home: this month's collection at a glance, then who still owes (with call, WhatsApp
 * and one-tap "received"), rooms that need a bill, rooms paid up, and empty rooms. */
import { useState } from "react";
import { FiCheck, FiCheckCircle, FiChevronLeft, FiChevronRight, FiEye, FiPhone, FiUserPlus } from "react-icons/fi";
import { href } from "../../app/router";
import { billAmounts } from "../../data/billing";
import { collection, type OwesRow } from "../../data/collection";
import { addMonths, currentMonth } from "../../data/months";
import { tenantNames, type RoomView } from "../../data/selectors";
import type { Bill } from "../../data/types";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { telHref, whatsappHref } from "../../lib/contact";
import { cx } from "../../lib/cx";
import { formatMoney } from "../../lib/format";
import { Button } from "../../ui/Button";
import { Group } from "../../ui/Group";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { useCountUp } from "../../ui/useCountUp";
import { BillSheet } from "../bills/BillSheet";
import { QuickBill } from "../bills/QuickBill";
import { InstallCard } from "../common/InstallCard";
import { useMarkReceived } from "../common/useMarkReceived";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import styles from "./home.module.css";

export function HomePage() {
  const { state, reload } = useStore();
  const { t, month: monthLabel } = useI18n();
  const [month, setMonth] = useState(currentMonth());
  const [billFor, setBillFor] = useState<{ view: RoomView; bill?: Bill } | null>(null);
  const canEdit = useCanEdit();
  const c = state.status === "ready" ? collection(state.data, month) : null;
  const expected = useCountUp(c?.expected ?? 0);
  const collected = useCountUp(c?.collected ?? 0);
  const monthLeftValue = c ? Math.max(0, c.expected - c.collected) : 0;
  const monthLeft = useCountUp(monthLeftValue);

  if (state.status === "loading") return <LoadingCards count={4} height={120} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  if (!c) return null;

  const percent = c.expected > 0 ? Math.round((c.collected / c.expected) * 100) : 0;
  const olderDue = Math.max(0, c.pending - monthLeftValue);
  const isCurrent = month === currentMonth();

  return (
    <div className={"stagger " + styles.page}>
      {!canEdit && <p className={styles.viewOnly}><FiEye aria-hidden /> {t.home.viewOnly}</p>}
      <InstallCard dismissible />

      <section className={styles.hero}>
        <div className={styles.monthSwitch}>
          <button type="button" className={styles.monthArrow} aria-label={t.home.prevMonth} onClick={() => setMonth(addMonths(month, -1))}><FiChevronLeft /></button>
          <span className={styles.monthLabel} key={month}>{monthLabel(month)}</span>
          <button type="button" className={styles.monthArrow} aria-label={t.home.nextMonth} disabled={isCurrent} onClick={() => setMonth(addMonths(month, 1))}><FiChevronRight /></button>
        </div>
        <p className={styles.heroLabel}>{t.home.monthTotal}</p>
        <p className={styles.heroTotal + " num"}>{formatMoney(expected)}</p>
        <div className={styles.progressRow}>
          <div className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t.home.percent(percent)}>
            <div className={styles.fill} style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
          <span className={styles.percent + " num"}>{percent}%</span>
        </div>
        <div className={styles.tiles}>
          <div className={styles.tile}>
            <span className={styles.tileLabel}><span className={styles.dotIn} aria-hidden />{t.home.collected}</span>
            <span className={styles.tileAmount + " num"}>{formatMoney(collected)}</span>
          </div>
          <div className={styles.tile}>
            <span className={styles.tileLabel}><span className={styles.dotLeft} aria-hidden />{t.home.left}</span>
            <span className={styles.tileAmount + " num"}>{formatMoney(monthLeft)}</span>
          </div>
        </div>
        {olderDue > 0 && <p className={styles.older}>{t.home.older(formatMoney(olderDue))}</p>}
      </section>

      {c.owes.length > 0 ? (
        <Group title={t.home.owes} count={c.owes.length}>
          {c.owes.map((row) => <OwesCard key={row.view.room.RoomId} row={row} />)}
        </Group>
      ) : (
        <section className={styles.allClear}>
          <FiCheckCircle className={styles.allClearIcon} aria-hidden />
          <div>
            <p className={styles.allClearTitle}>{t.home.allCollected}</p>
            <p className={styles.allClearText}>{t.home.allCollectedText}</p>
          </div>
        </section>
      )}

      {c.needsBill.length > 0 && (
        <Group title={t.home.needsBill} count={c.needsBill.length}>
          <ul className={styles.list}>
            {c.needsBill.map((v) => (
              <li key={v.room.RoomId} className={styles.billItem}>
                <a className={styles.rowMain} href={href({ name: "room", id: v.room.RoomId })}>
                  <span className={styles.rowTitle}>{v.room.Room}</span>
                  <span className={styles.rowSub}>{tenantNames(v.active?.tenants ?? [])}</span>
                </a>
                {canEdit && v.active && <QuickBill stayId={v.active.stay.StayId} room={v.room} stayBills={v.active.bills} onFullForm={() => setBillFor({ view: v })} />}
              </li>
            ))}
          </ul>
        </Group>
      )}

      {c.paid.length > 0 && (
        <Group title={t.home.paid} count={c.paid.length}>
          <ul className={styles.list}>
            {c.paid.map((v) => (
              <li key={v.room.RoomId}>
                <a className={styles.row} href={href({ name: "room", id: v.room.RoomId })}>
                  <span className={styles.rowMain}>
                    <span className={styles.rowTitle}>{v.room.Room}</span>
                    <span className={styles.rowSub}>{tenantNames(v.active?.tenants ?? [])}</span>
                  </span>
                  <span className={styles.paidAmount + " num"}><FiCheck aria-hidden /> {formatMoney(v.monthBill ? billAmounts(v.monthBill).total : 0)}</span>
                </a>
              </li>
            ))}
          </ul>
        </Group>
      )}

      {c.vacant.length > 0 && (
        <Group title={t.home.vacant} count={c.vacant.length}>
          <ul className={styles.list}>
            {c.vacant.map((v) => (
              <li key={v.room.RoomId}>
                <a className={styles.row} href={href({ name: "room", id: v.room.RoomId })}>
                  <span className={styles.rowMain}><span className={styles.rowTitle}>{v.room.Room}</span></span>
                  {canEdit && <span className={styles.link}><FiUserPlus aria-hidden /> {t.rooms.addTenants}</span>}
                </a>
              </li>
            ))}
          </ul>
        </Group>
      )}

      {billFor?.view.active && (
        <BillSheet stayId={billFor.view.active.stay.StayId} room={billFor.view.room} stayBills={billFor.view.active.bills} bill={billFor.bill}
          onClose={() => setBillFor(null)} />
      )}
    </div>
  );
}

function OwesCard({ row }: { row: OwesRow }) {
  const { t, month } = useI18n();
  const canEdit = useCanEdit();
  const { state } = useStore();
  const upi = state.status === "ready" ? state.data.profile.upiId : "";
  const { markReceived, busyId } = useMarkReceived();
  const { view, amount, daysLate, dueBills, oldestMonth } = row;
  const tenants = view.active?.tenants ?? [];
  const contact = tenants.find((p) => p.Phone);
  const dueDay = view.active?.stay["Due day"];
  const firstName = contact?.Name.split(" ")[0] ?? "";
  const reminder = t.home.reminder(firstName, formatMoney(amount), month(oldestMonth)) + (upi ? `\n${t.home.reminderUpi(upi)}` : "");
  const whatsapp = contact ? whatsappHref(contact.Phone, reminder) : null;
  const key = view.active?.stay.StayId ?? view.room.RoomId;

  return (
    <article className={styles.card}>
      <a className={styles.cardTop} href={href({ name: "room", id: view.room.RoomId })}>
        <span className={styles.cardText}>
          <span className={styles.cardTitle}>{view.room.Room}</span>
          <span className={styles.rowSub}>{tenantNames(tenants)}</span>
        </span>
        <span className={styles.cardAmount + " num"}>{formatMoney(amount)}</span>
      </a>
      <div className={styles.tags}>
        {daysLate > 0 ? (
          <span className={cx(styles.tag, styles.tagLate)}>{t.home.daysLate(daysLate)}</span>
        ) : (
          dueDay && <span className={styles.tag}>{t.home.dueBy(`${dueDay} ${month(oldestMonth).split(" ")[0]}`)}</span>
        )}
        {dueBills.length > 1 && <span className={styles.tag}>{t.home.months(dueBills.length)}</span>}
      </div>
      <div className={styles.actions}>
        {contact ? (
          <a className={styles.iconAction} href={telHref(contact.Phone)} aria-label={`${t.common.call} ${contact.Name}`}><FiPhone /></a>
        ) : (
          <span className={cx(styles.iconAction, styles.disabled)} title={t.home.noPhone} aria-label={t.home.noPhone}><FiPhone /></span>
        )}
        {whatsapp ? (
          <a className={cx(styles.iconAction, styles.whatsapp)} href={whatsapp} target="_blank" rel="noreferrer" aria-label={t.home.whatsapp}><WhatsAppIcon /></a>
        ) : (
          <span className={cx(styles.iconAction, styles.disabled)} aria-label={t.home.noPhone}><WhatsAppIcon /></span>
        )}
        {canEdit && (
          <Button className={styles.receive} variant="primary" icon={<FiCheck />} loading={busyId === key}
            onClick={() => markReceived(key, dueBills, view.room.Room, view.room.Room, contact?.Phone)}>
            {busyId === key ? t.common.saving : t.home.markPaid}
          </Button>
        )}
      </div>
    </article>
  );
}
