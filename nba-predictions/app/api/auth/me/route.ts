import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const name = token ? await verifySessionToken(token) : null;

  if (!name) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const { data } = await supabaseAdmin
    .from("picks")
    .select("locked")
    .eq("user_name", name)
    .single();

  return NextResponse.json({ user: name, locked: data?.locked ?? false });
}
