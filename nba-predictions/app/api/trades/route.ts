import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME, ADMIN_USER } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TRADE_WINDOW_DAYS } from "@/lib/trades";
import { TEAMS } from "@/lib/teams";

async function getUser(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return token ? await verifySessionToken(token) : null;
}

export async function GET(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from("trades")
    .select("*")
    .order("opened_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: acks } = await supabaseAdmin
    .from("trade_acks")
    .select("trade_id, status")
    .eq("user_name", user);

  const ackMap = new Map((acks ?? []).map((a) => [a.trade_id, a.status]));
  const now = Date.now();

  const trades = (data ?? []).map((t) => {
    const active = new Date(t.closes_at).getTime() > now;
    const myStatus = ackMap.get(t.id) ?? (active ? "pending" : "closed");
    return { ...t, active, myStatus };
  });

  return NextResponse.json({ trades });
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  if (user !== ADMIN_USER) {
    return NextResponse.json(
      { error: "Only Alex can flag trades and reopen picks." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const teams = body?.teams as string[] | undefined;
  const note = (body?.note as string | undefined)?.trim() || null;

  const validNames = new Set(TEAMS.map((t) => t.name));

  if (!Array.isArray(teams) || teams.length < 2 || teams.length > 30) {
    return NextResponse.json(
      { error: "Pick between 2 and 30 teams involved in the trade." },
      { status: 400 }
    );
  }
  const unique = new Set(teams);
  if (unique.size !== teams.length) {
    return NextResponse.json(
      { error: "The same team was picked more than once." },
      { status: 400 }
    );
  }
  const invalid = teams.filter((t) => !validNames.has(t));
  if (invalid.length > 0) {
    return NextResponse.json(
      { error: `Not valid teams: ${invalid.join(", ")}` },
      { status: 400 }
    );
  }

  const openedAt = new Date();
  const closesAt = new Date(
    openedAt.getTime() + TRADE_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const { error } = await supabaseAdmin.from("trades").insert({
    teams,
    opened_at: openedAt.toISOString(),
    closes_at: closesAt.toISOString(),
    note,
    created_by: user,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, closesAt: closesAt.toISOString() });
}
