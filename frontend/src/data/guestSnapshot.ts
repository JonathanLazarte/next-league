import seed from "@/data/guest.json";
import type { User, UserSkin } from "@/types/user";

export const GUEST_ID = "8bd66836-d9d6-4c42-9e24-fda3d2e3a10d";
const STORAGE_KEY = "nl-guest-snapshot";

export interface GuestSnapshot {
  user: User;
  champions: { id: string }[];
  skins: UserSkin[];
  icons: { id: string }[];
}

export function isServerDownMessage(message: string | undefined) {
  return message === "down" || /failed to fetch|network|typeerror|abort|timeout|timed out|despleg|econnrefused/i.test(message ?? "");
}

export async function apiUnreachable() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return false;
  try {
    const response = await fetch(`${apiUrl}/api/v1/health`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    return response.status === 502 || response.status === 503 || response.status === 504;
  } catch {
    return true;
  }
}

export function readGuestSnapshot(): GuestSnapshot {
  if (typeof window === "undefined") return seed as GuestSnapshot;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as GuestSnapshot;
  } catch {
    // The bundled seed is the fallback.
  }
  return seed as GuestSnapshot;
}

export function writeGuestSnapshot(snapshot: GuestSnapshot) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

export function snapshotFromAccount(account: Record<string, unknown>): GuestSnapshot {
  const champions = Array.isArray(account.champions) ? account.champions : [];
  const skins = Array.isArray(account.skins) ? account.skins : [];
  const icons = Array.isArray(account.icons) ? account.icons : [];
  const id = String(account.id ?? GUEST_ID);
  return {
    user: {
      userName: String(account.userName ?? "Invitado"),
      id,
      alias: String(account.alias ?? account.userName ?? "Invitado"),
      tag: String(account.tag ?? "LAS"),
      title: String(account.title ?? ""),
      level: Number(account.level ?? 1),
      EXP: Number(account.EXP ?? 0),
      BE: Number(account.BE ?? 0),
      RP: Number(account.RP ?? 0),
      rank: (account.rank as User["rank"]) ?? { name: "Bronze", level: 4, points: 0 },
      profile_icon: String(account.profile_icon ?? "5909"),
      profile_background: String(account.profile_background ?? ""),
      profile_banner: String(account.profile_banner ?? ""),
      profile_border: String(account.profile_border ?? ""),
      profile_title: String(account.profile_title ?? ""),
      loading: false,
      token: id,
    },
    champions: champions.map((item) => ({ id: String((item as { id: string }).id) })),
    skins: skins as UserSkin[],
    icons: icons.map((item) => ({ id: String((item as { id: string }).id) })),
  };
}

export function rememberGuestAccount(account: Record<string, unknown> | undefined, token: string) {
  if (!account) return;
  if (String(account.id ?? "") !== GUEST_ID && token !== GUEST_ID) return;
  const previous = readGuestSnapshot();
  const next = snapshotFromAccount(account);
  if (!Array.isArray(account.champions)) next.champions = previous.champions;
  if (!Array.isArray(account.skins)) next.skins = previous.skins;
  if (!Array.isArray(account.icons)) next.icons = previous.icons;
  writeGuestSnapshot(next);
}
