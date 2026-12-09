/* The spreadsheet in the person's Google Drive, through the Google Sheets API: read every
 * tab in two requests, and send a Book's ops in as few requests as their order allows
 * (value writes together, row/column/tab changes together). */
import type { Op, Snapshot } from "./engine";
import { googleFetch } from "./google";
import { ALL_TABS, COLUMNS, columnLetter, TAB_NAMES, type Cell, type TabKey } from "./schema";

const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets";

interface SheetProperties {
  sheetId: number;
  title: string;
  gridProperties?: { rowCount?: number; columnCount?: number };
}

const quote = (title: string) => `'${title.replace(/'/g, "''")}'`;

export async function readSnapshot(spreadsheetId: string): Promise<Snapshot> {
  const meta = await googleFetch<{ sheets?: { properties: SheetProperties }[] }>(
    `${SHEETS}/${spreadsheetId}?fields=sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))`);
  const byTitle = new Map((meta.sheets ?? []).map((s) => [s.properties.title, s.properties]));
  const present = ALL_TABS.filter((key) => byTitle.has(TAB_NAMES[key]));
  const snapshot: Snapshot = {};
  if (!present.length) return snapshot;

  const ranges = present.map((key) => {
    const props = byTitle.get(TAB_NAMES[key])!;
    const width = Math.max(1, Math.min(COLUMNS[key].length, props.gridProperties?.columnCount ?? COLUMNS[key].length));
    return `${quote(TAB_NAMES[key])}!A1:${columnLetter(width)}`;
  });
  const query = ranges.map((r) => "ranges=" + encodeURIComponent(r)).join("&");
  const values = await googleFetch<{ valueRanges?: { values?: Cell[][] }[] }>(
    `${SHEETS}/${spreadsheetId}/values:batchGet?${query}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER&majorDimension=ROWS`);

  present.forEach((key, i) => {
    const props = byTitle.get(TAB_NAMES[key])!;
    snapshot[key] = {
      sheetId: props.sheetId,
      rowCount: props.gridProperties?.rowCount ?? 1000,
      columnCount: props.gridProperties?.columnCount ?? 26,
      values: values.valueRanges?.[i]?.values ?? [],
    };
  });
  return snapshot;
}

type Request = Record<string, unknown>;
type Batch = { kind: "values"; data: { range: string; values: (string | number)[][] }[] } | { kind: "structure"; requests: Request[] };

/** Sends the ops in order. `snapshot` gives the ids of tabs that already exist. */
export async function applyOps(spreadsheetId: string, snapshot: Snapshot, ops: Op[]): Promise<void> {
  const sheetIds = new Map<TabKey, number>(Object.entries(snapshot).map(([key, tab]) => [key as TabKey, tab!.sheetId]));
  const batches: Batch[] = [];
  const batchOf = <K extends Batch["kind"]>(kind: K): Extract<Batch, { kind: K }> => {
    const last = batches[batches.length - 1];
    if (last?.kind === kind) return last as Extract<Batch, { kind: K }>;
    const created = (kind === "values" ? { kind, data: [] } : { kind, requests: [] }) as unknown as Extract<Batch, { kind: K }>;
    batches.push(created);
    return created;
  };

  for (const op of ops) {
    const sheetId = op.kind === "addTab" ? op.sheetId : sheetIds.get(op.tab)!;
    switch (op.kind) {
      case "values": {
        const width = Math.max(...op.values.map((r) => r.length));
        const range = `${quote(TAB_NAMES[op.tab])}!${columnLetter(op.column)}${op.row}:${columnLetter(op.column + width - 1)}${op.row + op.values.length - 1}`;
        batchOf("values").data.push({ range, values: op.values });
        break;
      }
      case "addTab":
        sheetIds.set(op.tab, op.sheetId);
        batchOf("structure").requests.push(
          { addSheet: { properties: { sheetId, title: TAB_NAMES[op.tab], gridProperties: { rowCount: 1000, columnCount: op.columns, frozenRowCount: 1 } } } },
          boldHeader(sheetId),
        );
        break;
      case "growRows":
      case "growColumns":
        batchOf("structure").requests.push({ appendDimension: { sheetId, dimension: op.kind === "growRows" ? "ROWS" : "COLUMNS", length: op.count } });
        break;
      case "deleteRows":
        op.rows.forEach((n) => batchOf("structure").requests.push({ deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex: n - 1, endIndex: n } } }));
        break;
    }
  }

  for (const batch of batches) {
    if (batch.kind === "values") {
      await googleFetch(`${SHEETS}/${spreadsheetId}/values:batchUpdate`, {
        method: "POST", body: JSON.stringify({ valueInputOption: "USER_ENTERED", data: batch.data }),
      });
    } else {
      await googleFetch(`${SHEETS}/${spreadsheetId}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: batch.requests }) });
    }
  }
}

function boldHeader(sheetId: number): Request {
  return {
    repeatCell: {
      range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
      cell: { userEnteredFormat: { textFormat: { bold: true } } },
      fields: "userEnteredFormat.textFormat.bold",
    },
  };
}

/** A new RentBook spreadsheet in the person's Drive, with every tab and header ready.
 * Returns its id. */
export async function createSpreadsheet(title: string): Promise<string> {
  const sheets = ALL_TABS.map((key, i) => ({
    properties: { sheetId: i + 1, title: TAB_NAMES[key], gridProperties: { rowCount: 1000, columnCount: Math.max(26, COLUMNS[key].length), frozenRowCount: 1 } },
    data: [{
      startRow: 0, startColumn: 0,
      rowData: [{ values: COLUMNS[key].map((h) => ({ userEnteredValue: { stringValue: h }, userEnteredFormat: { textFormat: { bold: true } } })) }],
    }],
  }));
  const created = await googleFetch<{ spreadsheetId: string }>(SHEETS, {
    method: "POST",
    body: JSON.stringify({ properties: { title, locale: "en_IN", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata" }, sheets }),
  });
  return created.spreadsheetId;
}
