import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const tradeId = body?.tradeId as number | undefined;
  if (!tradeId) {
    return NextResponse.json({ error: "Missing tradeId." }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("trade_acks").upsert({
    trade_id: tradeId,
    user_name: user,
    status: "dismissed",
    updated_at: new Date().toISOString(),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
