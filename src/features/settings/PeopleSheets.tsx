/* Forms for people who can log in: add or edit a person (owners), and change your own
 * password. Passwords go straight to the Sheet script, which keeps only a salted hash. */
import { useState, type FormEvent } from "react";
import { FiLogOut, FiShare2 } from "react-icons/fi";
import type { UserInput } from "../../api/client";
import { loginLink } from "../../api/connection";
import { PasswordField } from "../../app/GateScreens";
import { useStore } from "../../data/store";
import type { AppUser, Role } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/Field";
import { Segmented } from "../../ui/Segmented";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import { useSave } from "../common/useSave";
import styles from "./settings.module.css";

const MIN_PASSWORD = 6;
const USERNAME = /^[a-z0-9._-]{3,24}$/;
const ROLES: Role[] = ["Owner", "Editor", "Viewer"];

/** Add a person (no `user`) or edit one. Your own role and access can't be changed here. */
export function PersonSheet({ user, isMe, onClose }: { user?: AppUser; isMe: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const { save, busy } = useSave();
  const [name, setName] = useState(user?.Name ?? "");
  const [username, setUsername] = useState(user?.Username ?? "");
  const [role, setRole] = useState<Role>(user?.Role ?? "Editor");
  const [active, setActive] = useState<"yes" | "no">(user && user.Active !== "Yes" ? "no" : "yes");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);

  const cleanUsername = username.trim().toLowerCase();
  const errors = {
    name: name.trim() ? undefined : t.validation.required,
    username: USERNAME.test(cleanUsername) ? undefined : t.errors.invalid_username,
    password: (!user || password) && password.length < MIN_PASSWORD ? t.account.passwordShort(MIN_PASSWORD) : undefined,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const input: UserInput = { ...(user ? { UserId: user.UserId } : {}), Name: name.trim(), Username: cleanUsername };
    if (!isMe) Object.assign(input, { Role: role, Active: active === "yes" });
    if (password) input.Password = password;
    if (await save({ action: "saveUser", user: input }, user ? t.people.saved : t.people.added)) onClose();
  };

  const share = async () => {
    if (!user) return;
    const link = loginLink(user.Username);
    const text = t.people.shareText(user.Name.split(" ")[0], link, user.Username);
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast(t.people.linkCopied);
    } catch {
      // Share sheet closed: nothing to do.
    }
  };

  const logOutDevices = async () => {
    if (user && (await save({ action: "logoutUser", userId: user.UserId }, t.people.loggedOutDevices))) onClose();
  };

  return (
    <Sheet open busy={busy} onClose={onClose} size="full" title={user ? t.people.edit : t.people.add} subtitle={user ? `@${user.Username}` : undefined}
      footer={<Button variant="primary" block type="submit" form="person-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="person-form" onSubmit={submit} noValidate>
        <TextField label={t.people.name} value={name} onChange={setName} autoComplete="off" autoFocus={!user} error={tried ? errors.name : undefined} />
        <TextField label={t.people.username} value={username} onChange={(v) => setUsername(v.toLowerCase())} autoComplete="off" autoCapitalize="none"
          spellCheck={false} hint={t.people.usernameHint} error={tried ? errors.username : undefined} />
        {!isMe && (
          <div className={styles.field}>
            <span className={styles.label}>{t.people.role}</span>
            <Segmented label={t.people.role} value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: t.account.roles[r] }))} />
            <p className={styles.roleHint} key={role}>{t.account.roleText[role]}</p>
          </div>
        )}
        <PasswordField label={user ? t.people.newPassword : t.people.password} value={password} onChange={setPassword} autoComplete="new-password"
          error={tried ? errors.password : undefined} />
        {user && !password && <p className={styles.fieldHint}>{t.people.newPasswordHint}</p>}
        {user && !isMe && (
          <div className={styles.field}>
            <span className={styles.label}>{t.people.active}</span>
            <Segmented label={t.people.active} value={active} onChange={setActive}
              options={[{ value: "yes", label: t.people.activeOn }, { value: "no", label: t.people.activeOff }]} />
          </div>
        )}
      </form>
      {user && (
        <div className={styles.sheetActions}>
          <Button block icon={<FiShare2 />} onClick={share}>{t.people.shareLink}</Button>
          {!isMe && <Button block variant="danger" icon={<FiLogOut />} onClick={logOutDevices} disabled={busy}>{t.people.logoutDevices}</Button>}
        </div>
      )}
    </Sheet>
  );
}

export function ChangePasswordSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { me } = useStore();
  const { save, busy } = useSave();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const errors = {
    current: current ? undefined : t.validation.required,
    next: next.length >= MIN_PASSWORD ? undefined : t.account.passwordShort(MIN_PASSWORD),
    again: again === next ? undefined : t.account.passwordMismatch,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    if (await save({ action: "changePassword", current, next }, t.account.passwordChanged)) onClose();
  };

  return (
    <Sheet open busy={busy} onClose={onClose} title={t.account.changePassword} subtitle={me ? `@${me.Username}` : undefined}
      footer={<Button variant="primary" block type="submit" form="password-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="password-form" onSubmit={submit} noValidate>
        <PasswordField label={t.account.currentPassword} value={current} onChange={setCurrent} autoFocus error={tried ? errors.current : undefined} />
        <PasswordField label={t.account.newPassword} value={next} onChange={setNext} autoComplete="new-password" error={tried ? errors.next : undefined} />
        <PasswordField label={t.account.newPasswordAgain} value={again} onChange={setAgain} autoComplete="new-password" error={tried ? errors.again : undefined} />
      </form>
    </Sheet>
  );
}
