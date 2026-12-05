import { describe, expect, it } from "vitest";
import { compareVersions, RELEASES, releasesSince } from "./releases";

describe("RELEASES (what's new)", () => {
  it("is newest first, with each version higher than the one below it", () => {
    for (let i = 1; i < RELEASES.length; i++) {
      expect(compareVersions(RELEASES[i - 1].version, RELEASES[i].version), RELEASES[i - 1].version).toBe(1);
    }
  });

  it("has a real date, a version like 1.2.0 and at least one line per entry", () => {
    for (const r of RELEASES) {
      expect(r.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(new Date(r.date).getTime())).toBe(false);
      expect(r.notes.en.length).toBeGreaterThan(0);
      for (const line of [...r.notes.en, ...(r.notes.hi ?? [])]) expect(line.trim()).not.toBe("");
    }
  });

  it("has a Hindi line for every English line when Hindi is given", () => {
    for (const r of RELEASES) if (r.notes.hi) expect(r.notes.hi.length, r.version).toBe(r.notes.en.length);
  });
});

describe("versions", () => {
  it.each([
    ["1.10.0", "1.9.2", 1],
    ["1.2.0", "1.2.0", 0],
    ["1.2", "1.2.0", 0],
    ["0.9.9", "1.0.0", -1],
  ])("%s vs %s → %s", (a, b, out) => expect(compareVersions(a, b)).toBe(out));

  it("lists only what came after the running version", () => {
    const list = [{ version: "1.3.0" }, { version: "1.2.0" }, { version: "1.1.0" }].map((r) => ({ ...r, date: "2026-12-05", notes: { en: ["x"] } }));
    expect(releasesSince(list, "1.1.0").map((r) => r.version)).toEqual(["1.3.0", "1.2.0"]);
    expect(releasesSince(list, "1.3.0")).toEqual([]);
  });
});
