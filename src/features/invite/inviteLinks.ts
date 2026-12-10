/* The two links of the tenant form (short paths j and i; join and import still open):
 *   j#…       the owner sends this to a tenant: which room, who to send the form back to,
 *             and the public key to lock it with. Opens the form, no sign-in needed.
 *             Kept short: j#<key>/<roomId>/<whatsapp>/<room>/<owner>, the key compressed.
 *   i#…       the tenant's phone sends this back to the owner: the filled-in form, locked
 *             so only the owner's Sheet can open it. Kept short: the answers go as a list
 *             in FORM_FIELDS order, not as named fields.
 * Everything is in the #fragment, which browsers never send to any server. */
import type { NewTenant } from "../../api/actions";
import type { TenantField } from "../../data/types";
import { whatsappNumber } from "../../lib/contact";
import { seal, shortKey, unseal } from "../../lib/sealed";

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

/** The answers a tenant's form sends, in this order. Never reorder or remove: forms already
 * sent are read by position. New fields go at the end. */
export const FORM_FIELDS: TenantField[] = [
  "Name", "Phone", "Phone 2", "Email", "Aadhaar", "Address", "City", "Purpose", "College",
  "Guardian name", "Guardian relation", "Guardian phone", "Guardian address",
];

/** A form as the owner reads it. */
export interface FilledForm {
  roomId: string;
  room: string;
  tenant: NewTenant;
  /** "2026-12-09T14:05:00.000Z" */
  sentAt: string;
}

const base = () => `${location.origin}${import.meta.env.BASE_URL}`;

export function inviteLink(invite: Invite): string {
  const parts = [shortKey(invite.key), invite.roomId, whatsappNumber(invite.phone) ?? "", invite.room, invite.owner];
  return `${base()}j#${parts.map(encodeURIComponent).join("/")}`;
}

export function inviteFromHash(hash: string): Invite | null {
  const text = hash.replace(/^#/, "");
  // Links sent before the short form: join#k=…&r=…&n=…&h=…&o=…&w=…
  if (text.startsWith("k=")) {
    const p = new URLSearchParams(text);
    const key = p.get("k");
    const roomId = p.get("r");
    if (!key || !roomId) return null;
    return { key, roomId, room: p.get("n") ?? "", property: p.get("h") ?? "", owner: p.get("o") ?? "", phone: p.get("w") ?? "" };
  }
  try {
    const [key, roomId, phone = "", room = "", owner = ""] = text.split("/").map(decodeURIComponent);
    if (!key || !roomId) return null;
    return { key, roomId, room, property: "", owner, phone };
  } catch {
    return null;
  }
}

/** Locked and sent as [roomId, minutes since 1970 (base 36), ...answers]. */
export async function filledFormLink(invite: Invite, tenant: NewTenant): Promise<string> {
  const answers = FORM_FIELDS.map((f) => tenant[f] ?? "");
  while (answers.length && !answers[answers.length - 1]) answers.pop();
  const sentAt = Math.floor(Date.now() / 60000).toString(36);
  return `${base()}i#${await seal(invite.key, [invite.roomId, sentAt, ...answers])}`;
}

export function sealedFromHash(hash: string): string | null {
  const text = hash.replace(/^#/, "");
  if (text.startsWith("d=")) return new URLSearchParams(text).get("d"); // links sent before the short form
  return /^[A-Za-z0-9_-]{20,}$/.test(text) ? text : null;
}

export async function openFilledForm(secret: string, sealed: string): Promise<FilledForm> {
  const opened = await unseal(secret, sealed);
  if (Array.isArray(opened)) {
    const [roomId, sentAt, ...answers] = opened as unknown[];
    if (typeof roomId !== "string" || typeof sentAt !== "string" || answers.some((a) => typeof a !== "string")) throw new Error("bad_form");
    const tenant: NewTenant = { "Filled by": "Tenant" };
    (answers as string[]).forEach((value, i) => {
      if (value && FORM_FIELDS[i]) tenant[FORM_FIELDS[i]] = value;
    });
    return { roomId, room: "", tenant, sentAt: new Date(parseInt(sentAt, 36) * 60000).toISOString() };
  }
  // Forms sent before the short form: { v: 1, roomId, room, tenant, sentAt }
  const form = opened as Partial<FilledForm & { v: number }>;
  if (form?.v !== 1 || !form.tenant || typeof form.tenant !== "object") throw new Error("bad_form");
  return { roomId: form.roomId ?? "", room: form.room ?? "", tenant: form.tenant, sentAt: form.sentAt ?? "" };
}
