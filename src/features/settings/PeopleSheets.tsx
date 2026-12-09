/* People (owners): who else can open this RentBook. Sharing is Google Drive sharing of the
 * Sheet, so each person signs in with their own Google account; "Can edit" and "Can only
 * view" are Drive's editor and viewer. Taking access away works at once. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FiShare2, FiUserMinus } from "react-icons/fi";
import { errorCode } from "../../api/client";
import { familyLink } from "../../api/connection";
import { changePersonRole, listPeople, removePerson, sharePerson, type Person, type ShareRole } from "../../api/drive";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { TextField } from "../../ui/Field";
import { Segmented } from "../../ui/Segmented";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import styles from "./settings.module.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The people list, refreshed after every change. */
export function usePeople(spreadsheetId: string | null) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const reload = useCallback(() => {
    if (!spreadsheetId) return;
    listPeople(spreadsheetId).then((list) => {
      setPeople(list);
      setFailed(null);
    }).catch((err: unknown) => setFailed(errorCode(err)));
  }, [spreadsheetId]);
  useEffect(reload, [reload]);
  return { people, failed, reload };
}

async function sendLink(text: string, onCopied: () => void): Promise<void> {
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    onCopied();
  } catch {
    // share sheet closed
  }
}

/** Share with someone new: their Google email and what they may do. */
export function SharePersonSheet({ spreadsheetId, onDone, onClose }: { spreadsheetId: string; onDone: () => void; onClose: () => void }) {
  const { t, error } = useI18n();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("writer");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sharedWith, setSharedWith] = useState<string | null>(null);
  const valid = EMAIL.test(email.trim());
  const link = familyLink(spreadsheetId);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!valid) return;
    setBusy(true);
    try {
      await sharePerson(spreadsheetId, email.trim(), role, t.people.emailMessage(link));
      setSharedWith(email.trim());
      onDone();
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  if (sharedWith) {
    return (
      <Sheet open onClose={onClose} title={t.people.sharedTitle} subtitle={sharedWith}>
        <p className={styles.muted}>{t.people.sharedText}</p>
        <div className={styles.sheetActions}>
          <Button variant="primary" block icon={<FiShare2 />} onClick={() => sendLink(t.people.linkText(link, sharedWith), () => toast(t.people.linkCopied))}>
            {t.people.sendLink}
          </Button>
          <Button block onClick={onClose}>{t.people.done}</Button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open busy={busy} onClose={onClose} title={t.people.add}
      footer={<Button variant="primary" block type="submit" form="share-form" disabled={busy}>{busy ? t.common.saving : t.people.share}</Button>}>
      <form id="share-form" onSubmit={submit} noValidate>
        <TextField label={t.people.email} value={email} onChange={setEmail} type="email" inputMode="email" autoComplete="email" autoCapitalize="none"
          spellCheck={false} autoFocus hint={t.people.emailHint} error={tried && !valid ? t.people.emailError : undefined} />
        <div className={styles.field}>
          <span className={styles.label}>{t.people.access}</span>
          <Segmented label={t.people.access} value={role} onChange={setRole}
            options={[{ value: "writer", label: t.people.canEdit }, { value: "reader", label: t.people.canView }]} />
          <p className={styles.roleHint} key={role}>{role === "writer" ? t.account.roleText.Editor : t.account.roleText.Viewer}</p>
        </div>
      </form>
    </Sheet>
  );
}

/** Someone the Sheet is shared with: change what they may do, send the link, or remove them. */
export function PersonSheet({ spreadsheetId, person, onDone, onClose }: { spreadsheetId: string; person: Person; onDone: () => void; onClose: () => void }) {
  const { t, error } = useI18n();
  const toast = useToast();
  const ask = useConfirm();
  const [busy, setBusy] = useState(false);
  const role: ShareRole = person.role === "writer" ? "writer" : "reader";

  const act = async (work: () => Promise<void>, message: string) => {
    setBusy(true);
    try {
      await work();
      toast(message);
      onDone();
      onClose();
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await ask({ title: t.people.removeTitle, message: t.people.removeMessage(person.name), confirmLabel: t.people.remove, danger: true }))) return;
    await act(() => removePerson(spreadsheetId, person.permissionId), t.people.removed);
  };

  return (
    <Sheet open busy={busy} onClose={onClose} title={person.name} subtitle={person.email}>
      <div className={styles.field}>
        <span className={styles.label}>{t.people.access}</span>
        <Segmented label={t.people.access} value={role}
          onChange={(next) => next !== role && act(() => changePersonRole(spreadsheetId, person.permissionId, next), t.people.saved)}
          options={[{ value: "writer", label: t.people.canEdit }, { value: "reader", label: t.people.canView }]} />
      </div>
      <div className={styles.sheetActions}>
        <Button block icon={<FiShare2 />} onClick={() => sendLink(t.people.linkText(familyLink(spreadsheetId), person.email), () => toast(t.people.linkCopied))}>
          {t.people.sendLink}
        </Button>
        <Button block variant="danger" icon={<FiUserMinus />} onClick={remove} disabled={busy}>{t.people.remove}</Button>
      </div>
    </Sheet>
  );
}
