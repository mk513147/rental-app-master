/* All rooms in one calm list: who lives there and the monthly rent, or that it's empty. */
import { useState } from "react";
import { FiChevronRight, FiHome, FiPlus } from "react-icons/fi";
import { href } from "../../app/router";
import { currentMonth } from "../../data/months";
import { roomViews, summary, tenantNames } from "../../data/selectors";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import { formatMoney } from "../../lib/format";
import { EmptyState } from "../../ui/feedback";
import { Group } from "../../ui/Group";
import { Button } from "../../ui/Button";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { RoomSettingsSheet } from "../room/RoomSheets";
import styles from "./rooms.module.css";

export function RoomsPage() {
  const { state, reload } = useStore();
  const { t } = useI18n();
  const canEdit = useCanEdit();
  const [adding, setAdding] = useState(false);
  const addButton = canEdit ? <Button size="sm" variant="ghost" icon={<FiPlus />} onClick={() => setAdding(true)}>{t.newRoom.add}</Button> : undefined;
  const addSheet = adding && <RoomSettingsSheet onClose={() => setAdding(false)} />;

  if (state.status === "loading") return <LoadingCards count={5} height={68} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  if (!state.data.rooms.length) {
    return <><EmptyState icon={<FiHome />} title={t.rooms.emptyTitle} message={t.rooms.emptyText} action={addButton} />{addSheet}</>;
  }

  const views = roomViews(state.data, currentMonth());
  const s = summary(views);
  return (
    <>
    <Group className="enter" title={t.roomsList.subtitle(s.occupied, views.length)} action={addButton}>
      <ul className={styles.list}>
        {views.map(({ room, active }) => {
          const rent = active?.bills[active.bills.length - 1]?.Rent;
          return (
            <li key={room.RoomId}>
              <a className={styles.row} href={href({ name: "room", id: room.RoomId })}>
                <span className={cx(styles.dot, active ? styles.dotOn : styles.dotOff)} aria-hidden />
                <span className={styles.text}>
                  <span className={styles.name}>{room.Room}</span>
                  <span className={styles.sub}>{active ? tenantNames(active.tenants) : t.rooms.vacantText}</span>
                </span>
                {active && rent != null ? (
                  <span className={styles.rent + " num"}>{t.roomsList.perMonth(formatMoney(rent))}</span>
                ) : (
                  !active && <span className={styles.vacant}>{t.roomStatus.Vacant}</span>
                )}
                <FiChevronRight className={styles.chevron} aria-hidden />
              </a>
            </li>
          );
        })}
      </ul>
    </Group>
    {addSheet}
    </>
  );
}
