/* A card with an optional header row (title, count, action). Every heading in the app sits
 * inside one of these: text never floats on the bare page background. */
import type { ReactNode } from "react";
import { cx } from "../lib/cx";
import styles from "./group.module.css";

interface GroupProps {
  title?: ReactNode;
  count?: number;
  action?: ReactNode;
  /** "list" removes the body padding so rows can run edge to edge. */
  variant?: "padded" | "list";
  className?: string;
  children: ReactNode;
}

export function Group({ title, count, action, variant = "list", className, children }: GroupProps) {
  return (
    <section className={cx(styles.group, className)}>
      {(title || action) && (
        <header className={styles.header}>
          {title && <h2 className={styles.title}>{title}{count !== undefined && <span className={styles.count}>{count}</span>}</h2>}
          {action && <div className={styles.action}>{action}</div>}
        </header>
      )}
      <div className={cx(variant === "padded" && styles.padded)}>{children}</div>
    </section>
  );
}
