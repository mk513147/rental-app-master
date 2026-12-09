/* An in-memory spreadsheet that takes the same ops as the real one and gives snapshots in
 * the same shape as the Sheets API (values as typed with USER_ENTERED: a leading apostrophe
 * marks text and is dropped, an ISO date becomes a date serial, formulas are kept as text).
 * Used by the tests and by dev builds without Google keys. */
import type { Op, Snapshot, TabSnapshot } from "./engine";
import { COLUMNS, type Cell, type TabKey } from "./schema";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/;

function typed(value: string | number): Cell {
  if (typeof value === "number") return value;
  if (value.startsWith("'")) return value.slice(1);
  const date = ISO_DATE.exec(value);
  if (date) {
    const [, y, m, d, hh = "0", mm = "0"] = date;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm)) / 86400000 + 25569;
  }
  return value === "" ? "" : value;
}

export class MemorySheet {
  tabs: Partial<Record<TabKey, TabSnapshot>> = {};

  constructor(initial?: Snapshot) {
    if (initial) this.tabs = structuredClone(initial);
  }

  /** A copy, with trailing empty rows and cells trimmed like the API does. */
  snapshot(): Snapshot {
    const copy = structuredClone(this.tabs);
    Object.values(copy).forEach((tab) => {
      if (!tab) return;
      tab.values = tab.values.map((row) => {
        const r = [...(row ?? [])];
        while (r.length && (r[r.length - 1] === "" || r[r.length - 1] === null || r[r.length - 1] === undefined)) r.pop();
        return r;
      });
      while (tab.values.length && !tab.values[tab.values.length - 1].length) tab.values.pop();
    });
    return copy;
  }

  apply(ops: Op[]): void {
    for (const op of ops) {
      const tab = this.tabs[op.tab];
      if (op.kind === "addTab") {
        this.tabs[op.tab] = { sheetId: op.sheetId, rowCount: 1000, columnCount: op.columns, values: [] };
        continue;
      }
      if (!tab) throw new Error(`No tab ${op.tab}`);
      switch (op.kind) {
        case "growRows": tab.rowCount += op.count; break;
        case "growColumns": tab.columnCount += op.count; break;
        case "deleteRows":
          op.rows.forEach((n) => tab.values.splice(n - 1, 1));
          tab.rowCount -= op.rows.length;
          break;
        case "values":
          op.values.forEach((line, r) => {
            const rowIndex = op.row - 1 + r;
            if (rowIndex >= tab.rowCount) throw new Error(`Row ${rowIndex + 1} is past the end of ${op.tab}`);
            if (op.column - 1 + line.length > tab.columnCount) throw new Error(`Column past the end of ${op.tab}`);
            while (tab.values.length <= rowIndex) tab.values.push([]);
            const row = tab.values[rowIndex];
            line.forEach((v, c) => (row[op.column - 1 + c] = typed(v)));
          });
          break;
      }
    }
  }

  /** The raw cells of a tab, for tests. */
  cells(tab: TabKey): Cell[][] {
    return this.tabs[tab]?.values ?? [];
  }

  /** A sheet with every tab made, as a new RentBook gets it. */
  static empty(): MemorySheet {
    const sheet = new MemorySheet();
    (Object.keys(COLUMNS) as TabKey[]).forEach((key, i) => {
      sheet.tabs[key] = { sheetId: i + 1, rowCount: 1000, columnCount: Math.max(26, COLUMNS[key].length), values: [COLUMNS[key]] };
    });
    return sheet;
  }
}
