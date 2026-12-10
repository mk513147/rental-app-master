/* Owner: a tenant's filled-in form arrived (the link from WhatsApp). Opens it with the
 * Sheet's secret, shows what they wrote, and adds them to the room: to the current stay
 * (updating the person if they're already there), or as a new stay in an empty room. */
import { useEffect, useMemo, useState } from "react";
import { FiAlertCircle, FiCheck, FiInbox, FiUserCheck, FiUserPlus } from "react-icons/fi";
import type { NewTenant } from "../../api/actions";
import { readInviteSecret } from "../../api/client";
import { useConnection } from "../../api/connection";
import { navigate } from "../../app/router";
import { isImportPath } from "../../app/routes";
import { currentMonth } from "../../data/months";
import { roomView } from "../../data/selectors";
import { useCanEdit, useStore } from "../../data/store";
import { TENANT_FIELDS, type Tenant, type TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { LoadingCards } from "../../ui/PageStates";
import { useSave } from "../common/useSave";
import { StartStaySheet } from "../room/RoomSheets";
import styles from "./invite.module.css";
import { openFilledForm, sealedFromHash, type FilledForm } from "./inviteLinks";

const PENDING_KEY = "rentbook_pending_form_v1";

/** Keeps a form link that arrived before sign-in, so it survives the trip to Google. */
export function rememberPendingForm(): void {
  const sealed = isImportPath(location.pathname) ? sealedFromHash(location.hash) : null;
  try {
    if (sealed) sessionStorage.setItem(PENDING_KEY, sealed);
  } catch {
    // storage blocked: the link itself still works
  }
}

function pendingForm(): string | null {
  try {
    return sealedFromHash(location.hash) ?? sessionStorage.getItem(PENDING_KEY);
  } catch {
    return sealedFromHash(location.hash);
  }
}

function forgetPendingForm(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // nothing stored
  }
}

const digits = (s: string | undefined) => (s ?? "").replace(/\D/g, "").slice(-10);

/** The person already in the stay that this form is about (same phone, or same name). */
function samePerson(tenants: Tenant[], form: NewTenant): Tenant | undefined {
  const phone = digits(form.Phone);
  const name = (form.Name ?? "").trim().toLowerCase();
  return tenants.find((t) => (phone && digits(t.Phone) === phone) || (name && t.Name.trim().toLowerCase() === name));
}

export function ImportPage() {
  const { t, language } = useI18n();
  const connection = useConnection();
  const { state } = useStore();
  const canEdit = useCanEdit();
  const { save, busy } = useSave();
  const [sealed] = useState(pendingForm);
  const [form, setForm] = useState<FilledForm | null>(null);
  const [failed, setFailed] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!sealed || !connection) return;
    let cancelled = false;
    readInviteSecret(connection)
      .then((secret) => {
        if (!secret) throw new Error("no_secret");
        return openFilledForm(secret, sealed);
      })
      .then((opened) => {
        if (cancelled) return;
        setForm(opened);
        setRoomId(opened.roomId);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [sealed, connection]);

  const data = state.status === "ready" ? state.data : null;
  const view = useMemo(() => (data && roomId ? roomView(data, roomId, currentMonth()) : null), [data, roomId]);

  if (!sealed) return <EmptyState icon={<FiInbox />} title={t.importForm.nothing} />;
  if (failed) return <EmptyState icon={<FiAlertCircle />} title={t.importForm.wrongBookTitle} message={t.importForm.wrongBook} />;
  if (!form || !data) return <LoadingCards count={2} height={160} />;

  const tenant = form.tenant;
  const filled = TENANT_FIELDS.filter((f) => tenant[f]);
  const match = view?.active ? samePerson(view.active.tenants, tenant) : undefined;

  const done = (id: string) => {
    forgetPendingForm();
    navigate({ name: "room", id }, { replace: true });
  };

  const addOrUpdate = async () => {
    if (!view?.active) return;
    const fields: Partial<Tenant> = { "Filled by": "Tenant" };
    filled.forEach((f) => (fields[f] = tenant[f] as string));
    const ok = match
      ? await save({ action: "saveTenant", tenant: { ...fields, TenantId: match.TenantId, StayId: match.StayId } }, t.importForm.updated(match.Name))
      : await save({ action: "saveTenant", tenant: { ...fields, StayId: view.active.stay.StayId } }, t.importForm.added(view.room.Room));
    if (ok) done(view.room.RoomId);
  };

  return (
    <div className="stagger stack">
      <section className={styles.card}>
        <h2 className={styles.title}>{tenant.Name}</h2>
        <p className={styles.text}>{t.importForm.text(form.room || view?.room.Room || "",
          new Date(form.sentAt).toLocaleString(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }))}</p>
        <dl className={styles.details}>
          {filled.filter((f) => f !== "Name").map((f: TenantField) => (
            <div key={f} className={styles.detail}><dt>{t.tenant.fields[f]}</dt><dd>{tenant[f]}</dd></div>
          ))}
        </dl>
      </section>

      {!canEdit ? (
        <p className={styles.hint}>{t.importForm.viewerNo}</p>
      ) : (
        <section className={styles.card}>
          <label className={styles.label} htmlFor="import-room" style={{ marginTop: 0 }}>{t.importForm.room}</label>
          <select id="import-room" className={styles.select} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            {!data.rooms.some((r) => r.RoomId === roomId) && <option value={roomId}>{t.importForm.pickRoom}</option>}
            {data.rooms.map((r) => <option key={r.RoomId} value={r.RoomId}>{r.Room}</option>)}
          </select>
          {view && (view.active ? (
            <>
              <p className={styles.hint}>{match ? t.importForm.matchHint(match.Name) : t.importForm.addHint(view.room.Room)}</p>
              <div className={styles.actions}>
                <Button variant="primary" icon={match ? <FiUserCheck /> : <FiUserPlus />} loading={busy} onClick={addOrUpdate}>
                  {match ? t.importForm.update(match.Name) : t.importForm.addToStay(view.room.Room)}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className={styles.hint}>{t.importForm.vacantHint}</p>
              <div className={styles.actions}>
                <Button variant="primary" icon={<FiCheck />} onClick={() => setStarting(true)}>{t.importForm.startStay}</Button>
              </div>
            </>
          ))}
        </section>
      )}

      {starting && view && !view.active && (
        <StartStaySheet room={view.room} initialPeople={[tenant]} onClose={() => setStarting(false)} onStarted={() => done(view.room.RoomId)} />
      )}
    </div>
  );
}
