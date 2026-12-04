/* Full-screen steps before the app: log in (username + password, or the owner's access
 * key), then the PIN when one is turned on. */
import { useState, type FormEvent, type ReactNode } from "react";
import { FiArrowRight, FiEye, FiEyeOff, FiKey, FiLock, FiUser } from "react-icons/fi";
import { callApi, endSession, errorCode, login } from "../api/client";
import { BUILT_IN_API_URL, connectionFromHash, getConnection, isValidApiUrl, isValidKey, setConnection } from "../api/connection";
import { useI18n } from "../i18n/language";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { LanguageSwitch } from "../ui/LanguageSwitch";
import { APP_NAME } from "./brand";
import styles from "./gate.module.css";
import { choosePin, forgetPin, isValidPin, PIN_LENGTH, unlockWithPin } from "./pinLock";

function Gate({ title, text, children }: { title: string; text: string; children: ReactNode }) {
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

export function PasswordField({ label, value, onChange, error, autoFocus, autoComplete = "current-password" }: {
  label: string; value: string; onChange: (v: string) => void; error?: string; autoFocus?: boolean; autoComplete?: string;
}) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <TextField label={label} value={value} onChange={onChange} error={error} autoFocus={autoFocus} type={visible ? "text" : "password"}
      autoComplete={autoComplete} autoCapitalize="none" spellCheck={false}
      end={
        <button type="button" className={styles.eye} onClick={() => setVisible((v) => !v)} aria-label={visible ? t.gate.hidePassword : t.gate.showPassword}>
          {visible ? <FiEyeOff /> : <FiEye />}
        </button>
      } />
  );
}

export function LoginScreen() {
  const { t, error: errorText } = useI18n();
  const fromLink = connectionFromHash(location.hash);
  // The live app knows its Sheet; only dev (or a link with a URL) asks for it.
  const askUrl = !BUILT_IN_API_URL || Boolean(fromLink.url);
  const [mode, setMode] = useState<"login" | "key">(fromLink.key ? "key" : "login");
  const [url, setUrl] = useState(fromLink.url ?? BUILT_IN_API_URL ?? "");
  const [username, setUsername] = useState(fromLink.username ?? "");
  const [password, setPassword] = useState("");
  const [key, setKey] = useState(fromLink.key ?? "");
  const [error, setError] = useState<string>();
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const urlError = tried && !isValidApiUrl(url) ? t.gate.urlError : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError(undefined);
    if (!isValidApiUrl(url)) return;
    if (mode === "login" && (!username.trim() || !password)) return setError(t.gate.fillBoth);
    if (mode === "key" && !isValidKey(key)) return setError(t.gate.keyError);
    setBusy(true);
    try {
      const cleanUrl = url.trim();
      if (mode === "login") {
        const reply = await login(cleanUrl, username.trim().toLowerCase(), password);
        history.replaceState(null, "", import.meta.env.BASE_URL);
        setConnection({ url: cleanUrl, token: reply.token }, reply);
      } else {
        const connection = { url: cleanUrl, key: key.trim() };
        const reply = await callApi(connection, { action: "load" });
        history.replaceState(null, "", import.meta.env.BASE_URL);
        setConnection(connection, reply);
      }
    } catch (err) {
      setError(errorText(errorCode(err)));
      setPassword("");
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode((m) => (m === "login" ? "key" : "login"));
    setError(undefined);
    setTried(false);
  };

  return (
    <Gate title={mode === "login" ? t.gate.loginTitle : t.gate.keyTitle} text={mode === "login" ? t.gate.loginText : t.gate.keyOnlyText}>
      <form onSubmit={submit} noValidate className={styles.form} key={mode}>
        {askUrl && (
          <TextField label={t.gate.urlLabel} value={url} onChange={setUrl} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoComplete="off" error={urlError} />
        )}
        {mode === "login" ? (
          <>
            <TextField label={t.gate.username} value={username} onChange={setUsername} autoComplete="username" autoCapitalize="none" spellCheck={false}
              autoFocus={!username} end={<FiUser className={styles.fieldIcon} aria-hidden />} />
            <PasswordField label={t.gate.password} value={password} onChange={setPassword} autoFocus={Boolean(username)} />
          </>
        ) : (
          <TextField label={t.gate.keyLabel} value={key} onChange={setKey} type="password" autoComplete="off" autoFocus
            end={<FiKey className={styles.fieldIcon} aria-hidden />} />
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <Button type="submit" variant="primary" block disabled={busy} className={styles.submit} icon={busy ? <span className={styles.spinner} aria-hidden /> : undefined}>
          {busy ? t.gate.loggingIn : <>{mode === "login" ? t.gate.logIn : t.gate.connect} <FiArrowRight aria-hidden /></>}
        </Button>
      </form>
      <button type="button" className={styles.link} onClick={switchMode}>{mode === "login" ? t.gate.useKey : t.gate.useLogin}</button>
    </Gate>
  );
}

/** Ends this device's login (tells the Sheet when it can) and returns to the login screen. */
export function logOutThisDevice(): void {
  const connection = getConnection();
  forgetPin();
  setConnection(null);
  if (connection?.token) endSession(connection, { action: "logout" }).catch(() => undefined);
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
      <button type="button" className={styles.link} onClick={logOutThisDevice}>{t.gate.forgotPin}</button>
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
