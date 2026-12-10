/* Full-screen steps before the app: sign in with Google, choose (or make) the RentBook
 * Sheet, then the PIN when one is turned on. */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { FiArrowRight, FiFilePlus, FiFolder, FiLock, FiUsers } from "react-icons/fi";
import { callApi, errorCode } from "../api/client";
import { lastSheetFor, setConnection } from "../api/connection";
import { pickSpreadsheet, whoAmI } from "../api/drive";
import { lastSignInResult, setAccount, signInWithRedirect, signOut, useAccount } from "../api/google";
import { createSpreadsheet } from "../api/sheetsBackend";
import { clearCachedData } from "../data/cache";
import { useI18n } from "../i18n/language";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { LanguageSwitch } from "../ui/LanguageSwitch";
import { APP_NAME } from "./brand";
import styles from "./gate.module.css";
import { demoAvailable, googleConfigured } from "./googleConfig";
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

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** First screen: what the app is, and "Sign in with Google". */
export function WelcomeScreen() {
  const { t } = useI18n();
  const [leaving, setLeaving] = useState(false);
  const result = lastSignInResult();
  const problem = result === "missingDrive" ? t.gate.missingDrive : result === "failed" ? t.gate.signInFailed : null;

  const openDemo = () => setConnection({ spreadsheetId: "demo", title: "Demo", demo: true });

  return (
    <Gate title={t.gate.welcomeTitle} text={t.gate.welcomeText}>
      <ul className={styles.features}>
        {t.gate.features.map((f) => <li key={f}>{f}</li>)}
      </ul>
      <p className={styles.googleUse}>{t.gate.googleUse}</p>
      {problem && <p className={styles.error} role="alert">{problem}</p>}
      {googleConfigured ? (
        <Button variant="primary" block className={styles.submit} disabled={leaving} icon={<GoogleLogo />}
          onClick={() => { setLeaving(true); signInWithRedirect({ chooseAccount: true }); }}>
          {leaving ? t.gate.signingIn : t.gate.signIn}
        </Button>
      ) : (
        <p className={styles.error}>{t.gate.notConfigured}</p>
      )}
      {demoAvailable && <button type="button" className={styles.link} onClick={openDemo}>{t.gate.demo}</button>}
      <p className={styles.fine}>{t.gate.privacyNote} <a href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noreferrer">{t.gate.privacyLink}</a></p>
    </Gate>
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
        if (last && (!sharedId || sharedId === last.spreadsheetId)) setConnection(last, { email: account.email });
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

/** Where the data lives: a new Sheet, one made before, or one a family member shared
 * (`sharedId`, from their link). */
export function ChooseSheetScreen({ sharedId }: { sharedId: string | null }) {
  const { t, error } = useI18n();
  const account = useAccount();
  const [busy, setBusy] = useState<"create" | "open" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  if (!account) return null;

  const connect = (spreadsheetId: string, title: string) => {
    setConnection({ spreadsheetId, title }, { email: account.email });
    if (location.pathname.endsWith("/open")) history.replaceState(null, "", href({ name: "home" }));
  };

  const create = async () => {
    setBusy("create");
    setProblem(null);
    try {
      const title = t.gate.sheetName(account.name);
      const id = await createSpreadsheet(title);
      // The owner's name goes on bills and on the tenant form.
      await callApi({ spreadsheetId: id, title }, { action: "saveProfile", profile: { ownerName: account.name } }).catch(() => undefined);
      connect(id, title);
    } catch (err) {
      setProblem(error(errorCode(err)));
      setBusy(null);
    }
  };

  const open = async (fileId?: string) => {
    setBusy("open");
    setProblem(null);
    try {
      const picked = await pickSpreadsheet(t.gate.pickerTitle, fileId);
      if (picked) connect(picked.id, picked.name);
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
        {sharedId && (
          <Choice icon={<FiUsers />} title={t.gate.openShared} text={t.gate.openSharedText} busy={busy === "open"} disabled={Boolean(busy)} onClick={() => open(sharedId)} primary />
        )}
        <Choice icon={<FiFilePlus />} title={t.gate.createNew} text={t.gate.createNewText} busy={busy === "create"} disabled={Boolean(busy)} onClick={create} primary={!sharedId} />
        <Choice icon={<FiFolder />} title={t.gate.openExisting} text={t.gate.openExistingText} busy={busy === "open" && !sharedId} disabled={Boolean(busy)} onClick={() => open()} />
      </div>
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
