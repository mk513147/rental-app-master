/* Responsive dialog: bottom sheet (or full screen for forms) on phones, centered modal
 * on larger screens. Closes on Back, Escape, the close button or a backdrop tap.
 * While `busy` (a save in flight) it shows a "Saving…" cover, its contents can't be
 * touched, and it can't be closed, so nothing changes under a save that is still running.
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { isTopSheet, registerSheet, unregisterSheet } from "../app/sheetHistory";
import { useI18n } from "../i18n/language";
import { cx } from "../lib/cx";
import { IconButton } from "./Button";
import styles from "./Sheet.module.css";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  headerAction?: ReactNode;
  /** "full" = full-screen on phones, for longer forms; "dialog" = small, no header bar
   * (the title stays for screen readers), for confirmations. */
  size?: "auto" | "full" | "dialog";
  /** A save is in flight: cover the sheet with a "Saving…" state and block closing. */
  busy?: boolean;
  /** Replaces "Saving…" on the cover. */
  busyLabel?: ReactNode;
}

let openCount = 0;

function useScrollLock(): void {
  useEffect(() => {
    openCount += 1;
    document.body.classList.add("sheet-open");
    return () => {
      openCount -= 1;
      if (!openCount) document.body.classList.remove("sheet-open");
    };
  }, []);
}

export function Sheet(props: SheetProps) {
  return props.open ? <SheetPanel {...props} /> : null;
}

function SheetPanel({ onClose, title, subtitle, children, footer, headerAction, size = "auto", busy = false, busyLabel }: SheetProps) {
  const { t } = useI18n();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  /** False when it stayed open because a save is still running. */
  const close = (): boolean => {
    if (busyRef.current) return false;
    onCloseRef.current();
    return true;
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  useScrollLock();

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const id = registerSheet(() => closeRef.current());
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus(); // keep an autoFocus field focused
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isTopSheet(id)) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unregisterSheet(id);
      previouslyFocused?.focus?.();
    };
  }, []);

  return createPortal(
    <div className={styles.root}>
      <div className={styles.backdrop} onClick={close} aria-hidden />
      <div ref={panelRef} className={cx(styles.panel, size === "full" && styles.full, size === "dialog" && styles.dialog)} role="dialog" aria-modal="true" aria-labelledby={titleId}
        aria-busy={busy || undefined} tabIndex={-1}>
        <header className={cx(styles.header, size === "dialog" && styles.hiddenHeader)} inert={busy}>
          <IconButton label="Close" icon={<FiX />} bare onClick={close} />
          <div className={styles.titleWrap}>
            <h2 id={titleId} className={styles.title}>{title}</h2>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          <div className={styles.headerAction}>{headerAction}</div>
        </header>
        <div className={styles.body} inert={busy}>{children}</div>
        {footer && <footer className={styles.footer} inert={busy}>{footer}</footer>}
        {busy && (
          <div className={styles.busy} role="status">
            <div className={styles.busyCard}>
              <span className={styles.busySpinner} aria-hidden />
              <span className={styles.busyLabel}>{busyLabel ?? t.common.saving}</span>
              <span className={styles.busyHint}>{t.common.savingHint}</span>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
