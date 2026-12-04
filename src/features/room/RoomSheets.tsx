/* The room-level forms: add tenants to an empty room, move the current tenants to
 * History, and the room's own settings. */
import { useState, type FormEvent } from "react";
import { FiArchive, FiChevronDown, FiChevronUp, FiPlus, FiX } from "react-icons/fi";
import { addMonths, currentMonth, isMonthKey } from "../../data/months";
import { tenantNames, type StayView } from "../../data/selectors";
import type { Room, TenantDraft, TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { numberToInput, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { TextAreaField, TextField } from "../../ui/Field";
import { MonthField } from "../../ui/MonthField";
import { Sheet } from "../../ui/Sheet";
import { useSave } from "../common/useSave";
import { fieldInputProps } from "../tenants/TenantSheet";
import styles from "./room.module.css";

const MAX_PEOPLE = 4;
/** Name and phone first; the rest is one tap away (and can be filled in later too). */
const QUICK_FIELDS: TenantField[] = ["Name", "Phone"];
const MORE_FIELDS: TenantField[] = ["Aadhaar", "Address", "College"];

const isDueDay = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= 31;

export function StartStaySheet({ room, onClose }: { room: Room; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [startMonth, setStartMonth] = useState(currentMonth());
  const [dueDay, setDueDay] = useState(numberToInput(room["Due day"]));
  const [people, setPeople] = useState<TenantDraft[]>([{}]);
  const [more, setMore] = useState<boolean[]>([false]);
  const [tried, setTried] = useState(false);

  const named = people.filter((p) => p.Name?.trim());
  const errors = {
    month: !isMonthKey(startMonth) ? t.validation.month : undefined,
    dueDay: !isDueDay(parseNumberInput(dueDay)) ? t.validation.dueDay : undefined,
    people: named.length ? undefined : t.startStay.needOne,
  };

  const setPerson = (i: number, field: TenantField, value: string) => setPeople((list) => list.map((p, j) => (j === i ? { ...p, [field]: value } : p)));
  const addPerson = () => {
    setPeople((list) => [...list, {}]);
    setMore((list) => [...list, false]);
  };
  const removePerson = (i: number) => {
    setPeople((list) => list.filter((_, j) => j !== i));
    setMore((list) => list.filter((_, j) => j !== i));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const ok = await save({ action: "startStay", stay: { RoomId: room.RoomId, "Start month": startMonth, "Due day": parseNumberInput(dueDay) }, tenants: named }, t.startStay.started);
    if (ok) onClose();
  };

  return (
    <Sheet open onClose={onClose} size="full" title={t.startStay.title} subtitle={room.Room}
      footer={<Button variant="primary" block type="submit" form="stay-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="stay-form" onSubmit={submit} noValidate>
        <div className={styles.grid2}>
          <MonthField label={t.startStay.startMonth} value={startMonth} onChange={setStartMonth} error={tried ? errors.month : undefined} />
          <TextField label={t.startStay.dueDay} inputMode="numeric" value={dueDay} onChange={setDueDay} error={tried ? errors.dueDay : undefined} />
        </div>

        {people.map((person, i) => (
          <section key={i} className={styles.person} aria-label={t.startStay.tenantN(i + 1)}>
            <div className={styles.personHead}>
              <span className={styles.badge} aria-hidden>{i + 1}</span>
              <h3 className={styles.personTitle}>{t.startStay.tenantN(i + 1)}</h3>
              {people.length > 1 && (
                <button type="button" className={styles.remove} onClick={() => removePerson(i)} aria-label={t.startStay.removePerson}><FiX /></button>
              )}
            </div>
            {[...QUICK_FIELDS, ...(more[i] ? MORE_FIELDS : [])].map((f) => (
              <TextField key={f} label={t.tenant.fields[f]} optional={f !== "Name"} autoComplete="off" value={person[f] ?? ""}
                onChange={(v) => setPerson(i, f, v)} error={tried && i === 0 && f === "Name" ? errors.people : undefined} {...fieldInputProps(f)} />
            ))}
            <button type="button" className={styles.moreToggle} aria-expanded={more[i]}
              onClick={() => setMore((list) => list.map((v, j) => (j === i ? !v : v)))}>
              <span>{more[i] ? t.startStay.lessDetails : t.startStay.moreDetails}</span>
              {more[i] ? <FiChevronUp aria-hidden /> : <FiChevronDown aria-hidden />}
            </button>
          </section>
        ))}

        {people.length < MAX_PEOPLE && (
          <button type="button" className={styles.addPerson} onClick={addPerson}><FiPlus aria-hidden /> {t.startStay.addPerson}</button>
        )}
      </form>
    </Sheet>
  );
}

export function MoveToHistorySheet({ room, active, onClose }: { room: Room; active: StayView; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const lastBill = active.bills[active.bills.length - 1];
  const [endMonth, setEndMonth] = useState(lastBill?.Month ?? addMonths(currentMonth(), -1));
  const [tried, setTried] = useState(false);
  const error = tried && !isMonthKey(endMonth) ? t.validation.month : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!isMonthKey(endMonth)) return;
    if (await save({ action: "moveToHistory", stayId: active.stay.StayId, endMonth }, t.move.moved)) onClose();
  };

  return (
    <Sheet open onClose={onClose} title={t.move.title} subtitle={room.Room}
      footer={
        <>
          <Button block onClick={onClose}>{t.common.cancel}</Button>
          <Button block variant="dangerSolid" type="submit" form="move-form" disabled={busy}>{busy ? t.common.saving : t.move.confirm}</Button>
        </>
      }>
      <form id="move-form" onSubmit={submit} noValidate>
        <p className={styles.message}>{t.move.message(tenantNames(active.tenants))}</p>
        <MonthField label={t.move.endMonth} value={endMonth} onChange={setEndMonth} error={error} />
      </form>
    </Sheet>
  );
}

/** Edits a room, or adds a new (empty) one when `room` is absent. */
export function RoomSettingsSheet({ room, onClose, onMoveToHistory }: { room?: Room; onClose: () => void; onMoveToHistory?: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [name, setName] = useState(room?.Room ?? "");
  const [rate, setRate] = useState(numberToInput(room?.["Electric rate"]));
  const [dueDay, setDueDay] = useState(numberToInput(room?.["Due day"]));
  const [notes, setNotes] = useState(room?.Notes ?? "");
  const [tried, setTried] = useState(false);

  const rateValue = parseNumberInput(rate);
  const errors = {
    name: name.trim() ? undefined : t.validation.required,
    rate: rateValue !== null && Number.isFinite(rateValue) && rateValue >= 0 ? undefined : t.validation.number,
    dueDay: isDueDay(parseNumberInput(dueDay)) ? undefined : t.validation.dueDay,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const fields = { Room: name, "Electric rate": rateValue, "Due day": parseNumberInput(dueDay), Notes: notes };
    const ok = room
      ? await save({ action: "saveRoom", room: { ...fields, RoomId: room.RoomId, Status: room.Status } }, t.roomSettings.saved)
      : await save({ action: "saveRoom", room: { ...fields, Status: "Vacant" } }, t.newRoom.added);
    if (ok) onClose();
  };

  return (
    <Sheet open onClose={onClose} title={room ? t.roomSettings.title : t.newRoom.title} subtitle={room?.Room}
      footer={<Button variant="primary" block type="submit" form="room-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="room-form" onSubmit={submit} noValidate>
        <TextField label={t.roomSettings.roomName} value={name} onChange={setName} error={tried ? errors.name : undefined} />
        <div className={styles.grid2}>
          <TextField label={t.roomSettings.electricRate} prefix="₹" inputMode="decimal" value={rate} onChange={setRate} error={tried ? errors.rate : undefined} />
          <TextField label={t.roomSettings.dueDay} inputMode="numeric" value={dueDay} onChange={setDueDay} error={tried ? errors.dueDay : undefined} />
        </div>
        <TextAreaField label={t.roomSettings.notes} optional value={notes} onChange={setNotes} />
      </form>
      {onMoveToHistory && (
        <section className={styles.dangerZone}>
          <h3 className={styles.dangerTitle}>{t.room.danger}</h3>
          <Button variant="danger" block icon={<FiArchive />} onClick={onMoveToHistory}>{t.room.moveToHistory}</Button>
        </section>
      )}
    </Sheet>
  );
}
