import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { validatePicks } from "@/lib/validate";
import { activeTradeTeams, TradeRow } from "@/lib/trades";

async function getUser(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return token ? await verifySessionToken(token) : null;
}

// GET: return the logged-in user's own picks, lock state, and which teams
// are currently reopened due to an active trade window.
export async function GET(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const { data: pickRow } = await supabaseAdmin
    .from("picks")
    .select("picks, locked, locked_at")
    .eq("user_name", user)
    .single();

  const { data: trades } = await supabaseAdmin.from("trades").select("*");
  const reopenedTeams = Array.from(
    activeTradeTeams((trades ?? []) as TradeRow[])
  );

  return NextResponse.json({
    picks: pickRow?.picks ?? {},
    locked: pickRow?.locked ?? false,
    lockedAt: pickRow?.locked_at ?? null,
    reopenedTeams,
  });
}

// PUT: save an in-progress draft (allowed any time before lock, and for
// reopened teams even after lock).
export async function PUT(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const incomingPicks = body?.picks as Record<string, string> | undefined;
  if (!incomingPicks) {
    return NextResponse.json({ error: "Missing picks." }, { status: 400 });
  }

  const { data: pickRow } = await supabaseAdmin
    .from("picks")
    .select("picks, locked")
    .eq("user_name", user)
    .single();

  const currentPicks = (pickRow?.picks ?? {}) as Record<string, string>;
  const locked = pickRow?.locked ?? false;

  let mergedPicks = { ...currentPicks, ...incomingPicks };

  if (locked) {
    // Only allow edits to teams currently reopened by an active trade window.
    const { data: trades } = await supabaseAdmin.from("trades").select("*");
    const reopened = activeTradeTeams((trades ?? []) as TradeRow[]);
    const attemptedTeams = Object.keys(incomingPicks);
    const disallowed = attemptedTeams.filter((t) => !reopened.has(t));
    if (disallowed.length > 0) {
      return NextResponse.json(
        {
          error: `Your picks are locked. These teams aren't currently open for changes: ${disallowed.join(
            ", "
          )}.`,
        },
        { status: 403 }
      );
    }
  }

  const { error } = await supabaseAdmin
    .from("picks")
    .update({ picks: mergedPicks })
    .eq("user_name", user);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, picks: mergedPicks });
}

// POST: validate and lock in picks permanently (until a trade reopens a team).
export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const { data: pickRow } = await supabaseAdmin
    .from("picks")
    .select("picks, locked")
    .eq("user_name", user)
    .single();

  if (pickRow?.locked) {
    return NextResponse.json(
      { error: "Your picks are already locked in." },
      { status: 400 }
    );
  }

  const picks = (pickRow?.picks ?? {}) as Record<string, any>;
  const validation = validatePicks(picks);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Your picks aren't valid yet.", details: validation.errors },
      { status: 422 }
    );
  }

  const { error } = await supabaseAdmin
    .from("picks")
    .update({ locked: true, locked_at: new Date().toISOString() })
    .eq("user_name", user);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
