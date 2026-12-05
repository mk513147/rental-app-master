/* The "New version ready" / "What's new" dialog (state in update.ts). It waits until no
 * other sheet is open, so it never covers a form someone is filling in. */
import { useEffect, useState, useSyncExternalStore } from "react";
import { FiCheck, FiDownloadCloud, FiGift } from "react-icons/fi";
import { useI18n, type Language } from "../i18n/language";
import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";
import type { Release } from "./releases";
import { openSheetCount, subscribeSheets } from "./sheetHistory";
import { applyUpdate, clearJustUpdated, closeNotice, useUpdate, type Notice } from "./update";
import styles from "./update.module.css";

export function formatReleaseDate(date: string, language: Language): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function UpdateNotice() {
  const { t, language } = useI18n();
  const toast = useToast();
  const { notice, justUpdated } = useUpdate();
  const sheetsOpen = useSyncExternalStore(subscribeSheets, openSheetCount);
  const [shown, setShown] = useState<Notice | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!notice) setShown(null);
    else if (!shown && sheetsOpen === 0) setShown(notice);
  }, [notice, shown, sheetsOpen]);

  useEffect(() => {
    if (!justUpdated) return;
    toast(t.update.updated(justUpdated));
    clearJustUpdated();
  }, [justUpdated, toast, t.update]);

  const update = async () => {
    setUpdating(true);
    await applyUpdate();
  };

  const isUpdate = shown?.kind === "update";
  const title = isUpdate ? t.update.readyTitle : t.update.whatsNewTitle;
  const releases = shown?.releases ?? [];
  const version = shown?.kind === "update" ? shown.version : releases[0]?.version;
  const notesOf = (r: Release) => (language === "hi" && r.notes.hi) || r.notes.en;

  return (
    <Sheet open={shown !== null} onClose={() => !updating && closeNotice()} title={title} size="dialog">
      {shown && (
        <div className={styles.body}>
          <div className={styles.head}>
            <div className={styles.icon} aria-hidden>{isUpdate ? <FiDownloadCloud /> : <FiGift />}</div>
            <div className={styles.headText}>
              <p className={styles.title}>{title}</p>
              {version && (
                <p className={styles.meta}>
                  {t.update.version(version)}
                  {releases[0] && releases[0].version === version && ` · ${formatReleaseDate(releases[0].date, language)}`}
                </p>
              )}
            </div>
          </div>

          <div className={styles.notes}>
            {releases.length === 0 && <NoteList lines={[t.update.fallback]} />}
            {releases.map((r) => (
              <section key={r.version} className={styles.release}>
                {releases.length > 1 && (
                  <h3 className={styles.releaseHead}>{t.update.version(r.version)} · {formatReleaseDate(r.date, language)}</h3>
                )}
                <NoteList lines={notesOf(r)} />
              </section>
            ))}
          </div>

          {isUpdate ? (
            <div className={styles.actions}>
              <Button onClick={closeNotice} disabled={updating}>{t.update.later}</Button>
              <Button variant="primary" className={styles.primary} icon={<FiDownloadCloud />} loading={updating} onClick={update}>
                {updating ? t.update.updating : t.update.updateNow}
              </Button>
            </div>
          ) : (
            <Button variant="primary" block onClick={closeNotice}>{t.update.gotIt}</Button>
          )}
        </div>
      )}
    </Sheet>
  );
}

function NoteList({ lines }: { lines: string[] }) {
  return (
    <ul className={styles.list}>
      {lines.map((line) => (
        <li key={line} className={styles.item}>
          <span className={styles.tick} aria-hidden><FiCheck /></span>
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}
