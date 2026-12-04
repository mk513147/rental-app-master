/* Small path router on the History API, under the app's base path.
 * Reloading any path works: Vite falls back to index.html, and GitHub Pages serves
 * 404.html (a copy of index.html, see vite-plugins/pagesFallback.ts).
 * Internal <a href> clicks are handled here, so links don't reload the page.
 */
import { useMemo, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { afterClosingSheets } from "./sheetHistory";
import { parseRoute, routePath, type Route } from "./routes";

const BASE = import.meta.env.BASE_URL; // "/" locally, "/<repo>/" on GitHub Pages
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Swaps the screen inside a View Transition where the browser has one (a short cross-fade,
 * see global.css); otherwise, or with reduced motion, straight away. */
function withTransition(update: () => void): void {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  doc.startViewTransition(() => flushSync(update));
}

/** Goes to a new path: new screens start at the top. */
function go(path: string, replace: boolean): void {
  if (path === location.pathname) return;
  withTransition(() => {
    if (replace) history.replaceState(null, "", path);
    else history.pushState(null, "", path);
    window.scrollTo(0, 0);
    notify();
  });
}

export function href(route: Route): string {
  return BASE + routePath(route);
}

export function navigate(route: Route, options: { replace?: boolean } = {}): void {
  afterClosingSheets(() => go(href(route), Boolean(options.replace)));
}

export function useRoute(): Route {
  const path = useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => location.pathname);
  return useMemo(() => parseRoute(path, BASE), [path]);
}

let shownPath = location.pathname;
window.addEventListener("popstate", () => {
  // Closing a sheet with Back also fires popstate; only a real page change animates.
  if (location.pathname !== shownPath) withTransition(notify);
  else notify();
});
listeners.add(() => (shownPath = location.pathname));

document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const anchor = (e.target as Element | null)?.closest?.("a");
  if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  e.preventDefault();
  afterClosingSheets(() => go(url.pathname, false));
});
