import { LANGUAGES, setLanguage, useLanguage } from "../i18n/language";
import { cx } from "../lib/cx";
import styles from "./languageSwitch.module.css";

/** English / हिन्दी toggle. Each option is labelled in its own language. */
export function LanguageSwitch({ compact }: { compact?: boolean }) {
  const current = useLanguage();
  return (
    <div className={cx(styles.switch, compact && styles.compact)} role="radiogroup" aria-label="Language / भाषा">
      {LANGUAGES.map((l) => (
        <button key={l.id} type="button" role="radio" aria-checked={current === l.id} lang={l.id}
          className={cx(styles.option, current === l.id && styles.selected)} onClick={() => setLanguage(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
