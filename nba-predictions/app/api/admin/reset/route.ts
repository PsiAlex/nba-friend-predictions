import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME, ADMIN_USER } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { USERS, UserName } from "@/lib/teams";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  if (user !== ADMIN_USER) {
    return NextResponse.json(
      { error: "Only Alex can reset bets." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const target = body?.target as string | undefined; // "all" or a UserName

  let targets: UserName[];
  if (target === "all") {
    targets = [...USERS];
  } else if (target && (USERS as readonly string[]).includes(target)) {
    targets = [target as UserName];
  } else {
    return NextResponse.json(
      { error: "Pick 'all' or a valid person to reset." },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin
    .from("picks")
    .update({ picks: {}, locked: false, locked_at: null })
    .in("user_name", targets);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, reset: targets });
}
