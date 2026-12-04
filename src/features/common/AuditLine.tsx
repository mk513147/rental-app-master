/* "Last changed by Priya · 4 Dec, 14:05" under a form, from the row's audit columns. */
import type { Audit } from "../../data/types";
import { useI18n } from "../../i18n/language";
import styles from "./auditLine.module.css";

const STAMP = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})$/;

export function AuditLine({ record }: { record: Audit | undefined }) {
  const { t } = useI18n();
  const by = record?.["Updated by"];
  const match = STAMP.exec(record?.["Updated at"] ?? "");
  if (!by || !match) return null;
  const when = `${Number(match[3])} ${t.monthNames[Number(match[2]) - 1]} ${match[1]}, ${match[4]}`;
  return <p className={styles.audit}>{t.audit.changed(by, when)}</p>;
}
