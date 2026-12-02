export function sessionHeaders(token: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function readSessionToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function rememberSessionCookie(token: string) {
  if (typeof window === "undefined" || !token) return Promise.resolve();
  return fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  }).catch(() => undefined);
}

export function clearSessionCookie() {
  if (typeof window === "undefined") return Promise.resolve();
  return fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
}
