import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;
const MAX_MEMORY = 32 * 1024 * 1024;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export function passwordLengthError(password) {
  const value = String(password ?? "");
  if (value.length < PASSWORD_MIN_LENGTH) return "La contraseña debe tener al menos 8 caracteres";
  if (value.length > PASSWORD_MAX_LENGTH) return "La contraseña es demasiado larga";
  return null;
}

export function isPasswordHash(stored) {
  return typeof stored === "string" && stored.startsWith("scrypt$");
}

export async function hashPassword(password) {
  const salt = randomBytes(SALT_LENGTH);
  const derived = await scryptAsync(String(password), salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAX_MEMORY,
  });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64url"),
    Buffer.from(derived).toString("base64url"),
  ].join("$");
}

async function verifyScrypt(password, stored) {
  const [, n, r, p, saltText, hashText] = stored.split("$");
  const salt = Buffer.from(saltText, "base64url");
  const expected = Buffer.from(hashText, "base64url");
  if (!salt.length || !expected.length) return false;
  const actual = Buffer.from(await scryptAsync(String(password), salt, expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAX_MEMORY,
  }));
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export async function checkPassword(password, stored) {
  if (typeof stored !== "string" || stored.length === 0) return { ok: false, upgrade: false };
  if (!isPasswordHash(stored)) {
    const given = Buffer.from(String(password ?? ""));
    const saved = Buffer.from(stored);
    const ok = given.length === saved.length && timingSafeEqual(given, saved);
    return { ok, upgrade: ok };
  }
  try {
    return { ok: await verifyScrypt(password, stored), upgrade: false };
  } catch {
    return { ok: false, upgrade: false };
  }
}
