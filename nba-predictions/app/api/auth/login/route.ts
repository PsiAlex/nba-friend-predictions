import { NextRequest, NextResponse } from "next/server";
import { checkPin, createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = body?.name as string | undefined;
  const pin = body?.pin as string | undefined;

  if (!name || !pin) {
    return NextResponse.json(
      { error: "Name and PIN are required." },
      { status: 400 }
    );
  }

  if (!checkPin(name, pin)) {
    return NextResponse.json({ error: "Incorrect PIN." }, { status: 401 });
  }

  const token = await createSessionToken(name);
  const res = NextResponse.json({ ok: true, name });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180, // 180 days
  });
  return res;
}
