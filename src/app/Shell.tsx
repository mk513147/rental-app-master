import type { ReactNode } from "react";
import { FiArrowLeft, FiClock, FiGrid, FiHome, FiSettings } from "react-icons/fi";
import { useI18n } from "../i18n/language";
import type { Strings } from "../i18n/strings";
import { cx } from "../lib/cx";
import { href } from "./router";
import type { Route } from "./routes";
import styles from "./shell.module.css";

const TABS: { route: Route; label: keyof Strings["nav"]; icon: ReactNode; matches: Route["name"][] }[] = [
  { route: { name: "home" }, label: "home", icon: <FiHome />, matches: ["home"] },
  { route: { name: "rooms" }, label: "rooms", icon: <FiGrid />, matches: ["rooms", "room"] },
  { route: { name: "history" }, label: "history", icon: <FiClock />, matches: ["history", "historyStay"] },
  { route: { name: "settings" }, label: "settings", icon: <FiSettings />, matches: ["settings"] },
];

interface ShellProps {
  route: Route;
  title: string;
  /** Where the back arrow goes; top-level screens have none and show a large title instead. */
  back?: Route;
  /** Shown at the right of the title row. */
  action?: ReactNode;
  children: ReactNode;
}

export function Shell({ route, title, back, action, children }: ShellProps) {
  const { t } = useI18n();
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
        </header>
      ) : (
        <header className={styles.top}>
          <div className={styles.topInner}>
            <h1 className={styles.pageTitle}>{title}</h1>
            <TopTabs tabs={tabs} />
            {action && <div className={styles.action}>{action}</div>}
          </div>
        </header>
      )}
      <main className={styles.main}>{children}</main>
      <nav className={styles.tabbar} aria-label="Main">
        {tabs.map((tab) => (
          <a key={tab.label} href={href(tab.route)} className={cx(styles.tab, tab.active && styles.active)} aria-current={tab.active ? "page" : undefined}>
            <span className={styles.tabIcon} aria-hidden>{tab.icon}</span>
            <span>{tab.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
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
