/* Confirmation dialog. With `lines` it reads like a receipt: what is being marked, line by
 * line, and the total. Bottom sheet on phones, small centred card on wider screens. */
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { FiAlertTriangle, FiCheck } from "react-icons/fi";
import { useI18n } from "../i18n/language";
import { cx } from "../lib/cx";
import { Button } from "./Button";
import styles from "./confirm.module.css";
import { Sheet } from "./Sheet";

export interface ConfirmLine {
  label: string;
  value: string;
}

interface ConfirmOptions {
  title: string;
  /** Shown under the title, e.g. the room and tenant. */
  message?: string;
  /** Receipt rows; `total` is shown below them. */
  lines?: ConfirmLine[];
  total?: { label: string; value: string };
  confirmLabel: string;
  danger?: boolean;
}

type AskConfirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<AskConfirm>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [request, setRequest] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);

  const ask = useCallback<AskConfirm>((options) => new Promise((resolve) => setRequest({ ...options, resolve })), []);

  const finish = (ok: boolean) => {
    request?.resolve(ok);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Sheet open={request !== null} onClose={() => finish(false)} title={request?.title ?? ""} size="dialog">
        {request && (
          <div className={styles.body}>
            <div className={styles.head}>
              <div className={cx(styles.icon, request.danger ? styles.iconDanger : styles.iconOk)} aria-hidden>
                {request.danger ? <FiAlertTriangle /> : <FiCheck />}
              </div>
              <div className={styles.headText}>
                <p className={styles.title}>{request.title}</p>
                {request.message && <p className={styles.message}>{request.message}</p>}
              </div>
            </div>

            {(request.lines?.length || request.total) && (
              <div className={styles.receipt}>
                {request.lines?.map((line, i) => (
                  <div key={i} className={styles.line}>
                    <span>{line.label}</span>
                    <span className="num">{line.value}</span>
                  </div>
                ))}
                {request.total && (
                  <div className={styles.total}>
                    <span>{request.total.label}</span>
                    <span className="num">{request.total.value}</span>
                  </div>
                )}
              </div>
            )}

            <div className={styles.actions}>
              <Button className={styles.action} onClick={() => finish(false)}>{t.common.cancel}</Button>
              <Button className={styles.action} variant={request.danger ? "dangerSolid" : "primary"}
                icon={request.danger ? undefined : <FiCheck />} onClick={() => finish(true)}>
                {request.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): AskConfirm {
  return useContext(ConfirmContext);
}
