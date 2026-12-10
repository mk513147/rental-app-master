/* "Send bill": the bill as a picture (with a UPI QR code to pay) and as a WhatsApp text.
 * The picture goes through the phone's share sheet (pick WhatsApp, then the tenant); where
 * sharing pictures isn't possible (most computers) it is saved to send by hand.
 * "Send to <tenant> on WhatsApp" opens that tenant's own chat straight away. A wa.me link
 * can't carry a picture, so the picture is first copied (to paste in the chat) or, where
 * copying pictures isn't possible, saved (to attach). */
import { useEffect, useMemo, useState } from "react";
import { FiDownload, FiImage, FiMessageSquare } from "react-icons/fi";
import { currentMonth } from "../../data/months";
import { roomView } from "../../data/selectors";
import { useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { whatsappHref } from "../../lib/contact";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import { Button } from "../../ui/Button";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import { billImage } from "./billImage";
import { billShare, billText } from "./billShare";
import styles from "./bills.module.css";

export function BillShareSheet({ roomId, billId, onClose }: { roomId: string; billId: string; onClose: () => void }) {
  const i18n = useI18n();
  const { t } = i18n;
  const toast = useToast();
  const { state } = useStore();
  const data = state.status === "ready" ? state.data : null;
  const view = data ? roomView(data, roomId, currentMonth()) : null;
  const bill = view?.active?.bills.find((b) => b.BillId === billId);
  const share = useMemo(
    () => (data && view?.active && bill ? billShare(bill, view.active.stay, view.active.bills, view.active.tenants, data.profile, view.room.Room, i18n) : null),
    // i18n is a new object each render; only its language matters here.
    [data, view?.active, view?.room.Room, bill, i18n.language],
  );
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const phone = view?.active?.tenants.find((p) => p.Phone)?.Phone;
  // Everyone on this bill with a phone WhatsApp can use, each with their own chat button.
  const recipients = (view?.active?.tenants ?? []).filter((p) => p.Phone && whatsappHref(p.Phone, ""));

  useEffect(() => {
    if (!share) return;
    let url = "";
    let cancelled = false;
    billImage(share, i18n).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setImage({ blob, url });
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [share]);

  if (!share || !view) return null;
  const text = billText(share, i18n);
  const fileName = `${share.room}-${share.month}.png`.replace(/[^\w.\-]+/g, "-");

  const sendPicture = async () => {
    if (!image) return;
    const file = new File([image.blob], fileName, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: t.billShare.shareCaption(share.room, share.month) });
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return; // share sheet closed
    }
    download();
    toast(t.billShare.saved);
  };

  const download = () => {
    if (!image) return;
    const a = document.createElement("a");
    a.href = image.url;
    a.download = fileName;
    a.click();
  };

  /** Copies the picture for pasting; false where the browser can't copy pictures. */
  const copyPicture = async () => {
    if (!image || typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": image.blob })]);
      return true;
    } catch {
      return false;
    }
  };

  const sendToTenant = async (tenantPhone: string) => {
    if (!image) return;
    const href = whatsappHref(tenantPhone, t.billShare.shareCaption(share.room, share.month));
    if (!href) return;
    const copied = await copyPicture();
    if (!copied) download();
    window.open(href, "_blank", "noopener");
    toast(copied ? t.billShare.pasteInChat : t.billShare.attachInChat);
  };

  const textHref = (phone && whatsappHref(phone, text)) || `https://wa.me/?text=${encodeURIComponent(text)}`;

  return (
    <Sheet open onClose={onClose} size="full" title={t.billShare.title} subtitle={`${share.room} · ${share.month}`}
      footer={
        <>
          <a className={styles.textButton} href={textHref} target="_blank" rel="noreferrer"><FiMessageSquare aria-hidden /> {t.billShare.sendText}</a>
          <Button variant="primary" icon={<FiImage />} disabled={!image} onClick={sendPicture} className={styles.saveButton}>{t.billShare.sendPicture}</Button>
        </>
      }>
      <div className={styles.billPreview}>
        {image ? <img src={image.url} alt={t.billShare.previewAlt(share.room, share.month)} /> : <div className={styles.billPreviewLoading}>{t.billShare.making}</div>}
      </div>
      {!share.upiId && <p className={styles.hintWarn}>{t.billShare.noUpi}</p>}
      {recipients.map((p) => (
        <button key={p.Phone} type="button" className={styles.whatsappButton} disabled={!image} onClick={() => sendToTenant(p.Phone)}>
          <WhatsAppIcon /> {t.billShare.sendToTenant(p.Name || share.room)}
        </button>
      ))}
      {image && (
        <button type="button" className={styles.disclosure} onClick={download}><FiDownload aria-hidden /> {t.billShare.download}</button>
      )}
    </Sheet>
  );
}
