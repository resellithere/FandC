import crypto from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const saltHex = parts[4];
  const expectedHex = parts[5];
  if (!N || !r || !p || !saltHex || !expectedHex) {
    return false;
  }

  try {
    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(expectedHex, "hex");
    if (salt.length < 16 || expected.length !== SCRYPT_KEYLEN) {
      return false;
    }
    const derived = crypto.scryptSync(password, salt, expected.length, { N, r, p });
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`;
}

export function signCookieToken(rawToken: string, authSecret: string): string {
  const sig = crypto
    .createHmac("sha256", authSecret)
    .update(rawToken)
    .digest("hex");
  return `${rawToken}.${sig}`;
}

export function verifySignedCookieToken(
  signedValue: string,
  authSecret: string
): string | null {
  const dotIdx = signedValue.indexOf(".");
  if (dotIdx === -1) return null;
  const rawToken = signedValue.slice(0, dotIdx);
  const providedSig = signedValue.slice(dotIdx + 1);
  if (!/^[a-f0-9]{64}$/.test(rawToken) || !/^[a-f0-9]{64}$/.test(providedSig)) {
    return null;
  }
  const expectedSig = crypto
    .createHmac("sha256", authSecret)
    .update(rawToken)
    .digest("hex");
  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? rawToken : null;
}
