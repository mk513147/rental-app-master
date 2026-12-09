import { describe, expect, it } from "vitest";
import { fromBase64Url, makeInviteKeys, seal, toBase64Url, unseal } from "./sealed";

describe("tenant form locking", () => {
  it("opens with the owner's secret and gives back the same details", async () => {
    const keys = await makeInviteKeys();
    const form = { r: "R1", t: { Name: "Asha Kumari", Aadhaar: "1234 5678 9012", Address: "गाँव, ज़िला" } };
    const sealed = await seal(keys.publicKey, form);
    expect(sealed).not.toContain("Asha");
    expect(await unseal(keys.secret, sealed)).toEqual(form);
  });

  it("can't be opened by another RentBook, or after being changed", async () => {
    const mine = await makeInviteKeys();
    const other = await makeInviteKeys();
    const sealed = await seal(mine.publicKey, { Name: "X" });
    await expect(unseal(other.secret, sealed)).rejects.toThrow();
    const bytes = fromBase64Url(sealed);
    bytes[bytes.length - 1] ^= 1;
    await expect(unseal(mine.secret, toBase64Url(bytes))).rejects.toThrow();
  });

  it("stays short enough for a WhatsApp link", async () => {
    const keys = await makeInviteKeys();
    const long = Object.fromEntries(Array.from({ length: 26 }, (_, i) => [`Field ${i}`, "Some typical value 12345"]));
    expect((await seal(keys.publicKey, long)).length).toBeLessThan(2500);
  });
});
