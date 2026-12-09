/* Locking a tenant's form so only the owner's Sheet can open it.
 *
 * Each RentBook has a key pair (ECDH P-256). The public half goes in the form link; the
 * secret half stays in the owner's Sheet (Settings tab). The tenant's phone makes a
 * one-time key pair, agrees a key with the owner's public key and encrypts the form with
 * AES-256-GCM, so the link it sends back can be read only with the owner's secret. Nothing
 * is stored on any server: the locked form travels inside the link (#fragment) on WhatsApp.
 *
 * Packed as: version (1) · compressed? (1) · one-time public key (65) · iv (12) · ciphertext.
 */

const CURVE = { name: "ECDH", namedCurve: "P-256" } as const;
const VERSION = 1;
const PUBLIC_KEY_BYTES = 65;
const IV_BYTES = 12;

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** A new key pair for a RentBook: the public key (for links) and the secret (for the Sheet). */
export async function makeInviteKeys(): Promise<{ publicKey: string; secret: string }> {
  const pair = await crypto.subtle.generateKey(CURVE, true, ["deriveKey"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  return { publicKey: toBase64Url(raw), secret: JSON.stringify(jwk) };
}

function aesKey(privateKey: CryptoKey, publicKey: CryptoKey, usage: KeyUsage): Promise<CryptoKey> {
  return crypto.subtle.deriveKey({ name: "ECDH", public: publicKey }, privateKey, { name: "AES-GCM", length: 256 }, false, [usage]);
}

async function transform(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Locks `data` (anything JSON) with the owner's public key. */
export async function seal(publicKey: string, data: unknown): Promise<string> {
  const ownerKey = await crypto.subtle.importKey("raw", fromBase64Url(publicKey), CURVE, false, []);
  const once = await crypto.subtle.generateKey(CURVE, true, ["deriveKey"]);
  const key = await aesKey(once.privateKey, ownerKey, "encrypt");
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const compressed = typeof CompressionStream === "function";
  const body = compressed ? await transform(plain, new CompressionStream("deflate-raw")) : plain;
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, body));
  const oncePublic = new Uint8Array(await crypto.subtle.exportKey("raw", once.publicKey));
  const packed = new Uint8Array(2 + PUBLIC_KEY_BYTES + IV_BYTES + cipher.length);
  packed.set([VERSION, compressed ? 1 : 0]);
  packed.set(oncePublic, 2);
  packed.set(iv, 2 + PUBLIC_KEY_BYTES);
  packed.set(cipher, 2 + PUBLIC_KEY_BYTES + IV_BYTES);
  return toBase64Url(packed);
}

/** Opens what `seal` locked, with the Sheet's secret. Throws if it was locked for another
 * RentBook or changed on the way. */
export async function unseal(secret: string, sealed: string): Promise<unknown> {
  const packed = fromBase64Url(sealed);
  if (packed[0] !== VERSION || packed.length < 2 + PUBLIC_KEY_BYTES + IV_BYTES + 16) throw new Error("bad_form");
  const privateKey = await crypto.subtle.importKey("jwk", JSON.parse(secret) as JsonWebKey, CURVE, false, ["deriveKey"]);
  const oncePublic = await crypto.subtle.importKey("raw", packed.slice(2, 2 + PUBLIC_KEY_BYTES), CURVE, false, []);
  const key = await aesKey(privateKey, oncePublic, "decrypt");
  const iv = packed.slice(2 + PUBLIC_KEY_BYTES, 2 + PUBLIC_KEY_BYTES + IV_BYTES);
  const body = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, packed.slice(2 + PUBLIC_KEY_BYTES + IV_BYTES)));
  const plain = packed[1] === 1 ? await transform(body, new DecompressionStream("deflate-raw")) : body;
  return JSON.parse(new TextDecoder().decode(plain));
}
