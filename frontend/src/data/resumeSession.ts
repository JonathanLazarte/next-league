import type { AppDispatch } from "@/redux/store";
import { loginGuest, syncSession } from "@/redux/slices/authSlice";
import { isServerDownMessage } from "@/data/guestSnapshot";
import { clearSessionCookie } from "@/utils/sessionAuth";

export function uniqueTokens(...tokens: Array<string | null | undefined>) {
  return [...new Set(tokens.filter((token): token is string => Boolean(token)))];
}

// The app is already inside as the offline guest. When the API answers again,
// restore a saved session or enter as Invitado. Do not log out: that sends the
// user to /login.
export async function resumeOfflineSession(
  dispatch: AppDispatch,
  tokens: string[],
): Promise<"restored" | "guest" | "retry"> {
  for (const token of tokens) {
    localStorage.setItem("token", token);
    const result = await dispatch(syncSession(token));
    if (syncSession.fulfilled.match(result)) return "restored";
    if (syncSession.rejected.match(result) && isServerDownMessage(result.payload)) return "retry";
  }

  if (tokens.length > 0) {
    localStorage.removeItem("token");
    await clearSessionCookie();
  }

  const guest = await dispatch(loginGuest());
  if (loginGuest.fulfilled.match(guest)) return "guest";
  return "retry";
}
