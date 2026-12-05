import { describe, expect, it } from "vitest";
import { cleanNumberInput, parseNumberInput } from "./format";

describe("cleanNumberInput", () => {
  it.each([
    ["kausdjaij", 0, ""],
    ["6000abc", 0, "6000"],
    ["₹6,000", 0, "6000"],
    ["12.5", 0, "125"],
    ["१२३४", 0, "1234"],
    ["007", 0, "7"],
    ["0", 0, "0"],
    ["123456789", 0, "1234567"],
  ])("whole numbers: %s → %s", (text, decimals, out) => expect(cleanNumberInput(text, decimals, 7)).toBe(out));

  it.each([
    ["7.5", "7.5"],
    ["7.", "7."],
    [".5", "0.5"],
    ["7.555", "7.55"],
    ["7.5.5", "7.55"],
    ["1,234.50 kWh", "1234.50"],
  ])("decimals: %s → %s", (text, out) => expect(cleanNumberInput(text, 2)).toBe(out));

  it("always gives something parseNumberInput reads as a number or empty", () => {
    for (const text of ["", "abc", "₹", ".", "1.", "x1y2.z3"]) {
      const value = parseNumberInput(cleanNumberInput(text, 2));
      expect(value === null || Number.isFinite(value)).toBe(true);
    }
  });
});
