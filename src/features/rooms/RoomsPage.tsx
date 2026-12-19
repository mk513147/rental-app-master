/* All rooms in one calm list: who lives there and the monthly rent, or that it's empty.
 * Rooms given a building or floor are listed under it; the rest come last. */
import { useState } from "react";
import { FiChevronRight, FiHome, FiPlus } from "react-icons/fi";
import { href } from "../../app/router";
import { currentMonth } from "../../data/months";
import { buildingNames, buildingOf, roomViews, summary, tenantNames, type RoomView } from "../../data/selectors";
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
  const sections = bySection(views, buildingNames(state.data.rooms), t.roomsList.otherRooms);
  return (
    <>
    <Group className="enter" title={t.roomsList.subtitle(s.occupied, views.length)} action={addButton}>
      {sections.map((section) => (
      <div key={section.title}>
      {section.title && (
        <h3 className={styles.section}>
          <span className={styles.sectionName}>{section.title}</span>
          <span className={styles.sectionCount}>{t.roomsList.subtitle(section.views.filter((v) => v.active).length, section.views.length)}</span>
        </h3>
      )}
      <ul className={styles.list}>
        {section.views.map(({ room, active }) => {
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
      </div>
      ))}
    </Group>
    {addSheet}
    </>
  );
}

/** One untitled section while no room has a building; else one per building, in the order
 * they were first used, then the rooms without one. */
function bySection(views: RoomView[], buildings: string[], otherTitle: string): { title: string; views: RoomView[] }[] {
  if (!buildings.length) return [{ title: "", views }];
  const sections = buildings.map((title) => ({ title, views: views.filter((v) => buildingOf(v.room).toLowerCase() === title.toLowerCase()) }));
  const other = views.filter((v) => !buildingOf(v.room));
  return other.length ? [...sections, { title: otherTitle, views: other }] : sections;
}
