import { createHash, randomBytes } from "node:crypto";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export function sessionRecord(userId, now = Date.now()) {
  const token = newSessionToken();
  return {
    token,
    document: {
      tokenHash: hashToken(token),
      userId: String(userId),
      createdAt: new Date(now),
      expiresAt: new Date(now + SESSION_TTL_MS),
    },
  };
}

export function sessionIsActive(document, now = Date.now()) {
  if (!document?.tokenHash || !document?.userId || !document?.expiresAt) return false;
  return new Date(document.expiresAt).getTime() > now;
}
