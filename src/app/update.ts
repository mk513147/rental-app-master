/* New versions: notices them and says what's new.
 *
 * - Update: a running app fetches version.json (written by the build) at start, when it
 *   comes back to the screen and every 15 minutes. A different build id means a new deploy
 *   is out: a notice lists the release notes since this version, with "Update now". Updating
 *   waits for any save still on its way to the Sheet, then reloads into the new version.
 * - What's new: an app that opens straight into a version it hasn't shown before (e.g. the
 *   phone closed it and it loaded fresh) lists what changed once. A first-ever open doesn't.
 * Checks run only in the built app: dev builds have no version.json.
 */
import { useSyncExternalStore } from "react";
import { whenApiIdle } from "../api/client";
import { compareVersions, CURRENT_VERSION, RELEASES, releasesSince, type Release, type VersionInfo } from "./releases";

export type Notice =
  /** A newer build is out; `releases` are the notes since the running version (may be none). */
  | { kind: "update"; build: string; version: string; releases: Release[] }
  /** This version is new to this device. */
  | { kind: "whatsNew"; releases: Release[] };

interface UpdateState {
  notice: Notice | null;
  /** A newer build, kept after "Later" so Settings can still offer it. */
  available: VersionInfo | null;
  /** Set right after an update reloaded the app: the version it updated to. */
  justUpdated: string | null;
}

const SEEN_KEY = "rentbook_seen_version_v1";
const JUST_UPDATED_KEY = "rentbook_just_updated_v1";
const CHECK_EVERY_MS = 15 * 60 * 1000;
/** Coming back to the app checks again, but not more often than this. */
const MIN_GAP_MS = 60 * 1000;

let state: UpdateState = { notice: null, available: null, justUpdated: null };
let dismissedBuild: string | null = null;
let lastCheck = 0;
const listeners = new Set<() => void>();

function setState(change: Partial<UpdateState>): void {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
}

export function useUpdate(): UpdateState {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => state);
}

function read(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function write(storage: Storage, key: string, value: string | null): void {
  try {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    // Storage blocked: at worst a notice shows once more.
  }
}

const markSeen = () => write(localStorage, SEEN_KEY, CURRENT_VERSION);

function isVersionInfo(value: unknown): value is VersionInfo {
  const v = value as VersionInfo | null;
  return typeof v?.build === "string" && typeof v.version === "string" && Array.isArray(v.releases);
}

/** Looks for a newer deploy; quietly does nothing when offline. */
export async function checkForUpdate(): Promise<void> {
  lastCheck = Date.now();
  let info: unknown;
  try {
    // no-store and a fresh query: neither the browser nor GitHub's CDN may answer from cache.
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    info = await res.json();
  } catch {
    return;
  }
  if (!isVersionInfo(info) || info.build === __BUILD_ID__) return;
  setState({ available: info });
  if (!state.notice && dismissedBuild !== info.build) {
    setState({ notice: { kind: "update", build: info.build, version: info.version, releases: releasesSince(info.releases, CURRENT_VERSION) } });
  }
}

/** "Later" / "Got it": the update stays offered in Settings; what's new is marked seen. */
export function closeNotice(): void {
  const notice = state.notice;
  if (notice?.kind === "update") dismissedBuild = notice.build;
  if (notice?.kind === "whatsNew") markSeen();
  setState({ notice: null });
}

/** This version's notes, from Settings. */
export function showWhatsNew(): void {
  setState({ notice: { kind: "whatsNew", releases: RELEASES.slice(0, 1) } });
}

export function clearJustUpdated(): void {
  setState({ justUpdated: null });
}

/** Reloads into the newest version once nothing is still being saved. */
export async function applyUpdate(): Promise<void> {
  await whenApiIdle();
  write(sessionStorage, JUST_UPDATED_KEY, "1");
  try {
    // Fetch the page past the browser's cache (GitHub Pages lets it keep pages for 10 minutes)
    // and pick up a changed offline worker, so the reload really gets the new version.
    await Promise.all([
      fetch(location.href, { cache: "reload" }),
      navigator.serviceWorker?.getRegistration().then((r) => r?.update()),
    ]);
  } catch {
    // Offline or blocked: reload anyway; the offline copy is better than staying stuck.
  }
  location.reload();
}

export function setUpUpdates(): void {
  if (read(sessionStorage, JUST_UPDATED_KEY)) {
    // Just updated from the notice, which already listed what's new: only confirm it.
    write(sessionStorage, JUST_UPDATED_KEY, null);
    markSeen();
    state = { ...state, justUpdated: CURRENT_VERSION };
  } else {
    const seen = read(localStorage, SEEN_KEY);
    if (!seen) markSeen(); // first open on this device: nothing is "new" yet
    else if (compareVersions(CURRENT_VERSION, seen) > 0) {
      state = { ...state, notice: { kind: "whatsNew", releases: releasesSince(RELEASES, seen) } };
    }
  }

  if (!import.meta.env.PROD) return;
  window.setTimeout(checkForUpdate, 5000);
  window.setInterval(() => document.visibilityState === "visible" && checkForUpdate(), CHECK_EVERY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - lastCheck > MIN_GAP_MS) checkForUpdate();
  });
  window.addEventListener("online", () => checkForUpdate());
}
