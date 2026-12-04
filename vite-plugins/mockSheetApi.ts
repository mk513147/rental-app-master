/* Local stand-in for the Google Sheet backend, so the app can be developed and tested
 * without a Google account. Runs the real apps-script/Code.gs against a fake in-memory
 * spreadsheet filled with made-up tenants (never real data), on its own port so calls are
 * cross-origin like script.google.com. Like Apps Script it doesn't answer CORS preflights,
 * so a non-"simple" request fails here too.
 *
 *   API:      http://localhost:<port>/exec        access key: DEV_ACCESS_KEY
 *   Debug:    GET /__sheet dumps the fake sheet
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import vm from "node:vm";
import type { Plugin } from "vite";
import { FakeSpreadsheet } from "./fakeSpreadsheet.ts";
import { seedMockSheet } from "./mockSeed.ts";

export const DEV_ACCESS_KEY = "dev-access-key";

export interface AppsScript {
  doPost(e: { postData: { contents: string } }): { text: string };
}

export function loadAppsScript(codePath: string, spreadsheet: FakeSpreadsheet, accessKey: string | null = DEV_ACCESS_KEY): AppsScript {
  const properties = new Map<string, string>(accessKey ? [["ACCESS_KEY", accessKey]] : []);
  const context = vm.createContext({
    console,
    Logger: { log: () => undefined },
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => properties.get(k) ?? null,
        setProperty: (k: string, v: string) => void properties.set(k, v),
      }),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (text: string) => ({ text, setMimeType() { return this; } }),
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      formatDate: (d: Date, tz: string) => d.toLocaleDateString("en-CA", { timeZone: tz }),
    },
  });
  vm.runInContext(fs.readFileSync(codePath, "utf8"), context, { filename: "Code.gs" });
  return context as unknown as AppsScript;
}

/** Calls the script like the app does and returns the parsed reply. */
export function call(script: AppsScript, action: string, payload: Record<string, unknown> = {}, key = DEV_ACCESS_KEY) {
  return JSON.parse(script.doPost({ postData: { contents: JSON.stringify({ key, action, ...payload }) } }).text);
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
    instance.listen(options.port, () => console.log(`  Mock Sheet API: http://localhost:${options.port}/exec  (key: ${DEV_ACCESS_KEY})`));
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
