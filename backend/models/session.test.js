import assert from "node:assert/strict";
import test from "node:test";
import { hashToken, sessionIsActive, sessionRecord, SESSION_TTL_MS } from "./session.js";

test("a session token is not the user id and only its hash is stored", () => {
  const { token, document } = sessionRecord("user-123", 1_700_000_000_000);
  assert.notEqual(token, "user-123");
  assert.equal(token.includes("user-123"), false);
  assert.equal(document.userId, "user-123");
  assert.equal(document.tokenHash, hashToken(token));
  assert.equal(Object.hasOwn(document, "token"), false);
  assert.equal(document.expiresAt.getTime() - document.createdAt.getTime(), SESSION_TTL_MS);
});

test("the same token always hashes the same and a different token does not", () => {
  assert.equal(hashToken("abc"), hashToken("abc"));
  assert.notEqual(hashToken("abc"), hashToken("abd"));
});

test("an expired or incomplete session is not active", () => {
  const { document } = sessionRecord("user-123", 1_000);
  assert.equal(sessionIsActive(document, 1_000 + SESSION_TTL_MS - 1), true);
  assert.equal(sessionIsActive(document, 1_000 + SESSION_TTL_MS), false);
  assert.equal(sessionIsActive(null), false);
  assert.equal(sessionIsActive({ tokenHash: "x", userId: "y" }), false);
});
