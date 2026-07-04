import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { TEAMS, categoryFromSeed, Conference } from "@/lib/teams";

const ESPN_URL =
  "https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?level=3&sort=playoffseed:asc";

interface EspnEntry {
  team: { displayName: string };
  stats: { name: string; value: number }[];
}
interface EspnDivision {
  standings?: { entries: EspnEntry[] };
}
interface EspnConference {
  name: string; // "Eastern Conference" | "Western Conference"
  children: EspnDivision[];
}
interface EspnRoot {
  children: EspnConference[];
}

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

async function runSync() {
  const res = await fetch(ESPN_URL, { cache: "no-store" });
  if (!res.ok) {
    return NextResponse.json(
      { error: `ESPN API returned ${res.status}` },
      { status: 502 }
    );
  }
  const data: EspnRoot = await res.json();

  const knownTeamNames = new Set(TEAMS.map((t) => t.name));
  const updates: {
    team: string;
    conference: Conference;
    seed: number;
    category: string;
    updated_at: string;
  }[] = [];

  const now = new Date().toISOString();

  for (const conf of data.children ?? []) {
    const conference: Conference = conf.name.startsWith("Eastern")
      ? "East"
      : "West";
    for (const division of conf.children ?? []) {
      for (const entry of division.standings?.entries ?? []) {
        const name = entry.team.displayName;
        if (!knownTeamNames.has(name)) continue; // skip anything unexpected
        const seedStat = entry.stats.find((s) => s.name === "playoffSeed");
        if (!seedStat) continue;
        const seed = Math.round(seedStat.value);
        updates.push({
          team: name,
          conference,
          seed,
          category: categoryFromSeed(seed),
          updated_at: now,
        });
      }
    }
  }

  if (updates.length === 0) {
    return NextResponse.json(
      { error: "No standings parsed from ESPN response." },
      { status: 502 }
    );
  }

  const { error } = await supabaseAdmin.from("standings").upsert(updates, {
    onConflict: "team",
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, updated: updates.length });
}

// Vercel Cron sends a GET request with an "Authorization: Bearer <CRON_SECRET>"
// header automatically, as long as a CRON_SECRET environment variable is set
// on the project. This is the endpoint vercel.json points to.
export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return runSync();
}

// Also allow POST with the same auth, for manual triggering (e.g. curl) or
// for an external scheduler (like cron-job.org) if you want more frequent
// updates than Vercel's free-tier once-a-day cron allows.
export async function POST(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return runSync();
}
