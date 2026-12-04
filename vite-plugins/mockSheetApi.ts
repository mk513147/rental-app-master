/* Local stand-in for the Google Sheet backend, so the app can be developed and tested
 * without a Google account. Runs the real apps-script/Code.gs against a fake in-memory
 * spreadsheet filled with made-up tenants (never real data), on its own port so calls are
 * cross-origin like script.google.com. Like Apps Script it doesn't answer CORS preflights,
 * so a non-"simple" request fails here too.
 *
 *   API:      http://localhost:<port>/exec        access key: DEV_ACCESS_KEY
 *   Logins:   DEV_USERS in mockSeed.ts (owner / editor / viewer)
 *   Debug:    GET /__sheet dumps the fake sheet
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import vm from "node:vm";
import type { Plugin } from "vite";
import { FakeSpreadsheet } from "./fakeSpreadsheet.ts";
import { DEV_USERS, seedMockSheet } from "./mockSeed.ts";

export const DEV_ACCESS_KEY = "dev-access-key";

export interface AppsScript {
  doPost(e: { postData: { contents: string } }): { text: string };
}

export function loadAppsScript(codePath: string, spreadsheet: FakeSpreadsheet, accessKey: string | null = DEV_ACCESS_KEY): AppsScript {
  const properties = new Map<string, string>(accessKey ? [["ACCESS_KEY", accessKey]] : []);
  const cache = new Map<string, string>();
  const context = vm.createContext({
    console,
    Logger: { log: () => undefined },
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => properties.get(k) ?? null,
        setProperty: (k: string, v: string) => void properties.set(k, v),
        deleteProperty: (k: string) => void properties.delete(k),
        getProperties: () => Object.fromEntries(properties),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cache.get(k) ?? null,
        put: (k: string, v: string) => void cache.set(k, v),
        remove: (k: string) => void cache.delete(k),
      }),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (text: string) => ({ text, setMimeType() { return this; } }),
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      formatDate,
      DigestAlgorithm: { SHA_256: "sha256" },
      Charset: { UTF_8: "utf8" },
      // Apps Script returns signed bytes (-128..127).
      computeDigest: (algorithm: string, text: string) => [...crypto.createHash(algorithm).update(text, "utf8").digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
  });
  vm.runInContext(fs.readFileSync(codePath, "utf8"), context, { filename: "Code.gs" });
  return context as unknown as AppsScript;
}

/** The patterns Code.gs uses: yyyy-MM-dd and yyyy-MM-dd HH:mm, in the Sheet's time zone. */
function formatDate(d: Date, tz: string, pattern: string): string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d).map((p) => [p.type, p.value]));
  return pattern.replace("yyyy", parts.year).replace("MM", parts.month).replace("dd", parts.day).replace("HH", parts.hour).replace("mm", parts.minute);
}

/** Calls the script like the app does and returns the parsed reply. */
export function call(script: AppsScript, action: string, payload: Record<string, unknown> = {}, key = DEV_ACCESS_KEY) {
  return JSON.parse(script.doPost({ postData: { contents: JSON.stringify({ key, action, ...payload }) } }).text);
}

/** Calls the script with a login token instead of the access key. */
export function callWithToken(script: AppsScript, token: string, action: string, payload: Record<string, unknown> = {}) {
  return JSON.parse(script.doPost({ postData: { contents: JSON.stringify({ token, action, ...payload }) } }).text);
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => resolve(body));
  });
}

function send(res: http.ServerResponse, status: number, text: string): void {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
  res.end(text);
}

function createServer(codePath: string): http.Server {
  const spreadsheet = new FakeSpreadsheet();
  const script = loadAppsScript(codePath, spreadsheet);
  seedMockSheet((action, payload) => call(script, action, payload));

  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/exec" && req.method === "POST") {
      if (!/^text\/plain/.test(req.headers["content-type"] ?? "")) return send(res, 415, '{"ok":false,"error":"Apps Script needs text/plain"}');
      return send(res, 200, script.doPost({ postData: { contents: await readBody(req) } }).text);
    }
    if (url.pathname === "/__sheet") return send(res, 200, JSON.stringify(spreadsheet.dump(), null, 1));
    res.writeHead(405).end();
  });
}

const LISTEN_RETRIES = 40;
const LISTEN_RETRY_MS = 250;

export function mockSheetApi(options: { port: number; codePath: string }): Plugin {
  let server: http.Server | null = null;
  const start = () => {
    if (server) return;
    const instance = createServer(options.codePath);
    server = instance;
    let attempts = 0;
    // When Vite restarts (e.g. after a config change) the old instance may still hold the port for a moment.
    instance.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE" && attempts++ < LISTEN_RETRIES && server === instance) {
        setTimeout(() => instance.listen(options.port), LISTEN_RETRY_MS);
        return;
      }
      console.error("Mock Sheet API failed to start", err);
    });
    instance.listen(options.port, () => {
      console.log(`  Mock Sheet API: http://localhost:${options.port}/exec  (key: ${DEV_ACCESS_KEY})`);
      console.log(`  Dev logins: ${DEV_USERS.map((u) => `${u.Username} / ${u.Password} (${u.Role})`).join(", ")}`);
    });
  };
  const stop = () => {
    server?.close();
    server = null;
  };
  return {
    name: "rental-mock-sheet-api",
    configureServer(dev) {
      start();
      dev.httpServer?.on("close", stop);
    },
    configurePreviewServer(preview) {
      start();
      preview.httpServer.on("close", stop);
    },
  };
}
