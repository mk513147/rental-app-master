import { describe, expect, it, vi } from "vitest";
import { makeInviteKeys, seal, shortKey } from "../../lib/sealed";
import { filledFormLink, inviteFromHash, inviteLink, openFilledForm, sealedFromHash } from "./inviteLinks";

vi.stubGlobal("location", { origin: "https://example.com" });

describe("tenant form link", () => {
  it("is short and opens to the same invite", async () => {
    const keys = await makeInviteKeys();
    const link = inviteLink({ key: keys.publicKey, roomId: "R12", room: "Room 101 / top", property: "Sharma House", owner: "Rahul Kumar", phone: "98765 43210" });
    const hash = link.slice(link.indexOf("#"));
    expect(hash.length).toBeLessThan(110);
    const invite = inviteFromHash(hash)!;
    expect(invite).toMatchObject({ key: shortKey(keys.publicKey), roomId: "R12", room: "Room 101 / top", owner: "Rahul Kumar" });
    expect(invite.phone).toMatch(/9876543210$/);

    // A form locked with the short key opens with the Sheet's secret.
    const tenant = {
      Name: "Asha Kumari", Phone: "98765 43210", Aadhaar: "1234 5678 9012", Address: "12, Gandhi Nagar, Near Bus Stand, Patna",
      City: "Patna", Purpose: "Study", College: "Patna University",
      "Guardian name": "Ramesh Kumar", "Guardian relation": "Father", "Guardian phone": "91234 56789", "Guardian address": "Village Rampur, Dist. Nalanda",
    };
    const back = await filledFormLink(invite, tenant);
    const sealed = sealedFromHash(back.slice(back.indexOf("#")))!;
    expect(sealed.length).toBeLessThan(300);
    const opened = await openFilledForm(keys.secret, sealed);
    expect(opened.roomId).toBe("R12");
    expect(opened.tenant).toEqual({ ...tenant, "Filled by": "Tenant" });
    expect(Math.abs(Date.parse(opened.sentAt) - Date.now())).toBeLessThan(2 * 60000);
  });

  it("opens forms sent before the short form", async () => {
    const keys = await makeInviteKeys();
    expect(sealedFromHash("#d=abc")).toBe("abc");
    // An old form: a named object (the lock format is read by its first byte).
    const old = await seal(keys.publicKey, { v: 1, roomId: "R1", room: "Room 1", tenant: { Name: "Old" }, sentAt: "2026-12-09T14:05:00.000Z" });
    expect(await openFilledForm(keys.secret, old)).toMatchObject({ roomId: "R1", room: "Room 1", tenant: { Name: "Old" } });
  });


  it("still opens links in the old format", () => {
    expect(inviteFromHash("#k=abc&r=R1&n=Room+1&h=Home&o=Owner&w=919876543210"))
      .toEqual({ key: "abc", roomId: "R1", room: "Room 1", property: "Home", owner: "Owner", phone: "919876543210" });
    expect(inviteFromHash("#")).toBeNull();
  });
});
