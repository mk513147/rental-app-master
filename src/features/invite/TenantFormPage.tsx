/* The form a tenant fills in on their own phone, from the link or QR code the owner sent.
 * No sign-in. When they send it, the details are locked on their phone with the owner's
 * key (src/lib/sealed.ts) and go to the owner as a WhatsApp link; nothing is stored on any
 * server, and only the owner's Sheet can open it. */
import { useState, type FormEvent, type ReactNode } from "react";
import { FiCheckCircle, FiChevronDown, FiChevronUp, FiCopy, FiLock, FiShield } from "react-icons/fi";
import type { NewTenant } from "../../api/actions";
import { APP_NAME } from "../../app/brand";
import type { TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { whatsappHref } from "../../lib/contact";
import { Button } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { TextField } from "../../ui/Field";
import { LanguageSwitch } from "../../ui/LanguageSwitch";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import { fieldInputProps } from "../tenants/TenantSheet";
import styles from "./invite.module.css";
import { filledFormLink, inviteFromHash } from "./inviteLinks";

const ABOUT: TenantField[] = ["Name", "Phone", "Phone 2", "Email", "Aadhaar", "Address", "City", "Purpose", "College"];
const GUARDIAN: TenantField[] = ["Guardian name", "Guardian relation", "Guardian phone", "Guardian address"];
const PARENTS: TenantField[] = ["Father name", "Father phone", "Father address", "Mother name", "Mother phone", "Mother address"];
const REQUIRED: TenantField[] = ["Name", "Phone"];

const digits = (s: string) => s.replace(/\D/g, "");

export function TenantFormPage() {
  const { t } = useI18n();
  const [invite] = useState(() => inviteFromHash(location.hash));
  const [form, setForm] = useState<Partial<Record<TenantField, string>>>({});
  const [showParents, setShowParents] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ whatsapp: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!invite) {
    return (
      <Page>
        <div className={styles.card}><EmptyState icon={<FiLock />} title={t.join.brokenTitle} message={t.join.brokenText} /></div>
      </Page>
    );
  }

  const value = (f: TenantField) => form[f] ?? "";
  const phoneOk = (f: TenantField) => !value(f).trim() || digits(value(f)).length >= 10;
  const errors: Partial<Record<TenantField, string>> = {};
  REQUIRED.forEach((f) => { if (!value(f).trim()) errors[f] = t.validation.required; });
  (["Phone", "Phone 2", "Guardian phone", "Father phone", "Mother phone"] as TenantField[]).forEach((f) => {
    if (!errors[f] && !phoneOk(f)) errors[f] = t.join.phoneError;
  });
  if (value("Aadhaar").trim() && digits(value("Aadhaar")).length !== 12) errors.Aadhaar = t.join.aadhaarError;
  const hasErrors = Object.keys(errors).length > 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (hasErrors || !agreed) return;
    setBusy(true);
    try {
      const tenant: NewTenant = { "Filled by": "Tenant" };
      [...ABOUT, ...GUARDIAN, ...PARENTS].forEach((f) => {
        const v = value(f).trim();
        if (v) tenant[f] = v;
      });
      const link = await filledFormLink(invite, tenant);
      const message = t.join.message(tenant.Name ?? "", invite.room, link);
      setSent({ whatsapp: whatsappHref(invite.phone, message) ?? `https://wa.me/?text=${encodeURIComponent(message)}`, link: message });
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(sent.link);
        setCopied(true);
      } catch {
        // clipboard blocked: the WhatsApp button still works
      }
    };
    return (
      <Page>
        <div className={styles.card + " " + styles.center}>
          <FiLock className={styles.bigIcon} aria-hidden />
          <h1 className={styles.title}>{t.join.readyTitle}</h1>
          <p className={styles.text}>{t.join.readyText(invite.owner || t.join.theOwner)}</p>
          <a className={styles.whatsappButton} href={sent.whatsapp} target="_blank" rel="noreferrer"><WhatsAppIcon /> {t.join.sendWhatsapp}</a>
          <div className={styles.actions}>
            <Button icon={copied ? <FiCheckCircle /> : <FiCopy />} onClick={copy}>{copied ? t.join.copied : t.join.copy}</Button>
          </div>
          <p className={styles.hint}>{t.join.afterSend}</p>
        </div>
      </Page>
    );
  }

  const field = (f: TenantField) => (
    <TextField key={f} label={f === "College" ? t.join.collegeLabel : t.tenant.fields[f]} value={value(f)} optional={!REQUIRED.includes(f)}
      onChange={(v) => setForm((s) => ({ ...s, [f]: v }))} error={tried ? errors[f] : undefined} autoComplete={autoComplete(f)} {...fieldInputProps(f)} />
  );

  return (
    <Page>
      <div className={styles.card}>
        <h1 className={styles.title}>{t.join.title(invite.room)}</h1>
        <p className={styles.text}>{t.join.intro(invite.owner || t.join.theOwner, invite.property)}</p>
        <Privacy owner={invite.owner || t.join.theOwner} />
      </div>
      <form className={styles.card} onSubmit={submit} noValidate>
        <h2 className={styles.section} style={{ marginTop: 0 }}>{t.join.aboutYou}</h2>
        {ABOUT.map(field)}
        <h2 className={styles.section}>{t.tenant.sectionGuardian}</h2>
        <p className={styles.sectionText}>{t.join.guardianText}</p>
        {GUARDIAN.map(field)}
        <button type="button" className={styles.disclosure} onClick={() => setShowParents((v) => !v)} aria-expanded={showParents}>
          {t.join.parents} {showParents ? <FiChevronUp aria-hidden /> : <FiChevronDown aria-hidden />}
        </button>
        {showParents && PARENTS.map(field)}
        <label className={styles.consent}>
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{t.join.consent(invite.owner || t.join.theOwner)}</span>
        </label>
        {tried && (hasErrors || !agreed) && <p className={styles.error} role="alert">{hasErrors ? t.join.fixErrors : t.join.needConsent}</p>}
        <Button type="submit" variant="primary" block loading={busy} icon={<FiLock />}>{busy ? t.join.locking : t.join.submit}</Button>
      </form>
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <div className={styles.top}>
          <span className={styles.brand}><img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" />{APP_NAME}</span>
          <LanguageSwitch compact />
        </div>
        {children}
        <p className={styles.foot}><a href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noreferrer">Privacy</a></p>
      </div>
    </div>
  );
}

/** The promise shown before anyone types anything. */
export function Privacy({ owner }: { owner: string }) {
  const { t } = useI18n();
  return (
    <div className={styles.privacy}>
      <FiShield className={styles.privacyIcon} aria-hidden />
      <div>
        <p className={styles.privacyTitle}>{t.join.privacyTitle}</p>
        <ul className={styles.privacyList}>
          <li>{t.join.privacyLocked}</li>
          <li>{t.join.privacyOnlyOwner(owner)}</li>
          <li>{t.join.privacyNoServer}</li>
        </ul>
      </div>
    </div>
  );
}

function autoComplete(f: TenantField): string {
  if (f === "Name") return "name";
  if (f === "Phone") return "tel";
  if (f === "Email") return "email";
  if (f === "Address") return "street-address";
  return "off";
}
