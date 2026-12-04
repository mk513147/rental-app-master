/* Small path router on the History API, under the app's base path.
 * Reloading any path works: Vite falls back to index.html, and GitHub Pages serves
 * 404.html (a copy of index.html, see vite-plugins/pagesFallback.ts).
 * Internal <a href> clicks are handled here, so links don't reload the page.
 */
import { useMemo, useSyncExternalStore } from "react";
import { afterClosingSheets } from "./sheetHistory";
import { parseRoute, routePath, type Route } from "./routes";

const BASE = import.meta.env.BASE_URL; // "/" locally, "/<repo>/" on GitHub Pages
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function href(route: Route): string {
  return BASE + routePath(route);
}

export function navigate(route: Route, options: { replace?: boolean } = {}): void {
  afterClosingSheets(() => {
    if (options.replace) history.replaceState(null, "", href(route));
    else history.pushState(null, "", href(route));
    notify();
  });
}

export function useRoute(): Route {
  const path = useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => location.pathname);
  return useMemo(() => parseRoute(path, BASE), [path]);
}

window.addEventListener("popstate", notify);

document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const anchor = (e.target as Element | null)?.closest?.("a");
  if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  e.preventDefault();
  afterClosingSheets(() => {
    history.pushState(null, "", url.pathname);
    notify();
  });
});
