import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TradeRow } from "@/lib/trades";

// Returns active trades this user hasn't dismissed or confirmed yet, plus
// their current picks for the teams involved (so the UI can default each
// dropdown to "keep same").
export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const now = new Date().toISOString();

  const { data: trades } = await supabaseAdmin
    .from("trades")
    .select("*")
    .gt("closes_at", now)
    .order("opened_at", { ascending: false });

  const { data: acks } = await supabaseAdmin
    .from("trade_acks")
    .select("trade_id")
    .eq("user_name", user);

  const handledIds = new Set((acks ?? []).map((a) => a.trade_id));
  const pending = ((trades ?? []) as TradeRow[]).filter(
    (t) => !handledIds.has(t.id)
  );

  const { data: pickRow } = await supabaseAdmin
    .from("picks")
    .select("picks")
    .eq("user_name", user)
    .single();

  return NextResponse.json({
    notifications: pending,
    myPicks: pickRow?.picks ?? {},
  });
}
