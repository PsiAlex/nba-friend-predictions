import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;

  if (!user) redirect("/login");

  const { data } = await supabaseAdmin
    .from("picks")
    .select("locked")
    .eq("user_name", user)
    .single();

  if (data?.locked) redirect("/bets");
  redirect("/picks");
}
