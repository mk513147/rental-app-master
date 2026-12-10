import { describe, expect, it } from "vitest";
import { compressKey, decompressKey, fromBase64Url, makeInviteKeys, seal, toBase64Url, unseal } from "./sealed";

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

  it("still opens forms locked the old way (version 1)", async () => {
    const keys = await makeInviteKeys();
    const curve = { name: "ECDH", namedCurve: "P-256" } as const;
    const owner = await crypto.subtle.importKey("raw", fromBase64Url(keys.publicKey), curve, false, []);
    const once = await crypto.subtle.generateKey(curve, true, ["deriveKey"]);
    const aes = await crypto.subtle.deriveKey({ name: "ECDH", public: owner }, once.privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(JSON.stringify({ Name: "Old" }))));
    const raw = new Uint8Array(await crypto.subtle.exportKey("raw", once.publicKey));
    const packed = new Uint8Array([1, 0, ...raw, ...iv, ...cipher]);
    expect(await unseal(keys.secret, toBase64Url(packed))).toEqual({ Name: "Old" });
  });

  it("round-trips compressed public keys", async () => {
    for (let i = 0; i < 5; i++) {
      const { publicKey } = await makeInviteKeys();
      const raw = fromBase64Url(publicKey);
      expect(decompressKey(compressKey(raw) as Uint8Array<ArrayBuffer>)).toEqual(raw);
    }
  });
});
