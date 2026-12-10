/* Locking a tenant's form so only the owner's Sheet can open it.
 *
 * Each RentBook has a key pair (ECDH P-256). The public half goes in the form link; the
 * secret half stays in the owner's Sheet (Settings tab). The tenant's phone makes a
 * one-time key pair, agrees a key with the owner's public key and encrypts the form with
 * AES-256-GCM, so the link it sends back can be read only with the owner's secret. Nothing
 * is stored on any server: the locked form travels inside the link (#fragment) on WhatsApp.
 *
 * Packed (version 2, kept short for WhatsApp):
 *   kind (1: 2 = deflated, 3 = plain) · one-time public key, compressed (33) · ciphertext.
 * The AES key comes from a one-time key pair, so it locks exactly one message and the
 * GCM nonce can safely be all zeros instead of 12 more bytes in the link.
 * Version 1 links (still opened): 1 · compressed? (1) · public key (65) · iv (12) · ciphertext.
 */

const CURVE = { name: "ECDH", namedCurve: "P-256" } as const;
const PUBLIC_KEY_BYTES = 65;
const SHORT_KEY_BYTES = 33;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const DEFLATED = 2;
const PLAIN = 3;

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

/* P-256 public keys travel compressed (33 bytes, not 65) to keep the form link short.
 * WebCrypto only imports the uncompressed form, so the y coordinate is worked out here. */
const P = BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff");
const B = BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b");

const toBig = (bytes: Uint8Array) => BigInt("0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""));
const fromBig = (n: bigint) => Uint8Array.from(n.toString(16).padStart(64, "0").match(/../g)!, (h) => parseInt(h, 16));

function powMod(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n;
  base %= mod;
  for (; exp > 0n; exp >>= 1n, base = (base * base) % mod) if (exp & 1n) result = (result * base) % mod;
  return result;
}

/** 65-byte uncompressed key → 33-byte compressed. */
export function compressKey(raw: Uint8Array): Uint8Array {
  if (raw.length !== PUBLIC_KEY_BYTES || raw[0] !== 4) return raw;
  const out = new Uint8Array(33);
  out[0] = 2 + (raw[64] & 1);
  out.set(raw.subarray(1, 33), 1);
  return out;
}

/** 33-byte compressed key → 65-byte uncompressed (anything else is returned as it is). */
export function decompressKey(key: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  if (key.length !== 33 || (key[0] !== 2 && key[0] !== 3)) return key;
  const x = toBig(key.subarray(1));
  const ySquared = (((x * x) % P) * x - 3n * x + B) % P;
  let y = powMod((ySquared + P) % P, (P + 1n) / 4n, P);
  if (Number(y & 1n) !== (key[0] & 1)) y = P - y;
  const out = new Uint8Array(PUBLIC_KEY_BYTES);
  out[0] = 4;
  out.set(key.subarray(1), 1);
  out.set(fromBig(y), 33);
  return out;
}

/** Shortens a stored public key (base64url) for a link. */
export const shortKey = (publicKey: string): string => toBase64Url(compressKey(fromBase64Url(publicKey)));

/** Locks `data` (anything JSON) with the owner's public key. */
export async function seal(publicKey: string, data: unknown): Promise<string> {
  const ownerKey = await crypto.subtle.importKey("raw", decompressKey(fromBase64Url(publicKey)), CURVE, false, []);
  const once = await crypto.subtle.generateKey(CURVE, true, ["deriveKey"]);
  const key = await aesKey(once.privateKey, ownerKey, "encrypt");
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const deflate = typeof CompressionStream === "function";
  const body = deflate ? await transform(plain, new CompressionStream("deflate-raw")) : plain;
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: new Uint8Array(IV_BYTES) }, key, body));
  const oncePublic = compressKey(new Uint8Array(await crypto.subtle.exportKey("raw", once.publicKey)));
  const packed = new Uint8Array(1 + SHORT_KEY_BYTES + cipher.length);
  packed[0] = deflate ? DEFLATED : PLAIN;
  packed.set(oncePublic, 1);
  packed.set(cipher, 1 + SHORT_KEY_BYTES);
  return toBase64Url(packed);
}

/** Opens what `seal` locked, with the Sheet's secret. Throws if it was locked for another
 * RentBook or changed on the way. */
export async function unseal(secret: string, sealed: string): Promise<unknown> {
  const packed = fromBase64Url(sealed);
  let publicKey: Uint8Array<ArrayBuffer>, iv: Uint8Array<ArrayBuffer>, cipher: Uint8Array<ArrayBuffer>, deflated: boolean;
  if (packed[0] === DEFLATED || packed[0] === PLAIN) {
    if (packed.length < 1 + SHORT_KEY_BYTES + TAG_BYTES) throw new Error("bad_form");
    publicKey = decompressKey(packed.slice(1, 1 + SHORT_KEY_BYTES));
    iv = new Uint8Array(IV_BYTES);
    cipher = packed.slice(1 + SHORT_KEY_BYTES);
    deflated = packed[0] === DEFLATED;
  } else if (packed[0] === 1 && packed.length >= 2 + PUBLIC_KEY_BYTES + IV_BYTES + TAG_BYTES) {
    publicKey = packed.slice(2, 2 + PUBLIC_KEY_BYTES);
    iv = packed.slice(2 + PUBLIC_KEY_BYTES, 2 + PUBLIC_KEY_BYTES + IV_BYTES);
    cipher = packed.slice(2 + PUBLIC_KEY_BYTES + IV_BYTES);
    deflated = packed[1] === 1;
  } else {
    throw new Error("bad_form");
  }
  const privateKey = await crypto.subtle.importKey("jwk", JSON.parse(secret) as JsonWebKey, CURVE, false, ["deriveKey"]);
  const oncePublic = await crypto.subtle.importKey("raw", publicKey, CURVE, false, []);
  const key = await aesKey(privateKey, oncePublic, "decrypt");
  const body = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher));
  const plain = deflated ? await transform(body, new DecompressionStream("deflate-raw")) : body;
  return JSON.parse(new TextDecoder().decode(plain));
}
