/* Settings: your account (log out, password), People (owners: who can log in and what they
 * can do), appearance, language, PIN lock and the Sheet connection. */
import { useState, type CSSProperties, type ReactNode } from "react";
import { FiCheck, FiDownloadCloud, FiKey, FiLock, FiLogOut, FiMoon, FiRefreshCw, FiSmartphone, FiSun, FiUnlock, FiUserPlus } from "react-icons/fi";
import { endSession } from "../../api/client";
import { getConnection, setConnection } from "../../api/connection";
import { APP_NAME } from "../../app/brand";
import { ChoosePinForm, logOutThisDevice } from "../../app/GateScreens";
import { forgetPin, lock, usePinState } from "../../app/pinLock";
import { applyUpdate, showWhatsNew, useUpdate } from "../../app/update";
import { ACCENTS, setAppearance, useAppearance, type ThemeMode } from "../../app/theme";
import { useIsOwner, useStore } from "../../data/store";
import type { AppUser, Me } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { LanguageSwitch } from "../../ui/LanguageSwitch";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import { InstallCard } from "../common/InstallCard";
import { ChangePasswordSheet, PersonSheet } from "./PeopleSheets";
import styles from "./settings.module.css";

export function SettingsPage() {
  const { t } = useI18n();
  const { me } = useStore();
  const isOwner = useIsOwner();

  return (
    <div className={"stagger " + styles.stack}>
      <UpdateCard />
      {me && <AccountCard me={me} />}
      {isOwner && <PeopleCard me={me} />}
      <AppearanceCard />
      <Card title={t.settings.language}><LanguageSwitch /></Card>
      <PinCard />
      <DataCard />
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
  const [changing, setChanging] = useState(false);

  const logOut = async () => {
    if (await ask({ title: t.account.logoutTitle, message: t.account.logoutMessage, confirmLabel: t.account.logout, danger: true })) logOutThisDevice();
  };
  const logOutEverywhere = async () => {
    if (!(await ask({ title: t.account.logoutEverywhereTitle, message: t.account.logoutEverywhereMessage, confirmLabel: t.account.logout, danger: true }))) return;
    const connection = getConnection();
    forgetPin();
    setConnection(null);
    if (connection) endSession(connection, { action: "logoutEverywhere" }).catch(() => undefined);
  };

  return (
    <section className={cx(styles.card, styles.account)}>
      <div className={styles.profile}>
        <Avatar name={me.viaKey ? t.account.roles.Owner : me.Name} size="lg" />
        <div className={styles.profileText}>
          <p className={styles.profileName}>{me.viaKey ? t.account.roles.Owner : me.Name}</p>
          <p className={styles.profileSub}>{me.viaKey ? t.account.ownerKey : `@${me.Username}`}</p>
        </div>
        <span className={cx(styles.role, styles[`role${me.Role}`])}>{t.account.roles[me.Role]}</span>
      </div>
      <p className={styles.muted}>{me.viaKey ? t.account.ownerKeyHint : t.account.roleText[me.Role]}</p>
      <div className={styles.actions}>
        {!me.viaKey && <Button icon={<FiKey />} onClick={() => setChanging(true)}>{t.account.changePassword}</Button>}
        <Button variant="danger" icon={<FiLogOut />} onClick={logOut}>{t.account.logout}</Button>
      </div>
      {!me.viaKey && <button type="button" className={styles.textLink} onClick={logOutEverywhere}>{t.account.logoutEverywhere}</button>}
      {changing && <ChangePasswordSheet onClose={() => setChanging(false)} />}
    </section>
  );
}

function PeopleCard({ me }: { me: Me | null }) {
  const { t, language } = useI18n();
  const { users } = useStore();
  const [open, setOpen] = useState<{ user?: AppUser } | null>(null);
  const lastLogin = (stamp: string) => {
    const [date] = stamp.split(" ");
    if (!date) return t.people.never;
    const d = new Date(date + "T00:00:00");
    return t.people.lastLogin(d.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" }));
  };

  return (
    <Card title={t.people.title}
      aside={<Button size="sm" variant="ghost" icon={<FiUserPlus />} onClick={() => setOpen({})}>{t.people.add}</Button>}>
      <p className={styles.muted}>{users.length ? t.people.text : t.people.startHere}</p>
      {users.length > 0 && (
        <ul className={styles.people}>
          {users.map((user) => {
            const off = user.Active !== "Yes";
            const isMe = me?.UserId === user.UserId;
            return (
              <li key={user.UserId}>
                <button type="button" className={styles.person} onClick={() => setOpen({ user })}>
                  <Avatar name={user.Name} muted={off} />
                  <span className={styles.personText}>
                    <span className={styles.personName}>{user.Name}{isMe && <span className={styles.you}>{t.people.you}</span>}</span>
                    <span className={styles.personSub}>@{user.Username} · {off ? t.people.off : lastLogin(user["Last login"])}</span>
                  </span>
                  <span className={cx(styles.role, styles[`role${user.Role}`], off && styles.roleOff)}>{t.account.roles[user.Role] ?? user.Role}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {open && <PersonSheet user={open.user} isMe={Boolean(open.user && me?.UserId === open.user.UserId)} onClose={() => setOpen(null)} />}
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
  const { t } = useI18n();
  const { reload, syncing } = useStore();
  const isOwner = useIsOwner();
  const toast = useToast();
  return (
    <Card title={t.settings.connection}>
      <p className={styles.connected}>
        <span className={cx(styles.dot, syncing && styles.dotSyncing)} aria-hidden />
        {syncing ? t.settings.syncing : t.settings.connected}
      </p>
      <div className={styles.actions}>
        <Button icon={<FiRefreshCw className={syncing ? styles.spin : undefined} />} onClick={() => { reload(); toast(t.settings.reloaded); }}>{t.settings.reload}</Button>
      </div>
      {isOwner && <p className={styles.hint}>{t.settings.backupHint}</p>}
    </Card>
  );
}
