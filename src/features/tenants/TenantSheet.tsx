/* A tenant's details: an edit form for current tenants, a read-only list for History. */
import { useState, type FormEvent } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { TENANT_FIELDS, type Tenant, type TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { telHref } from "../../lib/contact";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/Field";
import { Sheet } from "../../ui/Sheet";
import { AuditLine } from "../common/AuditLine";
import { useSave } from "../common/useSave";
import styles from "./tenants.module.css";

const isParent = (f: TenantField) => f.startsWith("Father") || f.startsWith("Mother");
const isGuardian = (f: TenantField) => f.startsWith("Guardian");
export const PERSONAL_FIELDS = TENANT_FIELDS.filter((f) => !isParent(f) && !isGuardian(f));
/** Someone to call in an emergency: shown open, it matters most after the tenant's own. */
export const GUARDIAN_FIELDS = TENANT_FIELDS.filter(isGuardian);
export const FAMILY_FIELDS = TENANT_FIELDS.filter(isParent);
const PHONE_FIELDS: TenantField[] = ["Phone", "Phone 2", "Father phone", "Mother phone", "Guardian phone"];

/** Input hints so phones get the number pad and email the email keyboard. */
export function fieldInputProps(field: TenantField) {
  if (PHONE_FIELDS.includes(field)) return { inputMode: "tel" as const, type: "tel" };
  if (field === "Email") return { inputMode: "email" as const, type: "email" };
  if (field.endsWith("Aadhaar")) return { inputMode: "numeric" as const };
  return {};
}

interface TenantSheetProps {
  /** The tenant to edit or view; a new person for `stayId` when absent. */
  tenant?: Tenant;
  stayId?: string;
  roomName: string;
  readOnly?: boolean;
  onClose: () => void;
}

export function TenantSheet({ tenant, stayId, roomName, readOnly, onClose }: TenantSheetProps) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [form, setForm] = useState<Record<TenantField, string>>(() =>
    Object.fromEntries(TENANT_FIELDS.map((f) => [f, tenant?.[f] ?? ""])) as Record<TenantField, string>);
  const [tried, setTried] = useState(false);
  const [showFamily, setShowFamily] = useState(() => FAMILY_FIELDS.some((f) => tenant?.[f]));
  const nameError = tried && !form.Name.trim() ? t.tenant.nameRequired : undefined;

  if (readOnly && tenant) {
    return (
      <Sheet open onClose={onClose} title={tenant.Name} subtitle={roomName}>
        {tenant["Filled by"] === "Tenant" && <p className={styles.filledBy}>{t.tenant.filledByTenant}</p>}
        <DetailList tenant={tenant} />
      </Sheet>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!form.Name.trim()) return;
    const ids = tenant ? { TenantId: tenant.TenantId, StayId: tenant.StayId } : { StayId: stayId };
    if (await save({ action: "saveTenant", tenant: { ...ids, ...form } }, t.tenant.saved)) onClose();
  };

  const field = (f: TenantField) => (
    <TextField key={f} label={t.tenant.fields[f]} value={form[f]} optional={f !== "Name"} autoComplete="off"
      onChange={(v) => setForm((s) => ({ ...s, [f]: v }))} error={f === "Name" ? nameError : undefined} {...fieldInputProps(f)} />
  );

  return (
    <Sheet open busy={busy} onClose={onClose} size="full" title={tenant ? tenant.Name : t.tenant.newTitle} subtitle={roomName}
      footer={<Button variant="primary" block type="submit" form="tenant-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="tenant-form" onSubmit={submit} noValidate>
        {tenant?.["Filled by"] === "Tenant" && <p className={styles.filledBy}>{t.tenant.filledByTenant}</p>}
        <h3 className={styles.section}>{t.tenant.sectionPersonal}</h3>
        {PERSONAL_FIELDS.map(field)}
        <h3 className={styles.section}>{t.tenant.sectionGuardian}</h3>
        {GUARDIAN_FIELDS.map(field)}
        <button type="button" className={styles.disclosure} onClick={() => setShowFamily((v) => !v)} aria-expanded={showFamily}>
          {t.tenant.sectionFamily} {showFamily ? <FiChevronUp aria-hidden /> : <FiChevronDown aria-hidden />}
        </button>
        {showFamily && FAMILY_FIELDS.map(field)}
        <AuditLine record={tenant} />
      </form>
    </Sheet>
  );
}

function DetailList({ tenant }: { tenant: Tenant }) {
  const { t } = useI18n();
  const filled = TENANT_FIELDS.filter((f) => f !== "Name" && tenant[f]);
  return (
    <dl className={styles.details}>
      {filled.map((f) => (
        <div key={f} className={styles.detail}>
          <dt>{t.tenant.fields[f]}</dt>
          <dd>{PHONE_FIELDS.includes(f) ? <a className={styles.link} href={telHref(tenant[f])}>{tenant[f]}</a> : tenant[f]}</dd>
        </div>
      ))}
    </dl>
  );
}
