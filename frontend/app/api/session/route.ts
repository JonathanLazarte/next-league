import { NextResponse } from "next/server";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function cookie(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "origin" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  if (!/^[\w-]{20,256}$/.test(token)) {
    return NextResponse.json({ error: "token" }, { status: 400 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set("token", token, cookie(THIRTY_DAYS));
  return response;
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "origin" }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("token", "", cookie(0));
  return response;
}
