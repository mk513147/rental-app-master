/* Full-screen steps before the app, after signing in (the welcome page is Welcome.tsx):
 * open the account's RentBook Sheet (found in Drive, made when there is none, or the one a
 * family member shared), then the PIN when one is turned on. One Google account has one
 * RentBook. */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { FiArrowRight, FiFilePlus, FiLock, FiUsers } from "react-icons/fi";
import { callApi, errorCode } from "../api/client";
import { lastSheetFor, setConnection } from "../api/connection";
import { findRentBook, markRentBook, pickSpreadsheet, whoAmI } from "../api/drive";
import { setAccount, signOut, useAccount } from "../api/google";
import { createSpreadsheet } from "../api/sheetsBackend";
import { clearCachedData } from "../data/cache";
import { useI18n } from "../i18n/language";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { LanguageSwitch } from "../ui/LanguageSwitch";
import { APP_NAME } from "./brand";
import styles from "./gate.module.css";
import { choosePin, forgetPin, isValidPin, PIN_LENGTH, unlockWithPin } from "./pinLock";
import { href } from "./router";

function Gate({ title, text, children }: { title: string; text: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.gate}>
      <div className={styles.glow} aria-hidden />
      <div className={styles.card}>
        <div className={styles.top}>
          <img className={styles.logo} src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={52} height={52} />
          <LanguageSwitch compact />
        </div>
        <p className={styles.brand}>{APP_NAME}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.text}>{text}</p>
        {children}
      </div>
    </div>
  );
}

/** Signed in, but the app doesn't know who yet: asks Google, then reopens this account's
 * last Sheet on this device, if any. */
export function AccountLoader({ sharedId }: { sharedId: string | null }) {
  const { t, error } = useI18n();
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    whoAmI()
      .then((account) => {
        if (cancelled) return;
        setAccount(account);
        const last = lastSheetFor(account.email);
        if (last && (!sharedId || sharedId === last.spreadsheetId)) {
          setConnection(last, { email: account.email });
          // Sheets opened before 2.7 get the tag, so the account's other devices find this one.
          markRentBook(last.spreadsheetId).catch(() => undefined);
        }
      })
      .catch((err: unknown) => !cancelled && setProblem(error(errorCode(err))));
    return () => {
      cancelled = true;
    };
  }, [attempt, sharedId, error]);

  return (
    <Gate title={problem ? t.common.loadErrorTitle : t.gate.loadingAccount} text={problem ?? ""}>
      {problem && (
        <>
          <Button variant="primary" block onClick={() => { setProblem(null); setAttempt((n) => n + 1); }}>{t.common.retry}</Button>
          <button type="button" className={styles.link} onClick={signOutThisDevice}>{t.gate.useOtherAccount}</button>
        </>
      )}
    </Gate>
  );
}

/** Opens the account's RentBook: looks for it in Drive and opens it, or offers to start one
 * when there is none. With `sharedId` (a family member's link) it opens that shared one. */
export function ChooseSheetScreen({ sharedId }: { sharedId: string | null }) {
  const { t, error } = useI18n();
  const account = useAccount();
  const [looking, setLooking] = useState(!sharedId);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<"create" | "open" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [lookupFailed, setLookupFailed] = useState<string | null>(null);
  const email = account?.email;

  const connect = (spreadsheetId: string, title: string) => {
    if (!email) return;
    setConnection({ spreadsheetId, title }, { email });
    if (location.pathname.endsWith("/open")) history.replaceState(null, "", href({ name: "home" }));
  };

  useEffect(() => {
    if (sharedId || !email) return;
    let cancelled = false;
    setLooking(true);
    setLookupFailed(null);
    findRentBook()
      .then((found) => {
        if (cancelled) return;
        if (found) setConnection({ spreadsheetId: found.id, title: found.name }, { email });
        else setLooking(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLookupFailed(error(errorCode(err)));
        setLooking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sharedId, email, attempt, error]);

  if (!account) return null;

  if (looking) return <Gate title={t.gate.findingSheet} text={t.gate.signedInAs(account.email)}>{null}</Gate>;

  // Couldn't look in Drive: try again rather than make a second RentBook.
  if (lookupFailed) {
    return (
      <Gate title={t.common.loadErrorTitle} text={lookupFailed}>
        <Button variant="primary" block onClick={() => setAttempt((n) => n + 1)}>{t.common.retry}</Button>
        <button type="button" className={styles.link} onClick={signOutThisDevice}>{t.gate.useOtherAccount}</button>
      </Gate>
    );
  }

  const create = async () => {
    setBusy("create");
    setProblem(null);
    try {
      // Looked once more, so two taps or two devices never make two RentBooks.
      const existing = await findRentBook();
      if (existing) return connect(existing.id, existing.name);
      const title = t.gate.sheetName(account.name);
      const id = await createSpreadsheet(title);
      await markRentBook(id).catch(() => undefined);
      // The owner's name goes on bills and on the tenant form.
      await callApi({ spreadsheetId: id, title }, { action: "saveProfile", profile: { ownerName: account.name } }).catch(() => undefined);
      connect(id, title);
    } catch (err) {
      setProblem(error(errorCode(err)));
      setBusy(null);
    }
  };

  /** A family member's shared Sheet: Google's picker, showing only that file, gives the app
   * access to it. */
  const openShared = async (fileId: string) => {
    setBusy("open");
    setProblem(null);
    try {
      const picked = await pickSpreadsheet(t.gate.pickerTitle, fileId);
      if (picked) {
        markRentBook(picked.id).catch(() => undefined); // so this account's other devices find it
        connect(picked.id, picked.name);
      }
      else setBusy(null);
    } catch (err) {
      setProblem(error(errorCode(err)));
      setBusy(null);
    }
  };

  return (
    <Gate title={sharedId ? t.gate.sharedTitle : t.gate.whereTitle} text={t.gate.signedInAs(account.email)}>
      {problem && <p className={styles.error} role="alert">{problem}</p>}
      <div className={styles.choices}>
        {sharedId ? (
          <Choice icon={<FiUsers />} title={t.gate.openShared} text={t.gate.openSharedText} busy={busy === "open"} disabled={Boolean(busy)} onClick={() => openShared(sharedId)} primary />
        ) : (
          <Choice icon={<FiFilePlus />} title={t.gate.createNew} text={t.gate.createNewText} busy={busy === "create"} disabled={Boolean(busy)} onClick={create} primary />
        )}
      </div>
      {!sharedId && <p className={styles.note}>{t.gate.familyHint}</p>}
      <button type="button" className={styles.link} onClick={signOutThisDevice}>{t.gate.useOtherAccount}</button>
    </Gate>
  );
}

function Choice({ icon, title, text, busy, disabled, primary, onClick }: {
  icon: ReactNode; title: string; text: string; busy: boolean; disabled: boolean; primary?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" className={primary ? `${styles.choice} ${styles.choicePrimary}` : styles.choice} onClick={onClick} disabled={disabled}>
      <span className={styles.choiceIcon} aria-hidden>{busy ? <span className={styles.spinner} /> : icon}</span>
      <span className={styles.choiceText}>
        <span className={styles.choiceTitle}>{title}</span>
        <span className={styles.choiceSub}>{text}</span>
      </span>
      <FiArrowRight className={styles.choiceArrow} aria-hidden />
    </button>
  );
}

/** Signs out of Google on this device and forgets the Sheet, the cached data and the PIN.
 * The data itself stays in the Google Sheet. */
export function signOutThisDevice(): void {
  forgetPin();
  clearCachedData();
  setConnection(null);
  signOut();
}

/** Lock screen, shown only when a PIN has been turned on in Settings. */
export function PinScreen() {
  const { t } = useI18n();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (!isValidPin(pin)) return setError(t.gate.pinDigits(PIN_LENGTH));
    setBusy(true);
    try {
      if (!(await unlockWithPin(pin))) {
        setPin("");
        setError(t.gate.wrongPin);
        setShake((n) => n + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Gate title={t.gate.enterTitle} text={t.gate.enterText}>
      <form onSubmit={submit} noValidate className={styles.form}>
        <div key={shake} className={shake ? styles.shake : undefined}>
          <TextField label={t.gate.pinLabel} value={pin} onChange={(v) => setPin(v.replace(/\D/g, ""))} autoFocus error={error} className={styles.pin}
            end={<FiLock className={styles.fieldIcon} aria-hidden />} {...PIN_INPUT} />
        </div>
        <Button type="submit" variant="primary" block disabled={busy} className={styles.submit}>{t.gate.unlock}</Button>
      </form>
      <button type="button" className={styles.link} onClick={signOutThisDevice}>{t.gate.forgotPin}</button>
    </Gate>
  );
}

const PIN_INPUT = { type: "password", inputMode: "numeric", maxLength: PIN_LENGTH, autoComplete: "off", pattern: "[0-9]*" } as const;

/** Choose a PIN (used from Settings). Calls onDone once it is saved. */
export function ChoosePinForm({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (!isValidPin(pin)) return setError(t.gate.pinDigits(PIN_LENGTH));
    if (pin !== confirm) return setError(t.gate.pinMismatch);
    setBusy(true);
    try {
      await choosePin(pin);
      onDone();
    } finally {
      setBusy(false);
    }
  };

  const digitsOnly = (set: (v: string) => void) => (v: string) => set(v.replace(/\D/g, ""));
  return (
    <form onSubmit={submit} noValidate>
      <TextField label={t.gate.pinLabel} value={pin} onChange={digitsOnly(setPin)} autoFocus {...PIN_INPUT} />
      <TextField label={t.gate.pinAgain} value={confirm} onChange={digitsOnly(setConfirm)} error={error} {...PIN_INPUT} />
      <Button type="submit" variant="primary" block disabled={busy}>{t.gate.savePin}</Button>
    </form>
  );
}
