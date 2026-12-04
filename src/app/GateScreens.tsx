/* Full-screen steps before the app: connect to the Sheet, then choose or enter the PIN. */
import { useState, type FormEvent, type ReactNode } from "react";
import { FiDatabase, FiLock } from "react-icons/fi";
import { BUILT_IN_API_URL, connectionFromHash, isValidApiUrl, isValidKey, setConnection } from "../api/connection";
import { useI18n } from "../i18n/language";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { LanguageSwitch } from "../ui/LanguageSwitch";
import { APP_NAME } from "./brand";
import styles from "./gate.module.css";
import { choosePin, forgetPin, isValidPin, PIN_LENGTH, unlockWithPin } from "./pinLock";

function Gate({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return (
    <div className={styles.gate}>
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.icon} aria-hidden>{icon}</div>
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

export function ConnectScreen() {
  const { t } = useI18n();
  const fromLink = connectionFromHash(location.hash);
  // The live app knows its Sheet; only dev (or a setup link) asks for the URL too.
  const askUrl = !BUILT_IN_API_URL || Boolean(fromLink.url);
  const [url, setUrl] = useState(fromLink.url ?? BUILT_IN_API_URL ?? "");
  const [key, setKey] = useState(fromLink.key ?? "");
  const [tried, setTried] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!isValidApiUrl(url) || !isValidKey(key)) return;
    history.replaceState(null, "", import.meta.env.BASE_URL);
    setConnection({ url, key });
  };

  return (
    <Gate icon={<FiDatabase />} title={t.gate.connectTitle} text={askUrl ? t.gate.connectText : t.gate.keyOnlyText}>
      <form onSubmit={submit} noValidate>
        {askUrl && (
          <TextField label={t.gate.urlLabel} value={url} onChange={setUrl} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoComplete="off"
            error={tried && !isValidApiUrl(url) ? t.gate.urlError : undefined} />
        )}
        <TextField label={t.gate.keyLabel} value={key} onChange={setKey} type="password" autoComplete="off"
          error={tried && !isValidKey(key) ? t.gate.keyError : undefined} />
        <Button type="submit" variant="primary" block>{t.gate.connect}</Button>
      </form>
    </Gate>
  );
}

/** Lock screen, shown only when a PIN has been turned on in Settings. */
export function PinScreen() {
  const { t } = useI18n();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (!isValidPin(pin)) return setError(t.gate.pinDigits(PIN_LENGTH));
    setBusy(true);
    try {
      if (!(await unlockWithPin(pin))) {
        setPin("");
        setError(t.gate.wrongPin);
      }
    } finally {
      setBusy(false);
    }
  };

  const forgot = () => {
    forgetPin();
    setConnection(null);
  };

  return (
    <Gate icon={<FiLock />} title={t.gate.enterTitle} text={t.gate.enterText}>
      <form onSubmit={submit} noValidate>
        <TextField label={t.gate.pinLabel} value={pin} onChange={(v) => setPin(v.replace(/\D/g, ""))} autoFocus error={error} {...PIN_INPUT} />
        <Button type="submit" variant="primary" block disabled={busy}>{t.gate.unlock}</Button>
      </form>
      <button type="button" className={styles.link} onClick={forgot}>{t.gate.forgotPin}</button>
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
