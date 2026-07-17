import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const tradeId = body?.tradeId as number | undefined;
  const changes = body?.changes as Record<string, string> | undefined;
  if (!tradeId || !changes) {
    return NextResponse.json({ error: "Missing tradeId or changes." }, { status: 400 });
  }

  const { data: trade } = await supabaseAdmin
    .from("trades")
    .select("*")
    .eq("id", tradeId)
    .single();

  if (!trade) {
    return NextResponse.json({ error: "Trade not found." }, { status: 404 });
  }
  if (new Date(trade.closes_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "This trade window has already closed." },
      { status: 400 }
    );
  }

  const tradeTeams: string[] = trade.teams ?? [];
  const attemptedTeams = Object.keys(changes);
  const disallowed = attemptedTeams.filter((t) => !tradeTeams.includes(t));
  if (disallowed.length > 0) {
    return NextResponse.json(
      { error: `These teams aren't part of this trade: ${disallowed.join(", ")}.` },
      { status: 403 }
    );
  }

  const { data: pickRow } = await supabaseAdmin
    .from("picks")
    .select("picks")
    .eq("user_name", user)
    .single();

  const currentPicks = (pickRow?.picks ?? {}) as Record<string, string>;
  const mergedPicks = { ...currentPicks, ...changes };

  const { error: updateError } = await supabaseAdmin
    .from("picks")
    .update({ picks: mergedPicks })
    .eq("user_name", user);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  await supabaseAdmin.from("trade_acks").upsert({
    trade_id: tradeId,
    user_name: user,
    status: "confirmed",
    updated_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, picks: mergedPicks });
}
