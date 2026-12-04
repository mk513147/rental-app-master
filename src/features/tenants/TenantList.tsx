import { FiChevronRight, FiPhone } from "react-icons/fi";
import type { Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { telHref } from "../../lib/contact";
import styles from "./tenants.module.css";

/** People in a stay; tapping one opens their details. */
export function TenantList({ tenants, onOpen }: { tenants: Tenant[]; onOpen: (tenant: Tenant) => void }) {
  const { t } = useI18n();
  return (
    <ul className={styles.list}>
      {tenants.map((tenant) => (
        <li key={tenant.TenantId} className={styles.row}>
          <button type="button" className={styles.open} onClick={() => onOpen(tenant)}>
            <span className={styles.avatar} aria-hidden>{tenant.Name.trim().charAt(0).toUpperCase() || "?"}</span>
            <span className={styles.text}>
              <span className={styles.name}>{tenant.Name}</span>
              <span className={styles.sub}>{[tenant.Phone, tenant.College || tenant.Purpose].filter(Boolean).join(" · ")}</span>
            </span>
            <FiChevronRight className={styles.chevron} aria-hidden />
          </button>
          {tenant.Phone && (
            <a className={styles.call} href={telHref(tenant.Phone)} aria-label={`${t.common.call} ${tenant.Name}`}><FiPhone /></a>
          )}
        </li>
      ))}
    </ul>
  );
}
