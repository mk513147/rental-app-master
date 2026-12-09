import { useState } from "react";
import { FiCheck, FiChevronRight, FiFileText, FiMoreHorizontal, FiPlus, FiSend, FiShield, FiUserPlus } from "react-icons/fi";
import { currentMonth } from "../../data/months";
import { roomView, tenantNames } from "../../data/selectors";
import { useCanEdit, useStore } from "../../data/store";
import type { Bill, Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { Button, IconButton } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { Group } from "../../ui/Group";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { BillList } from "../bills/BillList";
import { BillSheet } from "../bills/BillSheet";
import { QuickBill } from "../bills/QuickBill";
import { useMarkReceived } from "../common/useMarkReceived";
import { InviteSheet } from "../invite/InviteSheet";
import { TenantList } from "../tenants/TenantList";
import { TenantSheet } from "../tenants/TenantSheet";
import styles from "./room.module.css";
import { MoveToHistorySheet, RoomSettingsSheet, StartStaySheet, StaySheet } from "./RoomSheets";

type Open =
  | { kind: "bill"; bill?: Bill }
  | { kind: "tenant"; tenant?: Tenant }
  | { kind: "start" }
  | { kind: "move" }
  | { kind: "settings" }
  | { kind: "stay" }
  | { kind: "invite" }
  | null;

export function RoomPage({ roomId }: { roomId: string }) {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  const { markReceived, busyId } = useMarkReceived();
  const [open, setOpen] = useState<Open>(null);
  const canEdit = useCanEdit();
  const close = () => setOpen(null);

  if (state.status === "loading") return <LoadingCards count={3} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  const view = roomView(state.data, roomId, currentMonth());
  if (!view) return <EmptyState icon={<FiFileText />} title={t.room.notFound} />;

  const { room, active } = view;
  const lastRent = active?.bills[active.bills.length - 1]?.Rent;
  const dueBills = active?.bills.filter((b) => b["Rent status"] === "Due" || b["Electric status"] === "Due") ?? [];
  const phone = active?.tenants.find((p) => p.Phone)?.Phone;
  const deposit = active?.stay.Deposit;

  return (
    <div className="stagger stack">
      <section className={styles.headCard}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <h2 className={styles.roomName}>{room.Room}</h2>
            <p className={styles.headSub}>{active ? tenantNames(active.tenants) : t.roomStatus.Vacant}</p>
          </div>
          {canEdit && <IconButton label={t.room.options} icon={<FiMoreHorizontal />} onClick={() => setOpen({ kind: "settings" })} />}
        </div>
        <div className={styles.stats}>
          <Stat label={t.room.statRent} value={lastRent != null ? formatMoney(lastRent) : "–"} />
          <Stat label={t.room.statRate} value={room["Electric rate"] != null ? formatMoney(room["Electric rate"]) : "–"} />
          <Stat label={t.room.statDue} value={(active?.stay["Due day"] ?? room["Due day"]) ? t.room.dueValue((active?.stay["Due day"] ?? room["Due day"])!) : "–"} />
        </div>
        {active && (
          <button type="button" className={styles.depositRow} onClick={canEdit ? () => setOpen({ kind: "stay" }) : undefined} disabled={!canEdit}>
            <span className={styles.depositLabel}><FiShield aria-hidden /> {t.deposit.label}</span>
            <span className={styles.depositValue + " num"}>
              {deposit ? formatMoney(deposit) : t.deposit.none}
              {deposit && active.stay["Deposit status"] ? <span className={styles.depositStatus}>{t.deposit.status[active.stay["Deposit status"]]}</span> : null}
            </span>
            {canEdit && <FiChevronRight className={styles.depositChevron} aria-hidden />}
          </button>
        )}
      </section>

      {!active ? (
        <EmptyState icon={<FiUserPlus />} title={t.room.vacantTitle} message={t.room.vacantText}
          action={canEdit ? (
            <div className={styles.emptyActions}>
              <Button variant="primary" icon={<FiUserPlus />} onClick={() => setOpen({ kind: "start" })}>{t.rooms.addTenants}</Button>
              <Button icon={<FiSend />} onClick={() => setOpen({ kind: "invite" })}>{t.invite.button}</Button>
            </div>
          ) : undefined} />
      ) : (
        <>
          {active.due > 0 && (
            <div className={styles.dueBanner}>
              <div>
                <p className={styles.dueLabel}>{t.home.toCollect}</p>
                <p className={styles.dueAmount + " num"}>{formatMoney(active.due)}</p>
              </div>
              {canEdit && (
                <Button variant="primary" icon={<FiCheck />} loading={busyId === active.stay.StayId}
                  onClick={() => markReceived(active.stay.StayId, dueBills, room.Room, room.Room, phone)}>
                  {busyId === active.stay.StayId ? t.common.saving : t.home.markPaid}
                </Button>
              )}
            </div>
          )}

          {canEdit && (
            <section className={styles.headCard}>
              <QuickBill stayId={active.stay.StayId} room={room} stayBills={active.bills} onFullForm={() => setOpen({ kind: "bill" })} />
            </section>
          )}

          <Group title={t.room.tenants} count={active.tenants.length}
            action={canEdit ? (
              <span className={styles.groupActions}>
                <Button size="sm" variant="ghost" icon={<FiSend />} onClick={() => setOpen({ kind: "invite" })}>{t.invite.button}</Button>
                <Button size="sm" variant="ghost" icon={<FiPlus />} onClick={() => setOpen({ kind: "tenant" })}>{t.room.addTenant}</Button>
              </span>
            ) : undefined}>
            <TenantList tenants={active.tenants} onOpen={(tenant) => setOpen({ kind: "tenant", tenant })} />
          </Group>

          {active.bills.length ? (
            <Group title={t.room.bills} count={active.bills.length}>
              {/* A bill still being saved has no real id yet, so it opens once the Sheet has it. */}
              <BillList bills={active.bills} busyId={busyId}
                onOpen={canEdit ? (bill) => !bill.BillId.startsWith("pending-") && setOpen({ kind: "bill", bill }) : undefined}
                onMarkPaid={canEdit ? (bill) => markReceived(bill.BillId, [bill], `${room.Room}, ${month(bill.Month)}`, room.Room, phone) : undefined} />
            </Group>
          ) : (
            <EmptyState icon={<FiFileText />} title={t.room.noBillsTitle} message={t.room.noBillsText} />
          )}
        </>
      )}

      {open?.kind === "bill" && active && <BillSheet stayId={active.stay.StayId} room={room} stayBills={active.bills} bill={open.bill} onClose={close} />}
      {open?.kind === "tenant" && active && <TenantSheet tenant={open.tenant} stayId={active.stay.StayId} roomName={room.Room} readOnly={!canEdit} onClose={close} />}
      {open?.kind === "start" && <StartStaySheet room={room} onClose={close} onSendForm={() => setOpen({ kind: "invite" })} />}
      {open?.kind === "invite" && <InviteSheet room={room} tenantPhone={phone} onClose={close} />}
      {open?.kind === "move" && active && <MoveToHistorySheet room={room} active={active} onClose={close} />}
      {open?.kind === "stay" && active && <StaySheet room={room} stay={active.stay} onClose={close} />}
      {open?.kind === "settings" && (
        <RoomSettingsSheet room={room} onClose={close} onMoveToHistory={active ? () => setOpen({ kind: "move" }) : undefined} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue + " num"}>{value}</span>
    </div>
  );
}
