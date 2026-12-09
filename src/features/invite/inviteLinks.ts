/* The two links of the tenant form:
 *   join#…    the owner sends this to a tenant: which room, who to send the form back to,
 *             and the public key to lock it with. Opens the form, no sign-in needed.
 *   import#d= the tenant's phone sends this back to the owner: the filled-in form, locked
 *             so only the owner's Sheet can open it.
 * Everything is in the #fragment, which browsers never send to any server. */
import type { NewTenant } from "../../api/actions";
import { whatsappNumber } from "../../lib/contact";
import { seal, unseal } from "../../lib/sealed";

export interface Invite {
  /** The RentBook's public key. */
  key: string;
  roomId: string;
  room: string;
  property: string;
  owner: string;
  /** The owner's WhatsApp number (digits with country code), where the form goes. */
  phone: string;
}

/** What the tenant's phone locks and sends. */
export interface FilledForm {
  v: 1;
  roomId: string;
  room: string;
  tenant: NewTenant;
  /** "2026-12-09T14:05:00.000Z" */
  sentAt: string;
}

const base = () => `${location.origin}${import.meta.env.BASE_URL}`;

export function inviteLink(invite: Invite): string {
  const params = new URLSearchParams({ k: invite.key, r: invite.roomId, n: invite.room, h: invite.property, o: invite.owner, w: whatsappNumber(invite.phone) ?? "" });
  return `${base()}join#${params}`;
}

export function inviteFromHash(hash: string): Invite | null {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const key = p.get("k");
  const roomId = p.get("r");
  if (!key || !roomId) return null;
  return { key, roomId, room: p.get("n") ?? "", property: p.get("h") ?? "", owner: p.get("o") ?? "", phone: p.get("w") ?? "" };
}

export async function filledFormLink(invite: Invite, tenant: NewTenant): Promise<string> {
  const form: FilledForm = { v: 1, roomId: invite.roomId, room: invite.room, tenant, sentAt: new Date().toISOString() };
  return `${base()}import#d=${await seal(invite.key, form)}`;
}

export function sealedFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get("d");
}

export async function openFilledForm(secret: string, sealed: string): Promise<FilledForm> {
  const form = (await unseal(secret, sealed)) as Partial<FilledForm>;
  if (form?.v !== 1 || !form.tenant || typeof form.tenant !== "object") throw new Error("bad_form");
  return form as FilledForm;
}
