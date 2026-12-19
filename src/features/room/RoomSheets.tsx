/* The room-level forms: add tenants to an empty room, the current stay's deposit and note,
 * move the current tenants to History, and the room's own settings. */
import { useState, type FormEvent } from "react";
import { FiArchive, FiChevronDown, FiChevronUp, FiPlus, FiX } from "react-icons/fi";
import { MAX_RATE, rateTooHigh } from "../../data/billing";
import { addMonths, currentMonth, isMonthKey } from "../../data/months";
import { buildingNames, buildingOf, tenantNames, type StayView } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { NewTenant } from "../../api/actions";
import type { DepositStatus, Room, Stay, TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import { formatMoney, numberToInput, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { NumberField, TextAreaField, TextField } from "../../ui/Field";
import { MonthField } from "../../ui/MonthField";
import { Segmented } from "../../ui/Segmented";
import { Sheet } from "../../ui/Sheet";
import { AuditLine } from "../common/AuditLine";
import { useSave } from "../common/useSave";
import { fieldInputProps } from "../tenants/TenantSheet";
import styles from "./room.module.css";

const MAX_PEOPLE = 4;
/** Name and phone first; the rest is one tap away (and can be filled in later too). */
const QUICK_FIELDS: TenantField[] = ["Name", "Phone"];
const MORE_FIELDS: TenantField[] = ["Aadhaar", "Address", "College", "Guardian name", "Guardian phone"];

const isDueDay = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= 31;
/** Empty, or a number of 0 or more. */
const validAmount = (n: number | null) => n === null || (Number.isFinite(n) && n >= 0);

/** Adds the first tenants of an empty room. `initialPeople` fills the form in (e.g. from a
 * form the tenant sent); `onStarted` runs once saved. `onSendForm` offers the tenant form. */
export function StartStaySheet({ room, onClose, initialPeople, onStarted, onSendForm }: {
  room: Room; onClose: () => void; initialPeople?: NewTenant[]; onStarted?: () => void; onSendForm?: () => void;
}) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [startMonth, setStartMonth] = useState(currentMonth());
  const [dueDay, setDueDay] = useState(numberToInput(room["Due day"]));
  const [deposit, setDeposit] = useState("");
  const [people, setPeople] = useState<NewTenant[]>(initialPeople?.length ? initialPeople : [{}]);
  const [more, setMore] = useState<boolean[]>(() => (initialPeople?.length ? initialPeople.map(() => true) : [false]));
  const [tried, setTried] = useState(false);

  const named = people.filter((p) => p.Name?.trim());
  const errors = {
    month: !isMonthKey(startMonth) ? t.validation.month : undefined,
    dueDay: !isDueDay(parseNumberInput(dueDay)) ? t.validation.dueDay : undefined,
    people: named.length ? undefined : t.startStay.needOne,
    deposit: validAmount(parseNumberInput(deposit)) ? undefined : t.validation.number,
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
    const stay = { RoomId: room.RoomId, "Start month": startMonth, "Due day": parseNumberInput(dueDay), Deposit: parseNumberInput(deposit) };
    const ok = await save({ action: "startStay", stay, tenants: named }, t.startStay.started);
    if (ok) {
      onClose();
      onStarted?.();
    }
  };

  return (
    <Sheet open busy={busy} onClose={onClose} size="full" title={t.startStay.title} subtitle={room.Room}
      footer={<Button variant="primary" block type="submit" form="stay-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="stay-form" onSubmit={submit} noValidate>
        <div className={styles.grid2}>
          <MonthField label={t.startStay.startMonth} value={startMonth} onChange={setStartMonth} error={tried ? errors.month : undefined} />
          <NumberField label={t.startStay.dueDay} maxDigits={2} value={dueDay} onChange={setDueDay} error={tried ? errors.dueDay : undefined} />
        </div>
        <NumberField label={t.deposit.amount} optional prefix="₹" value={deposit} onChange={setDeposit} error={tried ? errors.deposit : undefined} />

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
        {onSendForm && (
          <button type="button" className={styles.moreToggle} onClick={onSendForm}>{t.startStay.sendForm}</button>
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
  const hasDeposit = Boolean(active.stay.Deposit);
  const [depositStatus, setDepositStatus] = useState<"Held" | "Returned">("Returned");
  const [tried, setTried] = useState(false);
  const error = tried && !isMonthKey(endMonth) ? t.validation.month : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!isMonthKey(endMonth)) return;
    const action = { action: "moveToHistory" as const, stayId: active.stay.StayId, endMonth, ...(hasDeposit ? { depositStatus } : {}) };
    if (await save(action, t.move.moved)) onClose();
  };

  return (
    <Sheet open busy={busy} onClose={onClose} title={t.move.title} subtitle={room.Room}
      footer={
        <>
          <Button block onClick={onClose}>{t.common.cancel}</Button>
          <Button block variant="dangerSolid" type="submit" form="move-form" disabled={busy}>{busy ? t.common.saving : t.move.confirm}</Button>
        </>
      }>
      <form id="move-form" onSubmit={submit} noValidate>
        <p className={styles.message}>{t.move.message(tenantNames(active.tenants))}</p>
        <MonthField label={t.move.endMonth} value={endMonth} onChange={setEndMonth} error={error} />
        {hasDeposit && (
          <div className={styles.depositChoice}>
            <span className={styles.choiceLabel}>{t.deposit.onLeave} · {formatMoney(active.stay.Deposit ?? 0)}</span>
            <Segmented label={t.deposit.onLeave} value={depositStatus} onChange={setDepositStatus}
              options={[{ value: "Returned", label: t.deposit.returned }, { value: "Held", label: t.deposit.kept }]} />
          </div>
        )}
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
  const { state } = useStore();
  const rooms = state.status === "ready" ? state.data.rooms : [];
  const buildings = buildingNames(rooms);
  // A new room starts in the building of the room added last, so adding a floor's rooms
  // one after another needs no extra taps.
  const [building, setBuilding] = useState(room ? buildingOf(room) : rooms.length ? buildingOf(rooms[rooms.length - 1]) : "");
  const [tried, setTried] = useState(false);

  const rateValue = parseNumberInput(rate);
  const errors = {
    name: name.trim() ? undefined : t.validation.required,
    rate: rateValue === null ? t.validation.required : rateTooHigh(rateValue) ? t.validation.rateTooHigh(formatMoney(MAX_RATE)) : undefined,
    dueDay: isDueDay(parseNumberInput(dueDay)) ? undefined : t.validation.dueDay,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const fields = { Room: name, Building: building.trim(), "Electric rate": rateValue, "Due day": parseNumberInput(dueDay), Notes: notes };
    const ok = room
      ? await save({ action: "saveRoom", room: { ...fields, RoomId: room.RoomId, Status: room.Status } }, t.roomSettings.saved)
      : await save({ action: "saveRoom", room: { ...fields, Status: "Vacant" } }, t.newRoom.added);
    if (ok) onClose();
  };

  return (
    <Sheet open busy={busy} onClose={onClose} title={room ? t.roomSettings.title : t.newRoom.title} subtitle={room?.Room}
      footer={<Button variant="primary" block type="submit" form="room-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="room-form" onSubmit={submit} noValidate>
        <TextField label={t.roomSettings.roomName} value={name} onChange={setName} error={tried ? errors.name : undefined} />
        <TextField label={t.roomSettings.building} optional value={building} onChange={setBuilding} hint={buildings.length ? undefined : t.roomSettings.buildingHint} />
        {buildings.length > 0 && (
          <div className={styles.buildingChips}>
            {buildings.map((b) => {
              const on = b.toLowerCase() === building.trim().toLowerCase();
              return (
                <button key={b} type="button" aria-pressed={on} className={cx(styles.buildingChip, on && styles.buildingChipOn)} onClick={() => setBuilding(on ? "" : b)}>
                  {b}
                </button>
              );
            })}
          </div>
        )}
        <div className={styles.grid2}>
          {/* A rent typed here (₹2800 a unit) is shown at once: it would be charged on every bill. */}
          <NumberField label={t.roomSettings.electricRate} prefix="₹" decimals={2} maxDigits={4} value={rate} onChange={setRate} placeholder="0"
            error={tried || rateTooHigh(rateValue) ? errors.rate : undefined} hint={t.bill.rateHint} />
          <NumberField label={t.roomSettings.dueDay} maxDigits={2} value={dueDay} onChange={setDueDay} error={tried ? errors.dueDay : undefined} />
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

/** The current stay's security deposit (amount, held or returned) and a note. */
export function StaySheet({ room, stay, onClose }: { room: Room; stay: Stay; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [deposit, setDeposit] = useState(numberToInput(stay.Deposit));
  const [status, setStatus] = useState<"Held" | "Returned">(stay["Deposit status"] === "Returned" ? "Returned" : "Held");
  const [note, setNote] = useState(stay.Note ?? "");
  const [tried, setTried] = useState(false);
  const amount = parseNumberInput(deposit);
  const error = tried && !validAmount(amount) ? t.validation.number : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!validAmount(amount)) return;
    const depositStatus: DepositStatus = amount ? status : "";
    const ok = await save({ action: "saveStay", stay: { StayId: stay.StayId, Deposit: amount, "Deposit status": depositStatus, Note: note } }, t.deposit.saved,
      (data) => ({ ...data, stays: data.stays.map((s) => (s.StayId === stay.StayId ? { ...s, Deposit: amount, "Deposit status": depositStatus, Note: note } : s)) }));
    if (ok) onClose();
  };

  return (
    <Sheet open busy={busy} onClose={onClose} title={t.deposit.edit} subtitle={room.Room}
      footer={<Button variant="primary" block type="submit" form="stay-details-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="stay-details-form" onSubmit={submit} noValidate>
        <NumberField label={t.deposit.amount} prefix="₹" value={deposit} onChange={setDeposit} error={error} autoFocus />
        {Boolean(amount) && (
          <div className={styles.depositChoice}>
            <span className={styles.choiceLabel}>{t.deposit.label}</span>
            <Segmented label={t.deposit.label} value={status} onChange={setStatus}
              options={[{ value: "Held", label: t.deposit.status.Held }, { value: "Returned", label: t.deposit.status.Returned }]} />
          </div>
        )}
        <TextAreaField label={t.deposit.stayNote} optional value={note} onChange={setNote} />
        <AuditLine record={stay} />
      </form>
    </Sheet>
  );
}
