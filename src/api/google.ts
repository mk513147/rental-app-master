/* Signing in with Google, and calling Google's APIs with the sign-in.
 *
 * The app has no server, so it uses Google's browser sign-in: the page goes to Google and
 * comes back with an access token in the #fragment (never sent to any server). The token
 * lasts an hour and is kept on this device only. Permission asked: drive.file, which lets
 * the app see only the spreadsheets it created or that the person picked, never the rest
 * of their Drive.
 *
 * Staying signed in (Google gives browser apps one-hour tokens; that can't be changed
 * without a server):
 * - When the app opens with a token about to run out, it quietly asks Google for a new one
 *   (a short trip to Google and back, no screen when the Google account is still signed in).
 * - While the app is open, the person's next tap in the last 15 minutes of the hour (or
 *   after it) renews it in a small window that opens and closes by itself (prompt=none; a
 *   window opened from a tap isn't blocked). A save started by that same tap waits for it.
 * - Only if that fails (signed out of Google, window blocked) does the next call show
 *   "Continue" (src/app/ReauthPrompt.tsx), which signs in again so nothing typed is lost.
 */
import { useSyncExternalStore } from "react";
import { GOOGLE_CLIENT_ID } from "../app/googleConfig";
import { ApiError, trackCall } from "./errors";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const TOKEN_KEY = "rentbook_google_token_v1";
const PENDING_PREFIX = "rentbook_signin_";
const SILENT_TRIED_KEY = "rentbook_silent_signin_v1";
const TIMEOUT_MS = 30000;
/** A token this close to running out is renewed before the app starts. */
const RENEW_BEFORE_MS = 10 * 60 * 1000;
/** While the app is open, a tap this close to the end renews the token by itself. */
const TAP_RENEW_BEFORE_MS = 15 * 60 * 1000;
/** After a quiet renewal didn't work, wait this long before trying it on a tap again. */
const TAP_RETRY_MS = 3 * 60 * 1000;
/** How long a quiet renewal window may take before the app asks instead. */
const QUIET_TIMEOUT_MS = 20 * 1000;

export interface Account {
  email: string;
  name: string;
}

interface StoredToken {
  token: string;
  expiresAt: number;
  /** Known once the app has asked Google who signed in. */
  account?: Account;
}

interface PendingSignIn {
  returnTo: string;
  popup?: boolean;
  silent?: boolean;
}

/* ---------- the stored token ---------- */

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
let cachedRaw: string | null | undefined;
let cachedToken: StoredToken | null = null;

function readStored(): StoredToken | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(TOKEN_KEY);
  } catch {
    // storage blocked
  }
  if (raw === cachedRaw) return cachedToken;
  cachedRaw = raw;
  try {
    cachedToken = raw ? (JSON.parse(raw) as StoredToken) : null;
  } catch {
    cachedToken = null;
  }
  return cachedToken;
}

function writeStored(value: StoredToken | null): void {
  try {
    if (value) localStorage.setItem(TOKEN_KEY, JSON.stringify(value));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage blocked: this page load keeps working until it closes
    cachedRaw = undefined;
    cachedToken = value;
  }
  notify();
}

/** Who is signed in on this device (even when the token itself has run out). */
export function getAccount(): Account | null {
  return readStored()?.account ?? null;
}

export function useAccount(): Account | null {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getAccount);
}

export function setAccount(account: Account): void {
  const stored = readStored();
  if (stored) writeStored({ ...stored, account });
}

/** Signed in at all: a token was saved (it may need renewing). */
export function hasSignIn(): boolean {
  return readStored() !== null;
}

export function useSignedIn(): boolean {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, hasSignIn);
}

function validToken(): string | null {
  const t = readStored();
  return t && t.expiresAt > Date.now() ? t.token : null;
}

/** Forgets the sign-in on this device and tells Google to drop the token. */
export function signOut(): void {
  const token = readStored()?.token;
  writeStored(null);
  if (token) fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST" }).catch(() => undefined);
}

/* ---------- going to Google and back ---------- */

function redirectUri(): string {
  return location.origin + import.meta.env.BASE_URL;
}

function randomId(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function authUrl(state: string, options: { prompt?: string; email?: string }): string {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID, redirect_uri: redirectUri(), response_type: "token", scope: SCOPE, include_granted_scopes: "true", state,
  });
  if (options.prompt) params.set("prompt", options.prompt);
  if (options.email) params.set("login_hint", options.email);
  return "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString();
}

function remember(state: string, pending: PendingSignIn): void {
  try {
    localStorage.setItem(PENDING_PREFIX + state, JSON.stringify(pending));
  } catch {
    // without storage the answer can't be matched; Google is still asked
  }
}

/** Leaves for Google's sign-in page; comes back to this same screen, signed in.
 * `chooseAccount` shows the account list (first sign-in, or "use another account"). */
export function signInWithRedirect(options: { chooseAccount?: boolean; silent?: boolean } = {}): void {
  const state = randomId();
  remember(state, { returnTo: location.pathname + location.search + location.hash, silent: options.silent });
  location.assign(authUrl(state, { prompt: options.silent ? "none" : options.chooseAccount ? "select_account" : undefined, email: getAccount()?.email }));
}

export type SignInResult = "none" | "signedIn" | "popupDone" | "failed" | "missingDrive";
let lastResult: SignInResult = "none";

/** What the last trip to Google gave, e.g. to explain a refused Drive permission. */
export function lastSignInResult(): SignInResult {
  return lastResult;
}

/** Run once at startup: takes the token Google sent back in the #fragment, if any, and
 * puts the address back the way it was. Returns "popupDone" in a sign-in window, which
 * then closes itself. */
export function completeSignIn(): SignInResult {
  const hash = location.hash;
  if (!/(^#|&)(access_token|error)=/.test(hash)) return "none";
  const params = new URLSearchParams(hash.slice(1));
  const state = params.get("state") ?? "";
  let pending: PendingSignIn | null = null;
  try {
    pending = JSON.parse(localStorage.getItem(PENDING_PREFIX + state) ?? "null") as PendingSignIn | null;
    localStorage.removeItem(PENDING_PREFIX + state);
  } catch {
    pending = null;
  }
  const token = params.get("access_token");
  if (!pending) {
    history.replaceState(null, "", location.pathname + location.search);
    return (lastResult = "failed");
  }
  if (token && !(params.get("scope") ?? "").includes(SCOPE)) {
    // Google lets people untick the Drive permission; without it nothing can work.
    lastResult = "missingDrive";
  } else if (token) {
    const expiresIn = Number(params.get("expires_in") ?? 3600);
    writeStored({ token, expiresAt: Date.now() + (expiresIn - 60) * 1000, account: readStored()?.account });
    lastResult = "signedIn";
    try {
      sessionStorage.removeItem(SILENT_TRIED_KEY); // the next renewal may be quiet again
    } catch {
      // storage blocked
    }
  } else {
    lastResult = "failed";
  }
  if (pending.popup) {
    window.close();
    return "popupDone";
  }
  history.replaceState(null, "", pending.returnTo);
  return lastResult;
}

/** At startup: when the token is about to run out (or has), get a new one from Google
 * without asking, once per app session. Returns true when the page is leaving for Google. */
export function renewIfNeeded(): boolean {
  const stored = readStored();
  if (!stored?.account || !navigator.onLine || stored.expiresAt - Date.now() > RENEW_BEFORE_MS) return false;
  try {
    if (sessionStorage.getItem(SILENT_TRIED_KEY)) return false;
    sessionStorage.setItem(SILENT_TRIED_KEY, "1");
  } catch {
    return false;
  }
  signInWithRedirect({ silent: true });
  return true;
}

/* ---------- asking again while the app is open ---------- */

interface Waiter {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}
let waiters: Waiter[] = [];
const reauthListeners = new Set<() => void>();
let reauthNeeded = false;
/** A quiet renewal window is open: calls wait for it instead of asking. */
let renewing = false;
let lastQuietTry = 0;

function setReauthNeeded(value: boolean): void {
  reauthNeeded = value;
  reauthListeners.forEach((l) => l());
}

/** True while a call is waiting for the person to tap "Continue". */
export function useReauthNeeded(): boolean {
  return useSyncExternalStore((l) => {
    reauthListeners.add(l);
    return () => reauthListeners.delete(l);
  }, () => reauthNeeded);
}

/** A valid token, asking the person to continue with Google when the hour is up. */
export function getToken(): Promise<string> {
  const token = validToken();
  if (token) return Promise.resolve(token);
  return new Promise((resolve, reject) => {
    waiters.push({ resolve, reject });
    if (!renewing) setReauthNeeded(true);
  });
}

function settleWaiters(token: string | null): void {
  const list = waiters;
  waiters = [];
  setReauthNeeded(false);
  list.forEach((w) => (token ? w.resolve(token) : w.reject(new ApiError("signed_out"))));
}

/** "Continue" on the prompt: signs in again in a small window and lets waiting calls go on.
 * Resolves false when the window was blocked or closed without signing in. */
export function reauthInPopup(): Promise<boolean> {
  return signInWindow(false);
}

/** Signs in in a small window; `quiet` asks Google not to show anything (prompt=none), so
 * the window closes by itself, with a token or, if Google needs the person, without one. */
function signInWindow(quiet: boolean): Promise<boolean> {
  const state = randomId();
  remember(state, { returnTo: "/", popup: true });
  const before = readStored()?.token;
  const popup = window.open(authUrl(state, { email: getAccount()?.email, prompt: quiet ? "none" : undefined }), "rentbook-signin",
    quiet ? "width=420,height=520" : "width=480,height=640");
  if (!popup) return Promise.resolve(false);
  /** A quiet window that hasn't closed by then is stuck: close it and ask instead. */
  const giveUpAt = quiet ? Date.now() + QUIET_TIMEOUT_MS : Infinity;
  return new Promise((resolve) => {
    const timer = window.setInterval(() => {
      const token = validToken();
      if (token && token !== before) {
        window.clearInterval(timer);
        settleWaiters(token);
        resolve(true);
      } else if (popup.closed || Date.now() > giveUpAt) {
        window.clearInterval(timer);
        if (!popup.closed) popup.close();
        resolve(false);
      }
    }, 400);
  });
}

/** Run once at startup: renews the token on the person's next tap near the end of the hour,
 * so the "Continue" prompt is rarely needed. Listens in the capture phase, so the renewal
 * has started before the tapped button's own handler asks for a token. */
export function setUpQuietRenewal(): void {
  document.addEventListener("click", () => {
    const stored = readStored();
    if (!stored?.account || renewing || reauthNeeded || !navigator.onLine) return;
    if (stored.expiresAt - Date.now() > TAP_RENEW_BEFORE_MS || Date.now() - lastQuietTry < TAP_RETRY_MS) return;
    lastQuietTry = Date.now();
    renewing = true;
    void signInWindow(true).then((ok) => {
      renewing = false;
      if (!ok && waiters.length) setReauthNeeded(true); // Google needs the person: ask
    });
  }, true);
}

/** "Not now" on the prompt: the waiting calls fail with "signed out". */
export function cancelReauth(): void {
  settleWaiters(null);
}

/* ---------- calling Google ---------- */

interface GoogleErrorBody {
  error?: { code?: number; message?: string; status?: string; errors?: { reason?: string }[] };
}

function errorFor(status: number, body: GoogleErrorBody): ApiError {
  const message = body.error?.message ?? "";
  const reasons = (body.error?.errors ?? []).map((e) => e.reason ?? "");
  if (status === 401) return new ApiError("signed_out", message);
  if (status === 403 && (reasons.includes("insufficientPermissions") || /insufficient.*scope/i.test(message))) return new ApiError("drive_permission", message);
  if (status === 403 && /has not been used|is disabled/i.test(message)) return new ApiError("api_disabled", message);
  if (status === 403) return new ApiError("not_allowed", message);
  if (status === 404) return new ApiError("sheet_missing", message);
  if (status === 429) return new ApiError("busy", message);
  if (status === 400 && /exceeds grid limits|Unable to parse range/i.test(message)) return new ApiError("not_found", message);
  return new ApiError(status >= 500 ? "http" : "unknown", message);
}

/** fetch() with the sign-in, a timeout and errors as codes. Retries once with a fresh
 * sign-in if Google says the token is no longer good. */
export async function googleFetch<T>(url: string, init: RequestInit = {}, retried = false): Promise<T> {
  const token = await getToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await trackCall(fetch(url, {
      ...init,
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers, Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }));
  } catch {
    throw new ApiError(controller.signal.aborted ? "timeout" : "network");
  } finally {
    window.clearTimeout(timer);
  }
  if (res.status === 401 && !retried) {
    const stored = readStored();
    if (stored) writeStored({ ...stored, expiresAt: 0 });
    return googleFetch(url, init, true);
  }
  if (!res.ok) throw errorFor(res.status, (await res.json().catch(() => ({}))) as GoogleErrorBody);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Loads a script tag once (Google's picker). */
const scripts = new Map<string, Promise<void>>();
export function loadScript(src: string): Promise<void> {
  let loading = scripts.get(src);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => {
        scripts.delete(src);
        reject(new ApiError("network"));
      };
      document.head.appendChild(el);
    });
    scripts.set(src, loading);
  }
  return loading;
}
