import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { computeScoring, LockedPicks, StandingsMap } from "@/lib/scoring";
import { USERS } from "@/lib/teams";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const { data: myRow } = await supabaseAdmin
    .from("picks")
    .select("locked")
    .eq("user_name", user)
    .single();

  if (!myRow?.locked) {
    return NextResponse.json(
      { unlocked: true, message: "Lock in your own picks first to see everyone else's." },
      { status: 200 }
    );
  }

  const { data: allPicks } = await supabaseAdmin
    .from("picks")
    .select("user_name, picks, locked, locked_at");

  const { data: standingsRows } = await supabaseAdmin.from("standings").select("*");

  const standings: StandingsMap = {};
  for (const row of standingsRows ?? []) {
    standings[row.team] = {
      seed: row.seed,
      category: row.category,
      conference: row.conference,
    };
  }

  const lockedPicks: LockedPicks = {};
  const status: Record<string, { locked: boolean; lockedAt: string | null }> = {};

  for (const name of USERS) {
    const row = (allPicks ?? []).find((r) => r.user_name === name);
    lockedPicks[name] = {
      picks: row?.picks ?? {},
      locked: row?.locked ?? false,
    };
    status[name] = { locked: row?.locked ?? false, lockedAt: row?.locked_at ?? null };
  }

  const scoring = computeScoring(lockedPicks, standings);

  // Only reveal actual pick values for users who are locked in.
  const visiblePicks: Record<string, Record<string, string> | null> = {};
  for (const name of USERS) {
    visiblePicks[name] = lockedPicks[name].locked ? lockedPicks[name].picks : null;
  }

  return NextResponse.json({
    unlocked: false,
    status,
    picks: visiblePicks,
    standings,
    scoring,
  });
}
