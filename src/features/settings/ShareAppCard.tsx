/* Share the app itself: the phone's share sheet (WhatsApp etc.), copy the link, or a QR
 * code for someone sitting nearby. The link opens the welcome page, not your Sheet. */
import { useState } from "react";
import { FiCopy, FiShare2 } from "react-icons/fi";
import { MdQrCode2 } from "react-icons/md";
import { APP_NAME } from "../../app/brand";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { QrCode } from "../../ui/QrCode";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import styles from "./settings.module.css";

/** The app's public address, e.g. https://mk513147.github.io/rental-app-master/ */
export function appLink(): string {
  return new URL(import.meta.env.BASE_URL, location.origin).href;
}

export function ShareAppCard() {
  const { t } = useI18n();
  const toast = useToast();
  const [showQr, setShowQr] = useState(false);
  const link = appLink();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast(t.shareApp.copied);
    } catch {
      setShowQr(true); // no clipboard access: the sheet shows the link to copy by hand
    }
  };

  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: APP_NAME, text: t.shareApp.message(APP_NAME), url: link });
    } catch {
      // share sheet closed
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.heading}>{t.shareApp.title(APP_NAME)}</h2>
      </div>
      <p className={styles.muted}>{t.shareApp.text}</p>
      <div className={styles.actions}>
        <Button variant="primary" icon={<FiShare2 />} onClick={() => void share()}>{t.shareApp.share}</Button>
        <Button icon={<FiCopy />} onClick={() => void copy()}>{t.shareApp.copy}</Button>
        <Button icon={<MdQrCode2 />} onClick={() => setShowQr(true)}>{t.shareApp.qr}</Button>
      </div>
      <Sheet open={showQr} onClose={() => setShowQr(false)} title={t.shareApp.qrTitle} subtitle={t.shareApp.qrText}>
        <div className={styles.shareQr}>
          <QrCode value={link} label={t.shareApp.qrTitle} />
          <p className={styles.shareLink}>{link}</p>
        </div>
      </Sheet>
    </section>
  );
}
