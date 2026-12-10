import { describe, expect, it, vi } from "vitest";
import { makeInviteKeys, shortKey, unseal } from "../../lib/sealed";
import { filledFormLink, inviteFromHash, inviteLink, sealedFromHash } from "./inviteLinks";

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
    const back = await filledFormLink(invite, { Name: "Asha" });
    const opened = (await unseal(keys.secret, sealedFromHash(back.slice(back.indexOf("#")))!)) as { tenant: { Name: string } };
    expect(opened.tenant.Name).toBe("Asha");
  });

  it("still opens links in the old format", () => {
    expect(inviteFromHash("#k=abc&r=R1&n=Room+1&h=Home&o=Owner&w=919876543210"))
      .toEqual({ key: "abc", roomId: "R1", room: "Room 1", property: "Home", owner: "Owner", phone: "919876543210" });
    expect(inviteFromHash("#")).toBeNull();
  });
});
