/* Owner: "Tenant form" for a room. A link and QR code the tenant opens on their own phone
 * to fill in their details; the filled form comes back to the owner's WhatsApp, locked.
 * The first time, it asks for the owner's WhatsApp number and makes the RentBook's key pair
 * (the secret half stays in the owner's Sheet). */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FiCheck, FiCopy, FiShare2 } from "react-icons/fi";
import { errorCode } from "../../api/client";
import { useStore } from "../../data/store";
import type { Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { whatsappHref, whatsappNumber } from "../../lib/contact";
import { makeInviteKeys } from "../../lib/sealed";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/Field";
import { QrCode } from "../../ui/QrCode";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import { useSave } from "../common/useSave";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import styles from "./invite.module.css";
import { inviteLink } from "./inviteLinks";

export function InviteSheet({ room, tenantPhone, onClose }: { room: Room; tenantPhone?: string; onClose: () => void }) {
  const { t, error } = useI18n();
  const { state, run, me } = useStore();
  const toast = useToast();
  const { save, busy } = useSave();
  const profile = state.status === "ready" ? state.data.profile : null;
  const [phone, setPhone] = useState(profile?.ownerPhone ?? "");
  const [tried, setTried] = useState(false);
  const [makingKey, setMakingKey] = useState(false);
  const triedKey = useRef(false);
  const [copied, setCopied] = useState(false);
  const needsPhone = !profile?.ownerPhone;

  // A RentBook gets its key pair the first time a form is sent.
  useEffect(() => {
    if (!profile || needsPhone || profile.inviteKey || triedKey.current) return;
    triedKey.current = true;
    setMakingKey(true);
    makeInviteKeys()
      .then((keys) => run({ action: "setInviteKeys", ...keys }))
      .catch((err: unknown) => toast(error(errorCode(err)), { tone: "error" }))
      .finally(() => setMakingKey(false));
  }, [profile, needsPhone, run, toast, error]);

  const savePhone = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!whatsappNumber(phone)) return;
    await save({ action: "saveProfile", profile: { ownerPhone: phone.trim(), ...(profile?.ownerName ? {} : { ownerName: me?.Name ?? "" }) } }, t.profile.saved);
  };

  const link = profile?.inviteKey && !needsPhone
    ? inviteLink({ key: profile.inviteKey, roomId: room.RoomId, room: room.Room, property: profile.propertyName, owner: profile.ownerName || me?.Name || "", phone: profile.ownerPhone })
    : null;
  const message = link ? t.invite.shareText(room.Room, link) : "";
  const direct = link && tenantPhone ? whatsappHref(tenantPhone, message) : null;

  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ text: message });
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    } catch {
      // share sheet closed
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast(t.invite.copied);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <Sheet open busy={busy} onClose={onClose} size="full" title={t.invite.title} subtitle={room.Room}>
      <p className={styles.text}>{t.invite.text}</p>
      {needsPhone ? (
        <form onSubmit={savePhone} noValidate style={{ marginTop: 16 }}>
          <p className={styles.hint}>{t.invite.needPhone}</p>
          <TextField label={t.profile.ownerPhone} value={phone} onChange={setPhone} inputMode="tel" type="tel" autoComplete="tel" autoFocus
            error={tried && !whatsappNumber(phone) ? t.profile.phoneError : undefined} />
          <Button type="submit" variant="primary" block loading={busy}>{t.invite.saveAndContinue}</Button>
        </form>
      ) : !link ? (
        <p className={styles.hint} style={{ marginTop: 18 }}>{makingKey ? t.invite.preparing : t.invite.keyFailed}</p>
      ) : (
        <>
          <div className={styles.qrWrap}>
            <QrCode value={link} label={t.invite.qrLabel(room.Room)} />
            <p className={styles.qrHint}>{t.invite.scan}</p>
          </div>
          {direct && (
            <a className={styles.whatsappButton} href={direct} target="_blank" rel="noreferrer"><WhatsAppIcon /> {t.invite.sendToTenant}</a>
          )}
          <div className={styles.actions}>
            <Button icon={<FiShare2 />} onClick={share}>{t.invite.share}</Button>
            <Button icon={copied ? <FiCheck /> : <FiCopy />} onClick={copy}>{t.invite.copy}</Button>
          </div>
          <p className={styles.hint}>{t.invite.whereItGoes(profile!.ownerPhone)}</p>
        </>
      )}
    </Sheet>
  );
}
