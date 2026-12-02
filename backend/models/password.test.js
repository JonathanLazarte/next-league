import assert from "node:assert/strict";
import test from "node:test";
import { checkPassword, hashPassword, isPasswordHash, passwordLengthError } from "./password.js";

test("a new password is stored as a scrypt hash, not as the text", async () => {
  const first = await hashPassword("clave-larga");
  const second = await hashPassword("clave-larga");
  assert.equal(isPasswordHash(first), true);
  assert.equal(first.includes("clave-larga"), false);
  assert.notEqual(first, second);
  assert.equal((await checkPassword("clave-larga", first)).ok, true);
  assert.equal((await checkPassword("otra-clave", first)).ok, false);
  assert.equal((await checkPassword("clave-larga", first)).upgrade, false);
});

test("a legacy plaintext password matches once and asks to be upgraded", async () => {
  const match = await checkPassword("vieja", "vieja");
  assert.deepEqual(match, { ok: true, upgrade: true });
  assert.equal((await checkPassword("vieja", "nueva")).ok, false);
  assert.equal((await checkPassword("corta", "mas-larga")).upgrade, false);
});

test("registration rejects passwords outside 8 to 128 characters", () => {
  assert.equal(passwordLengthError("1234567"), "La contraseña debe tener al menos 8 caracteres");
  assert.equal(passwordLengthError("12345678"), null);
  assert.equal(passwordLengthError("x".repeat(129)) !== null, true);
});
