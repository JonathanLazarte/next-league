import { configureStore } from "@reduxjs/toolkit";
import authReducer, { hydrateGuestSnapshot, syncSession } from "@/redux/slices/authSlice";
import userReducer from "@/redux/slices/userSlice";
import championsReducer from "@/redux/slices/userChampionsSlice";
import {
  GUEST_ID,
  isServerDownMessage,
  readGuestSnapshot,
  rememberGuestAccount,
} from "@/data/guestSnapshot";

describe("guest snapshot", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("a network failure matches and a 401 message does not", () => {
    expect(isServerDownMessage("down")).toBe(true);
    expect(isServerDownMessage("TypeError: Failed to fetch")).toBe(true);
    expect(isServerDownMessage("Servidor desplegándose")).toBe(true);
    expect(isServerDownMessage("AbortError: The operation was aborted")).toBe(true);
    expect(isServerDownMessage("TimeoutError: signal timed out")).toBe(true);
    expect(isServerDownMessage("unauthorized")).toBe(false);
    expect(isServerDownMessage("Token verification failed")).toBe(false);
    expect(isServerDownMessage("Ningun usuario coincide con el token")).toBe(false);
  });

  test("keeps the saved inventory when verify omits the lists", () => {
    rememberGuestAccount(
      {
        id: GUEST_ID,
        userName: "Invitado",
        champions: [{ id: "Ahri" }],
        skins: [{ id: "Ahri_1", purchaseDate: "2026-01-01" }],
        icons: [{ id: "29" }],
      },
      GUEST_ID,
    );

    rememberGuestAccount(
      {
        id: GUEST_ID,
        userName: "Invitado",
        alias: "Invitado",
        BE: 10,
        RP: 20,
      },
      GUEST_ID,
    );

    const snapshot = readGuestSnapshot();
    expect(snapshot.user.BE).toBe(10);
    expect(snapshot.champions).toEqual([{ id: "Ahri" }]);
    expect(snapshot.skins).toEqual([{ id: "Ahri_1", purchaseDate: "2026-01-01" }]);
    expect(snapshot.icons).toEqual([{ id: "29" }]);
  });

  test("does not overwrite the guest file with another account", () => {
    rememberGuestAccount({ id: "someone-else", userName: "Otro", BE: 1 }, "someone-else");
    expect(localStorage.getItem("nl-guest-snapshot")).toBeNull();
  });

  test("hydrates the guest and replaces it when verify returns the account", async () => {
    const store = configureStore({
      reducer: {
        auth: authReducer,
        user: userReducer,
        userChampions: championsReducer,
      },
    });

    store.dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
    expect(store.getState().auth.offline).toBe(true);
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().user.alias).toBe("Invitado");
    expect(store.getState().userChampions.champions.map((champion) => champion.id)).toEqual([
      "Ahri",
      "Jinx",
      "Kennen",
      "Shen",
      "Darius",
    ]);

    const realUser = {
      ...readGuestSnapshot().user,
      alias: "InvitadoReal",
      BE: 42,
      champions: [{ id: "Garen" }],
    };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ token: GUEST_ID, user: realUser }),
    }) as jest.Mock;

    await store.dispatch(syncSession(GUEST_ID));
    expect(store.getState().auth.offline).toBe(false);
    expect(store.getState().user.alias).toBe("InvitadoReal");
    expect(store.getState().user.BE).toBe(42);
    expect(store.getState().userChampions.champions).toEqual([{ id: "Garen" }]);
    expect(readGuestSnapshot().user.alias).toBe("InvitadoReal");
  });
});
