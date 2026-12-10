/* Google sign-ins last an hour. Usually the next tap renews it by itself (src/api/google.ts,
 * setUpQuietRenewal); when that can't work, a call that needs one asks to continue: a small
 * Google window opens and closes by itself, and the waiting save goes on, so nothing typed
 * is lost. If the window is blocked, "Sign in again" goes to Google and back instead. */
import { useState } from "react";
import { cancelReauth, getAccount, reauthInPopup, signInWithRedirect, useReauthNeeded } from "../api/google";
import { useI18n } from "../i18n/language";
import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";
import styles from "./update.module.css";

export function ReauthPrompt() {
  const { t } = useI18n();
  const needed = useReauthNeeded();
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!needed) return null;
  const email = getAccount()?.email;

  const go = async () => {
    setBusy(true);
    const ok = await reauthInPopup();
    setBusy(false);
    setBlocked(!ok);
  };

  return (
    <Sheet open size="dialog" title={t.reauth.title} onClose={() => { setBlocked(false); cancelReauth(); }}>
      <h2 className={styles.title}>{t.reauth.title}</h2>
      <p className={styles.meta}>{t.reauth.text}</p>
      {blocked && <p className={styles.meta} role="alert">{t.reauth.blocked}</p>}
      <div className={styles.actions}>
        <Button variant="primary" block loading={busy} onClick={go}>{email ? t.reauth.continueAs(email) : t.reauth.continue}</Button>
        {blocked ? (
          <Button block onClick={() => signInWithRedirect()}>{t.reauth.redirect}</Button>
        ) : (
          <Button block onClick={() => cancelReauth()}>{t.reauth.notNow}</Button>
        )}
      </div>
    </Sheet>
  );
}
