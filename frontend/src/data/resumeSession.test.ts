import { configureStore, type Middleware } from "@reduxjs/toolkit";
import type { AppDispatch } from "@/redux/store";
import authReducer, { hydrateGuestSnapshot, logout } from "@/redux/slices/authSlice";
import userReducer from "@/redux/slices/userSlice";
import { readGuestSnapshot } from "@/data/guestSnapshot";
import { resumeOfflineSession, uniqueTokens } from "@/data/resumeSession";

const CACHED = "cached-session-token-0123456789";
const COOKIE = "cookie-session-token-0123456789";
const GUEST_SESSION = "guest-session-token-0123456789";

function jsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function mockApi(handler: (url: string) => { status: number; body: unknown } | "down") {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/session")) return jsonResponse(200, { ok: true });
    const result = handler(url);
    if (result === "down") throw new Error("TypeError: Failed to fetch");
    return jsonResponse(result.status, result.body);
  }) as jest.Mock;
}

function createStore() {
  const types: string[] = [];
  let openedLogin = false;
  const spy: Middleware = () => (next) => (action) => {
    const typed = action as { type?: string };
    if (typed.type) types.push(typed.type);
    const result = next(action);
    const auth = store.getState().auth;
    if (!auth.isAuthenticated && !auth.offline && !auth.loading) openedLogin = true;
    return result;
  };
  const store = configureStore({
    reducer: { auth: authReducer, user: userReducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(spy),
  });
  store.dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
  return {
    store,
    dispatch: store.dispatch as AppDispatch,
    types,
    openedLogin: () => openedLogin,
  };
}

describe("resumeOfflineSession", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("keeps the cached token ahead of the cookie", () => {
    expect(uniqueTokens(CACHED, COOKIE)).toEqual([CACHED, COOKIE]);
    expect(uniqueTokens(CACHED, CACHED)).toEqual([CACHED]);
    expect(uniqueTokens(null, COOKIE)).toEqual([COOKIE]);
    expect(uniqueTokens(null, null)).toEqual([]);
  });

  test("restores the cached account when verify succeeds", async () => {
    const harness = createStore();
    const user = { ...readGuestSnapshot().user, alias: "CuentaCacheada", BE: 77 };
    mockApi((url) => {
      if (url.includes("/auth/verify")) return { status: 200, body: { token: CACHED, user } };
      throw new Error(url);
    });

    const outcome = await resumeOfflineSession(harness.dispatch, [CACHED]);

    expect(outcome).toBe("restored");
    expect(harness.store.getState().auth.offline).toBe(false);
    expect(harness.store.getState().auth.isAuthenticated).toBe(true);
    expect(harness.store.getState().auth.token).toBe(CACHED);
    expect(harness.store.getState().user.alias).toBe("CuentaCacheada");
    expect(harness.types).not.toContain(logout.type);
    expect(harness.types.some((type) => type.startsWith("auth/loginGuest"))).toBe(false);
    expect(harness.openedLogin()).toBe(false);
  });

  test("enters as guest when the saved session is rejected", async () => {
    const harness = createStore();
    localStorage.setItem("token", CACHED);
    const guest = { ...readGuestSnapshot().user, alias: "Invitado" };
    mockApi((url) => {
      if (url.includes("/auth/verify")) return { status: 401, body: { error: "unauthorized" } };
      if (url.includes("/auth/guest")) return { status: 200, body: { token: GUEST_SESSION, user: guest } };
      throw new Error(url);
    });

    const outcome = await resumeOfflineSession(harness.dispatch, [CACHED]);

    expect(outcome).toBe("guest");
    expect(harness.store.getState().auth.offline).toBe(false);
    expect(harness.store.getState().auth.isAuthenticated).toBe(true);
    expect(harness.store.getState().auth.token).toBe(GUEST_SESSION);
    expect(localStorage.getItem("token")).toBe(GUEST_SESSION);
    expect(harness.types).not.toContain(logout.type);
    expect(harness.openedLogin()).toBe(false);
  });

  test("enters as guest when nothing is cached", async () => {
    const harness = createStore();
    const guest = { ...readGuestSnapshot().user, alias: "Invitado" };
    mockApi((url) => {
      if (url.includes("/auth/guest")) return { status: 200, body: { token: GUEST_SESSION, user: guest } };
      throw new Error(url);
    });

    const outcome = await resumeOfflineSession(harness.dispatch, []);

    expect(outcome).toBe("guest");
    expect(harness.store.getState().auth.isAuthenticated).toBe(true);
    expect(harness.store.getState().auth.offline).toBe(false);
    expect(harness.openedLogin()).toBe(false);
  });

  test("stays offline when the api is still down", async () => {
    const harness = createStore();
    localStorage.setItem("token", CACHED);
    mockApi(() => "down");

    const outcome = await resumeOfflineSession(harness.dispatch, [CACHED]);

    expect(outcome).toBe("retry");
    expect(harness.store.getState().auth.offline).toBe(true);
    expect(harness.store.getState().auth.isAuthenticated).toBe(true);
    expect(localStorage.getItem("token")).toBe(CACHED);
    expect(harness.types.some((type) => type.startsWith("auth/loginGuest"))).toBe(false);
    expect(harness.openedLogin()).toBe(false);
  });

  test("tries the cookie after the cached token is rejected", async () => {
    const harness = createStore();
    const user = { ...readGuestSnapshot().user, alias: "DesdeCookie", BE: 9 };
    const verified: string[] = [];
    mockApi((url) => {
      if (!url.includes("/auth/verify")) throw new Error(url);
      const token = localStorage.getItem("token");
      verified.push(token ?? "");
      if (token === CACHED) return { status: 401, body: { error: "unauthorized" } };
      return { status: 200, body: { token: COOKIE, user } };
    });

    const outcome = await resumeOfflineSession(harness.dispatch, uniqueTokens(CACHED, COOKIE));

    expect(outcome).toBe("restored");
    expect(verified).toEqual([CACHED, COOKIE]);
    expect(harness.store.getState().auth.token).toBe(COOKIE);
    expect(harness.store.getState().user.alias).toBe("DesdeCookie");
    expect(harness.types).not.toContain(logout.type);
    expect(harness.openedLogin()).toBe(false);
  });
});
