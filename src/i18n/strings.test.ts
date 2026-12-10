import { describe, expect, it } from "vitest";
import { en, hi } from "./strings";

/** Every leaf of a strings object, as "path" → value. */
function leaves(obj: unknown, path = ""): Record<string, unknown> {
  if (typeof obj !== "object" || obj === null || Array.isArray(obj)) return { [path]: obj };
  return Object.entries(obj).reduce((acc, [k, v]) => ({ ...acc, ...leaves(v, path ? `${path}.${k}` : k) }), {});
}

describe("translations", () => {
  const enLeaves = leaves(en);
  const hiLeaves = leaves(hi);

  it("Hindi has every English key and nothing extra", () => {
    expect(Object.keys(hiLeaves).sort()).toEqual(Object.keys(enLeaves).sort());
  });

  it("no translation is empty, and functions give text", () => {
    for (const [path, value] of Object.entries(hiLeaves)) {
      const text = typeof value === "function" ? (value as (...a: unknown[]) => string)(2, 5) : value;
      if (Array.isArray(text)) {
        expect(text, path).toHaveLength((enLeaves[path] as unknown[]).length);
        text.forEach((item) => expect(String(item).trim(), path).not.toBe(""));
      }
      else expect(String(text).trim(), path).not.toBe("");
    }
  });
});
