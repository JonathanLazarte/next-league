import { NextResponse } from "next/server";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  // Same-origin GET often omits Origin. A cross-origin page cannot read this
  // response because the route does not send Access-Control-Allow-Origin.
  if (!origin) return request.method === "GET";
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function cookieValue(request: Request, name: string) {
  const header = request.headers.get("cookie");
  if (!header) return "";
  for (const part of header.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName !== name) continue;
    const value = rest.join("=");
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return "";
}

const TOKEN_PATTERN = /^[\w-]{20,256}$/;

export async function GET(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "origin" }, { status: 403 });
  const token = cookieValue(request, "token");
  if (!TOKEN_PATTERN.test(token)) return NextResponse.json({ token: null });
  return NextResponse.json({ token });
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
  if (!TOKEN_PATTERN.test(token)) {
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
