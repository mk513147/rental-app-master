/* Holds the data from the Sheet, and who is using the app.
 *
 * Fast start: the last reply the Sheet sent is kept on this device, so the app shows it at
 * once and refreshes in the background.
 * Instant changes: an action can carry `apply`, a guess of its result. The screen shows
 * the guess straight away while the Sheet saves; when the Sheet answers, its data replaces
 * the guess (with any still-pending guesses re-applied on top). If the Sheet refuses, the
 * guess is dropped and the error is thrown to the caller.
 * Signed out (password reset, switched off, logged out elsewhere): the device forgets its
 * login and shows the login screen.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { callApi, errorCode, type Action, type ApiReply } from "../api/client";
import { setConnection, type Connection } from "../api/connection";
import { clearCachedData, readCachedData, writeCachedData } from "./cache";
import type { AppUser, Me, RentalData } from "./types";

type LoadState =
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; data: RentalData };

type Change = (data: RentalData) => RentalData;
type WriteAction = Exclude<Action, { action: "load" }>;

interface Store {
  state: LoadState;
  /** Who is logged in; null until the Sheet has said (only on the very first open). */
  me: Me | null;
  /** People who can log in (owners only). */
  users: AppUser[];
  /** A background refresh or save is in flight. */
  syncing: boolean;
  reload: () => void;
  /** Sends a change; resolves with the Sheet's reply once saved, throws ApiError otherwise. */
  run: (action: WriteAction, apply?: Change) => Promise<ApiReply>;
}

const StoreContext = createContext<Store | null>(null);
const SIGNED_OUT = "signed_out";

export function StoreProvider({ connection, children }: { connection: Connection; children: ReactNode }) {
  const cached = useMemo(() => readCachedData(connection.url), [connection.url]);
  const [server, setServer] = useState<RentalData | null>(cached?.data ?? null);
  const [me, setMe] = useState<Me | null>(cached?.me ?? null);
  const [users, setUsers] = useState<AppUser[]>(cached?.users ?? []);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: number; apply: Change }[]>([]);
  const [inFlight, setInFlight] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const nextId = useRef(1);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const accept = useCallback((reply: ApiReply) => {
    setServer(reply.data);
    if (reply.me) setMe(reply.me);
    setUsers(reply.users ?? []);
    setLoadError(null);
    writeCachedData(connection.url, reply);
  }, [connection.url]);

  /** Lost access: never keep showing the old copy. A lost login goes back to the login screen. */
  const lostAccess = useCallback((code: string) => {
    if (code === SIGNED_OUT) setConnection(null);
    else if (code === "wrong_key") {
      clearCachedData();
      setServer(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setInFlight((n) => n + 1);
    callApi(connection, { action: "load" })
      .then((reply) => !cancelled && accept(reply))
      .catch((err: unknown) => {
        if (cancelled) return;
        const code = errorCode(err);
        lostAccess(code);
        setLoadError(code);
      })
      .finally(() => setInFlight((n) => n - 1));
    return () => {
      cancelled = true;
    };
  }, [connection, attempt, accept, lostAccess]);

  // Coming back to the app after a while: quietly fetch what others changed meanwhile.
  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > REFRESH_AFTER_MS) setAttempt((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const run = useCallback<Store["run"]>((action, apply) => {
    const id = nextId.current++;
    if (apply) setPending((list) => [...list, { id, apply }]);
    setInFlight((n) => n + 1);
    // One request at a time, in order: the Sheet applies changes in the order they were made.
    const result = queue.current.then(() => callApi(connection, action)).then(
      (reply) => {
        accept(reply);
        return reply;
      },
      (err: unknown) => {
        lostAccess(errorCode(err));
        throw err;
      },
    ).finally(() => {
      setPending((list) => list.filter((p) => p.id !== id));
      setInFlight((n) => n - 1);
    });
    queue.current = result.catch(() => undefined);
    return result;
  }, [connection, accept, lostAccess]);

  const state = useMemo<LoadState>(() => {
    if (server) return { status: "ready", data: pending.reduce((data, p) => p.apply(data), server) };
    if (loadError) return { status: "error", code: loadError };
    return { status: "loading" };
  }, [server, pending, loadError]);

  const value = useMemo(() => ({ state, me, users, syncing: inFlight > 0, reload, run }), [state, me, users, inFlight, reload, run]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** After this long in the background, opening the app again refreshes the data. */
const REFRESH_AFTER_MS = 60 * 1000;

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore outside StoreProvider");
  return store;
}

/** False for Viewers. The Sheet checks it too; this only hides buttons that would fail. */
export function useCanEdit(): boolean {
  return useStore().me?.Role !== "Viewer";
}

export function useIsOwner(): boolean {
  return useStore().me?.Role === "Owner";
}
