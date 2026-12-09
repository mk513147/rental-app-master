/* What the screens call. Every action reads the Sheet fresh, applies the change with the
 * Sheet's rules (engine.ts), sends the edits to Google and returns the full data set, so
 * the app never drifts from the Sheet. Errors carry a code (errors.ts). */
import type { Me, RentalData } from "../data/types";
import type { Action } from "./actions";
import type { Connection } from "./connection";
import { sheetFile, whoAmI } from "./drive";
import { Book, EngineError, INVITE_SECRET_KEY, type Op, type Snapshot } from "./engine";
import { ApiError, trackCall } from "./errors";
import { getAccount, setAccount } from "./google";
import { applyOps, readSnapshot } from "./sheetsBackend";

export type { Action, WriteAction } from "./actions";
export { ApiError, errorCode, whenApiIdle } from "./errors";

export interface ApiReply {
  data: RentalData;
  /** Sent with "load": who is using the app. */
  me?: Me;
}

interface Backend {
  read(): Promise<Snapshot>;
  apply(snapshot: Snapshot, ops: Op[]): Promise<void>;
  me(): Promise<Me>;
}

function googleBackend(connection: Connection): Backend {
  return {
    read: () => readSnapshot(connection.spreadsheetId),
    apply: (snapshot, ops) => applyOps(connection.spreadsheetId, snapshot, ops),
    me: async () => {
      const [account, file] = await Promise.all([getAccount() ?? whoAmI().then((a) => (setAccount(a), a)), sheetFile(connection.spreadsheetId)]);
      return { Name: account.name, Email: account.email, Role: file.role };
    },
  };
}

async function backendFor(connection: Connection): Promise<Backend> {
  if (connection.demo && import.meta.env.DEV) return (await import("./demoBackend")).demoBackend;
  return googleBackend(connection);
}

/** Who made changes, for "Updated by". Kept from the last load. */
let lastMe: Me | null = null;

export function callApi(connection: Connection, action: Action): Promise<ApiReply> {
  // Counted as one call from start to end, so an app update never reloads halfway through.
  return trackCall(run(connection, action));
}

async function run(connection: Connection, action: Action): Promise<ApiReply> {
  const backend = await backendFor(connection);
  try {
    if (action.action === "load") {
      const [snapshot, me] = await Promise.all([backend.read(), backend.me()]);
      lastMe = me;
      const book = new Book(snapshot, me.Name || me.Email, me.Role !== "Viewer");
      const data = book.load();
      if (book.ops.length) await backend.apply(snapshot, book.ops);
      return { data, me };
    }
    const snapshot = await backend.read();
    const account = getAccount();
    const book = new Book(snapshot, lastMe?.Name || account?.name || account?.email || "", lastMe?.Role !== "Viewer");
    book.run(action);
    const data = book.load();
    await backend.apply(snapshot, book.ops);
    return { data };
  } catch (err) {
    if (err instanceof EngineError) throw new ApiError(err.code, err.message);
    throw err;
  }
}

/** The secret that opens tenant forms; only read when one is being opened. */
export async function readInviteSecret(connection: Connection): Promise<string> {
  const backend = await backendFor(connection);
  return new Book(await backend.read(), "", false).setting(INVITE_SECRET_KEY);
}
