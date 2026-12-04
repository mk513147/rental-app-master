import type { ReactNode } from "react";
import { FiArrowLeft, FiBarChart2, FiClock, FiGrid, FiHome, FiSettings } from "react-icons/fi";
import { useStore } from "../data/store";
import { useI18n } from "../i18n/language";
import type { Strings } from "../i18n/strings";
import { cx } from "../lib/cx";
import { href } from "./router";
import type { Route } from "./routes";
import styles from "./shell.module.css";

const TABS: { route: Route; label: keyof Strings["nav"]; icon: ReactNode; matches: Route["name"][] }[] = [
  { route: { name: "home" }, label: "home", icon: <FiHome />, matches: ["home"] },
  { route: { name: "rooms" }, label: "rooms", icon: <FiGrid />, matches: ["rooms", "room"] },
  { route: { name: "income" }, label: "income", icon: <FiBarChart2 />, matches: ["income"] },
  { route: { name: "history" }, label: "history", icon: <FiClock />, matches: ["history", "historyStay"] },
  { route: { name: "settings" }, label: "settings", icon: <FiSettings />, matches: ["settings"] },
];

interface ShellProps {
  route: Route;
  title: string;
  /** Small line above a top-level title, e.g. "Hello, Priya". */
  eyebrow?: string;
  /** Where the back arrow goes; top-level screens have none and show a large title instead. */
  back?: Route;
  /** Shown at the right of the title row. */
  action?: ReactNode;
  children: ReactNode;
}

export function Shell({ route, title, eyebrow, back, action, children }: ShellProps) {
  const { t } = useI18n();
  const { syncing } = useStore();
  const tabs = TABS.map((tab) => ({ ...tab, label: t.nav[tab.label], active: tab.matches.includes(route.name) }));
  return (
    <div className={styles.shell}>
      {back ? (
        <header className={styles.bar}>
          <div className={styles.barInner}>
            <a className={styles.back} href={href(back)} aria-label="Back"><FiArrowLeft /></a>
            <h1 className={styles.barTitle}>{title}</h1>
            <TopTabs tabs={tabs} />
            <div className={styles.action}>{action}</div>
          </div>
          <SyncLine active={syncing} />
        </header>
      ) : (
        <header className={styles.top}>
          <div className={styles.topInner}>
            <div className={styles.titleBlock}>
              {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
              <h1 className={styles.pageTitle}>{title}</h1>
            </div>
            <TopTabs tabs={tabs} />
            {action && <div className={styles.action}>{action}</div>}
          </div>
          <SyncLine active={syncing} />
        </header>
      )}
      <main className={styles.main}>{children}</main>
      <nav className={styles.tabbar} aria-label="Main">
        {tabs.map((tab) => (
          <a key={tab.label} href={href(tab.route)} className={cx(styles.tab, tab.active && styles.active)} aria-current={tab.active ? "page" : undefined}>
            <span className={styles.tabIcon} aria-hidden>{tab.icon}</span>
            <span className={styles.tabLabel}>{tab.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

/** A thin moving line under the header while the Sheet is being read or saved. */
function SyncLine({ active }: { active: boolean }) {
  return <div className={cx(styles.sync, active && styles.syncOn)} aria-hidden />;
}

/** Tabs in the header bar on tablets and computers (phones use the bottom bar). */
function TopTabs({ tabs }: { tabs: { route: Route; label: string; icon: ReactNode; active: boolean }[] }) {
  return (
    <nav className={styles.topTabs} aria-label="Main">
      {tabs.map((tab) => (
        <a key={tab.label} href={href(tab.route)} className={cx(styles.topTab, tab.active && styles.active)} aria-current={tab.active ? "page" : undefined}>
          {tab.icon}<span>{tab.label}</span>
        </a>
      ))}
    </nav>
  );
}
