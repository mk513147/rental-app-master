import { FiAlertCircle } from "react-icons/fi";
import { forgetSheet } from "../api/connection";
import { getAccount } from "../api/google";
import { useI18n } from "../i18n/language";
import { Button } from "./Button";
import { EmptyState, Skeleton } from "./feedback";
import styles from "./pageStates.module.css";

/** Placeholder cards in the shape of the content that is loading. */
export function LoadingCards({ count = 4, height = 112 }: { count?: number; height?: number }) {
  return (
    <div className={styles.stack} aria-busy="true">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height={height} />)}
    </div>
  );
}

export function LoadError({ code, onRetry }: { code: string; onRetry: () => void }) {
  const { t, error } = useI18n();
  return (
    <EmptyState icon={<FiAlertCircle />} title={t.common.loadErrorTitle} message={error(code)}
      action={
        <div className={styles.actions}>
          <Button variant="primary" onClick={onRetry}>{t.common.retry}</Button>
          {/* The Sheet was deleted or is no longer shared: look for the account's RentBook again (or start one). */}
          {code === "sheet_missing" && <Button onClick={() => forgetSheet(getAccount()?.email)}>{t.account.findSheet}</Button>}
        </div>
      } />
  );
}
