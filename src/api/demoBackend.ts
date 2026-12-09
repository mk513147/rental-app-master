/* Dev builds without Google keys: a made-up RentBook kept in this browser's storage, run
 * through the same engine as the real Sheet. Never part of the published app. */
import type { Me } from "../data/types";
import { seedDemo } from "./devSeed";
import { Book, type Op, type Snapshot } from "./engine";
import { MemorySheet } from "./memorySheet";

const KEY = "rentbook_demo_sheet_v1";
const DELAY_MS = 250;

function load(): MemorySheet {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return new MemorySheet(JSON.parse(raw) as Snapshot);
  } catch {
    // start fresh
  }
  const sheet = MemorySheet.empty();
  seedDemo((action) => {
    const book = new Book(sheet.snapshot(), "Demo Owner");
    book.run(action);
    sheet.apply(book.ops);
    return book.load();
  });
  save(sheet);
  return sheet;
}

function save(sheet: MemorySheet): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(sheet.snapshot()));
  } catch {
    // storage full: changes last until reload
  }
}

let sheet: MemorySheet | null = null;
const wait = () => new Promise((r) => setTimeout(r, DELAY_MS));

export const demoBackend = {
  async read(): Promise<Snapshot> {
    await wait();
    sheet ??= load();
    return sheet.snapshot();
  },
  async apply(_snapshot: Snapshot, ops: Op[]): Promise<void> {
    await wait();
    sheet ??= load();
    sheet.apply(ops);
    save(sheet);
  },
  async me(): Promise<Me> {
    return { Name: "Demo Owner", Email: "demo@example.com", Role: "Owner" };
  },
};
