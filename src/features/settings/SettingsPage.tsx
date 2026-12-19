/* Settings: your Google account and Sheet, People (owners: who else can open it), your
 * details for bills and tenant forms, appearance, language, PIN lock and the data. */
import { useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import {
  FiCheck, FiCopy, FiDownloadCloud, FiEdit2, FiExternalLink, FiLock, FiLogOut, FiMoon, FiRefreshCw, FiRepeat, FiSmartphone, FiSun, FiUnlock, FiUserPlus,
} from "react-icons/fi";
import { errorCode } from "../../api/client";
import { forgetSheet, useConnection } from "../../api/connection";
import { backupCopy, sheetUrl, type Person } from "../../api/drive";
import { useAccount } from "../../api/google";
import { APP_NAME } from "../../app/brand";
import { ChoosePinForm, signOutThisDevice } from "../../app/GateScreens";
import { forgetPin, lock, usePinState } from "../../app/pinLock";
import { applyUpdate, showWhatsNew, useUpdate } from "../../app/update";
import { ACCENTS, setAppearance, useAppearance, type ThemeMode } from "../../app/theme";
import { useCanEdit, useIsOwner, useStore } from "../../data/store";
import { EMPTY_PROFILE, type Me, type Profile } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { whatsappNumber } from "../../lib/contact";
import { cx } from "../../lib/cx";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { TextAreaField, TextField } from "../../ui/Field";
import { LanguageSwitch } from "../../ui/LanguageSwitch";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import { InstallCard } from "../common/InstallCard";
import { useSave } from "../common/useSave";
import { PersonSheet, SharePersonSheet, usePeople } from "./PeopleSheets";
import { ShareAppCard } from "./ShareAppCard";
import styles from "./settings.module.css";

export function SettingsPage() {
  const { t } = useI18n();
  const { me } = useStore();
  const isOwner = useIsOwner();

  const connection = useConnection();
  return (
    <div className={"stagger " + styles.stack}>
      <UpdateCard />
      {me && <AccountCard me={me} />}
      <ProfileCard />
      {isOwner && connection && !connection.demo && <PeopleCard spreadsheetId={connection.spreadsheetId} me={me} />}
      <AppearanceCard />
      <Card title={t.settings.language}><LanguageSwitch /></Card>
      <PinCard />
      <DataCard />
      <ShareAppCard />
      <InstallCard />
      <p className={styles.version}>
        {APP_NAME} v{__APP_VERSION__} · <button type="button" className={styles.versionLink} onClick={showWhatsNew}>{t.update.whatsNew}</button>
      </p>
    </div>
  );
}

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.heading}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Avatar({ name, size = "md", muted }: { name: string; size?: "md" | "lg"; muted?: boolean }) {
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  return <span className={cx(styles.avatar, size === "lg" && styles.avatarLg, muted && styles.avatarMuted)} aria-hidden>{letter}</span>;
}

function AccountCard({ me }: { me: Me }) {
  const { t } = useI18n();
  const ask = useConfirm();
  const account = useAccount();
  const connection = useConnection();

  const signOut = async () => {
    if (await ask({ title: t.account.logoutTitle, message: t.account.logoutMessage, confirmLabel: t.account.logout, danger: true })) signOutThisDevice();
  };
  const switchSheet = async () => {
    if (await ask({ title: t.account.switchTitle, message: t.account.switchMessage, confirmLabel: t.account.switchSheet })) forgetSheet(account?.email);
  };

  return (
    <section className={cx(styles.card, styles.account)}>
      <div className={styles.profile}>
        <Avatar name={me.Name || me.Email} size="lg" />
        <div className={styles.profileText}>
          <p className={styles.profileName}>{me.Name || me.Email}</p>
          <p className={styles.profileSub}>{me.Email}</p>
        </div>
        <span className={cx(styles.role, styles[`role${me.Role}`])}>{t.account.roles[me.Role]}</span>
      </div>
      <p className={styles.muted}>{t.account.roleText[me.Role]}</p>
      {connection && !connection.demo && (
        <a className={styles.sheetLink} href={sheetUrl(connection.spreadsheetId)} target="_blank" rel="noreferrer">
          <FiExternalLink aria-hidden /> {connection.title || t.account.openSheet}
        </a>
      )}
      <div className={styles.actions}>
        <Button icon={<FiRepeat />} onClick={switchSheet}>{t.account.switchSheet}</Button>
        <Button variant="danger" icon={<FiLogOut />} onClick={signOut}>{t.account.logout}</Button>
      </div>
    </section>
  );
}

/** The owner's details shown on bills (house name, UPI ID) and on the tenant form. */
function ProfileCard() {
  const { t } = useI18n();
  const { state } = useStore();
  const canEdit = useCanEdit();
  const [editing, setEditing] = useState(false);
  const profile = state.status === "ready" ? state.data.profile : EMPTY_PROFILE;
  const filled = [profile.propertyName, profile.ownerName, profile.ownerPhone, profile.upiId].some(Boolean);
  const rows: [string, string][] = [
    [t.profile.propertyName, profile.propertyName],
    [t.profile.ownerName, profile.ownerName],
    [t.profile.ownerPhone, profile.ownerPhone],
    [t.profile.upiId, profile.upiId],
    [t.profile.address, profile.address],
  ];
  return (
    <Card title={t.profile.title} aside={canEdit ? <Button size="sm" variant="ghost" icon={<FiEdit2 />} onClick={() => setEditing(true)}>{t.common.edit}</Button> : undefined}>
      {filled ? (
        <dl className={styles.profileList}>
          {rows.filter(([, v]) => v).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      ) : (
        <p className={styles.muted}>{t.profile.empty}</p>
      )}
      {editing && <ProfileSheet profile={profile} onClose={() => setEditing(false)} />}
    </Card>
  );
}

const UPI = /^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,64}$/;

function ProfileSheet({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [form, setForm] = useState(profile);
  const [tried, setTried] = useState(false);
  const set = (key: keyof Profile) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const errors = {
    ownerPhone: form.ownerPhone.trim() && !whatsappNumber(form.ownerPhone) ? t.profile.phoneError : undefined,
    upiId: form.upiId.trim() && !UPI.test(form.upiId.trim()) ? t.profile.upiError : undefined,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const { propertyName, ownerName, ownerPhone, upiId, address } = form;
    if (await save({ action: "saveProfile", profile: { propertyName, ownerName, ownerPhone, upiId: upiId.trim(), address } }, t.profile.saved)) onClose();
  };

  return (
    <Sheet open busy={busy} onClose={onClose} size="full" title={t.profile.title}
      footer={<Button variant="primary" block type="submit" form="profile-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="profile-form" onSubmit={submit} noValidate>
        <p className={styles.muted}>{t.profile.text}</p>
        <TextField label={t.profile.propertyName} value={form.propertyName} onChange={set("propertyName")} optional placeholder={t.profile.propertyHint} />
        <TextField label={t.profile.ownerName} value={form.ownerName} onChange={set("ownerName")} optional autoComplete="name" />
        <TextField label={t.profile.ownerPhone} value={form.ownerPhone} onChange={set("ownerPhone")} optional type="tel" inputMode="tel" autoComplete="tel"
          hint={t.profile.ownerPhoneHint} error={tried ? errors.ownerPhone : undefined} />
        <TextField label={t.profile.upiId} value={form.upiId} onChange={set("upiId")} optional autoCapitalize="none" spellCheck={false}
          hint={t.profile.upiHint} error={tried ? errors.upiId : undefined} />
        <TextAreaField label={t.profile.address} value={form.address} onChange={set("address")} optional />
      </form>
    </Sheet>
  );
}

function PeopleCard({ spreadsheetId, me }: { spreadsheetId: string; me: Me | null }) {
  const { t, error } = useI18n();
  const { people, failed, reload } = usePeople(spreadsheetId);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Person | null>(null);
  const roleLabel = (p: Person) => (p.role === "owner" ? t.account.roles.Owner : p.role === "writer" ? t.people.canEdit : t.people.canView);

  return (
    <Card title={t.people.title}
      aside={<Button size="sm" variant="ghost" icon={<FiUserPlus />} onClick={() => setAdding(true)}>{t.people.add}</Button>}>
      <p className={styles.muted}>{t.people.text}</p>
      {failed && <p className={styles.hint}>{error(failed)}</p>}
      {people && (
        <ul className={styles.people}>
          {people.map((person) => {
            const isMe = person.email.toLowerCase() === me?.Email.toLowerCase();
            const editable = person.role !== "owner" && !isMe;
            const content = (
              <>
                <Avatar name={person.name} />
                <span className={styles.personText}>
                  <span className={styles.personName}>{person.name}{isMe && <span className={styles.you}>{t.people.you}</span>}</span>
                  <span className={styles.personSub}>{person.email}</span>
                </span>
                <span className={cx(styles.role, styles[person.role === "owner" ? "roleOwner" : person.role === "writer" ? "roleEditor" : "roleViewer"])}>{roleLabel(person)}</span>
              </>
            );
            return (
              <li key={person.permissionId}>
                {editable ? <button type="button" className={styles.person} onClick={() => setOpen(person)}>{content}</button> : <div className={styles.person}>{content}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {people && people.length <= 1 && <p className={styles.hint}>{t.people.empty}</p>}
      {adding && <SharePersonSheet spreadsheetId={spreadsheetId} onDone={reload} onClose={() => setAdding(false)} />}
      {open && <PersonSheet spreadsheetId={spreadsheetId} person={open} onDone={reload} onClose={() => setOpen(null)} />}
    </Card>
  );
}

const MODE_ICONS: Record<ThemeMode, ReactNode> = { system: <FiSmartphone />, light: <FiSun />, dark: <FiMoon /> };

function AppearanceCard() {
  const { t } = useI18n();
  const { mode, accent } = useAppearance();
  return (
    <Card title={t.appearance.title}>
      <p className={styles.label}>{t.appearance.theme}</p>
      <div className={styles.modes} role="radiogroup" aria-label={t.appearance.theme}>
        {(["system", "light", "dark"] as ThemeMode[]).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={cx(styles.mode, mode === m && styles.modeOn)} onClick={() => setAppearance({ mode: m })}>
            <span className={cx(styles.modePreview, styles[`preview_${m}`])} aria-hidden>{MODE_ICONS[m]}</span>
            <span>{t.appearance.modes[m]}</span>
          </button>
        ))}
      </div>
      <p className={styles.label}>{t.appearance.accent}</p>
      <div className={styles.swatches} role="radiogroup" aria-label={t.appearance.accent}>
        {ACCENTS.map((a) => (
          <button key={a.id} type="button" role="radio" aria-checked={accent === a.id} aria-label={t.appearance.accents[a.id]} title={t.appearance.accents[a.id]}
            className={cx(styles.swatch, accent === a.id && styles.swatchOn)} style={{ "--swatch": a.color } as CSSProperties} onClick={() => setAppearance({ accent: a.id })}>
            {accent === a.id && <FiCheck aria-hidden />}
          </button>
        ))}
      </div>
    </Card>
  );
}

function PinCard() {
  const { t } = useI18n();
  const toast = useToast();
  const pin = usePinState();
  const [choosing, setChoosing] = useState(false);
  return (
    <Card title={t.settings.security} aside={<span className={cx(styles.status, pin !== "off" && styles.statusOn)}>{pin === "off" ? <FiUnlock aria-hidden /> : <FiLock aria-hidden />}</span>}>
      <p className={styles.muted}>{pin === "off" ? t.settings.pinOffText : t.settings.pinOnText}</p>
      <div className={styles.actions}>
        {pin === "off" ? (
          <Button icon={<FiLock />} onClick={() => setChoosing(true)}>{t.settings.setPin}</Button>
        ) : (
          <>
            <Button icon={<FiLock />} onClick={lock}>{t.settings.lockNow}</Button>
            <Button icon={<FiUnlock />} onClick={() => { forgetPin(); toast(t.settings.pinRemoved); }}>{t.settings.removePin}</Button>
          </>
        )}
      </div>
      <Sheet open={choosing} onClose={() => setChoosing(false)} title={t.gate.chooseTitle}>
        <ChoosePinForm onDone={() => { setChoosing(false); toast(t.settings.pinSet); }} />
      </Sheet>
    </Card>
  );
}

/** A newer version that was put off with "Later" stays one tap away here. */
function UpdateCard() {
  const { t } = useI18n();
  const { available } = useUpdate();
  const [updating, setUpdating] = useState(false);
  if (!available) return null;
  return (
    <section className={styles.updateCard}>
      <FiDownloadCloud className={styles.updateIcon} aria-hidden />
      <span className={styles.updateText}>{t.update.available(available.version)}</span>
      <Button size="sm" variant="primary" loading={updating} onClick={() => { setUpdating(true); void applyUpdate(); }}>
        {updating ? t.update.updating : t.update.updateNow}
      </Button>
    </section>
  );
}

function DataCard() {
  const { t, error } = useI18n();
  const { reload, syncing } = useStore();
  const connection = useConnection();
  const isOwner = useIsOwner();
  const toast = useToast();
  const [backingUp, setBackingUp] = useState(false);

  const backup = async () => {
    if (!connection) return;
    setBackingUp(true);
    const name = t.settings.backupName(connection.title || APP_NAME, new Date().toISOString().slice(0, 10));
    try {
      await backupCopy(connection.spreadsheetId, name);
      toast(t.settings.backupDone(name));
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <Card title={t.settings.connection}>
      <p className={styles.connected}>
        <span className={cx(styles.dot, syncing && styles.dotSyncing)} aria-hidden />
        {syncing ? t.settings.syncing : t.settings.connected}
      </p>
      <div className={styles.actions}>
        <Button icon={<FiRefreshCw className={syncing ? styles.spin : undefined} />} onClick={() => { reload(); toast(t.settings.reloaded); }}>{t.settings.reload}</Button>
        {isOwner && connection && !connection.demo && <Button icon={<FiCopy />} loading={backingUp} onClick={backup}>{t.settings.backup}</Button>}
      </div>
      {isOwner && <p className={styles.hint}>{t.settings.backupHint}</p>}
    </Card>
  );
}
