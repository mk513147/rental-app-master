/* Offers to install the app: a button where the browser allows it, Share → Add to Home
 * Screen steps on iPhone. `dismissible` adds "Not now" (used on Home). */
import { useState } from "react";
import { FiDownload, FiX } from "react-icons/fi";
import { APP_NAME } from "../../app/brand";
import { dismissInstall, isInstallDismissed, promptInstall, useInstallState } from "../../app/install";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import styles from "./installCard.module.css";

export function InstallCard({ dismissible }: { dismissible?: boolean }) {
  const { t } = useI18n();
  const state = useInstallState();
  const [hidden, setHidden] = useState(() => dismissible && isInstallDismissed());

  if (hidden || state === "unavailable" || (dismissible && state === "installed")) return null;

  return (
    <section className={styles.card}>
      <img className={styles.logo} src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={48} height={48} />
      <div className={styles.text}>
        <p className={styles.title}>{state === "installed" ? t.install.installed : t.install.title(APP_NAME)}</p>
        <p className={styles.sub}>{state === "ios" ? t.install.iosSteps : state === "installed" ? t.install.installedText : t.install.text}</p>
      </div>
      {state === "available" && (
        <Button size="sm" variant="primary" icon={<FiDownload />} onClick={() => void promptInstall()}>{t.install.button}</Button>
      )}
      {dismissible && (
        <button type="button" className={styles.close} aria-label={t.install.notNow}
          onClick={() => { dismissInstall(); setHidden(true); }}><FiX /></button>
      )}
    </section>
  );
}
