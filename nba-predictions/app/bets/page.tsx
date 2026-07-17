"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { teamsForConference, USERS, Category } from "@/lib/teams";

const CAT_STYLE: Record<Category, { bg: string; fg: string }> = {
  Playoffs: { bg: "var(--playoffs-bg)", fg: "var(--playoffs)" },
  "Play-In": { bg: "var(--playin-bg)", fg: "var(--playin)" },
  Eliminated: { bg: "var(--eliminated-bg)", fg: "var(--eliminated)" },
};

interface BetsResponse {
  unlocked?: boolean;
  message?: string;
  status?: Record<string, { locked: boolean; lockedAt: string | null }>;
  picks?: Record<string, Record<string, Category> | null>;
  standings?: Record<
    string,
    { seed: number; category: Category; conference: "East" | "West" }
  >;
  scoring?: {
    teamResults: {
      team: string;
      actual: Category | null;
      correctUsers: string[];
      incorrectUsers: string[];
      moneyMoved: boolean;
    }[];
    ledger: Record<string, Record<string, number>>;
    totals: Record<
      string,
      { received: number; paid: number; net: number }
    >;
  };
}

export default function BetsPage() {
  const router = useRouter();
  const [data, setData] = useState<BetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/bets");
    const json: BetsResponse = await res.json();
    setData(json);
    setLoading(false);
  }

  useEffect(() => {
    load();
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user ?? null));
    const interval = setInterval(load, 60_000); // light polling for live updates
    return () => clearInterval(interval);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading || !data) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--chalk-muted)" }}>Loading...</p>
      </main>
    );
  }

  if (data.unlocked) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 text-center">
        <div>
          <p className="mb-4" style={{ color: "var(--chalk-muted)" }}>
            {data.message}
          </p>
          <a
            href="/picks"
            className="inline-block rounded-lg px-6 py-3 font-display font-medium"
            style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
          >
            Go make your picks
          </a>
        </div>
      </main>
    );
  }

  const { status, picks, standings, scoring } = data;

  return (
    <main className="min-h-screen px-4 py-10 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <div>
          <p
            className="font-display uppercase tracking-[0.3em] text-xs"
            style={{ color: "var(--amber)" }}
          >
            Live
          </p>
          <h1 className="font-display text-3xl font-semibold mt-1">
            Everyone&rsquo;s Bets
          </h1>
        </div>
        <nav className="flex gap-2 items-center flex-wrap">
          <a
            href="/trades"
            className="text-xs px-3 py-1.5 rounded-full"
            style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)", color: "var(--chalk-muted)" }}
          >
            trades
          </a>
          {currentUser === "Alex" && (
            <a
              href="/reset"
              className="text-xs px-3 py-1.5 rounded-full"
              style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)", color: "var(--chalk-muted)" }}
            >
              reset bets
            </a>
          )}
          <button
            onClick={logout}
            className="text-xs px-3 py-1.5 rounded-full"
            style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)", color: "var(--chalk-muted)" }}
          >
            log out
          </button>
        </nav>
      </header>

      {/* Net totals */}
      {scoring && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          {USERS.map((u) => {
            const t = scoring.totals[u];
            const net = t?.net ?? 0;
            const isLocked = status?.[u]?.locked;
            return (
              <div
                key={u}
                className="rounded-lg p-4 text-center"
                style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
              >
                <p className="font-display text-lg">{u}</p>
                {isLocked ? (
                  <p
                    className="font-display text-2xl font-semibold mt-1"
                    style={{ color: net > 0 ? "var(--playoffs)" : net < 0 ? "var(--eliminated)" : "var(--chalk-muted)" }}
                  >
                    {net > 0 ? "+" : ""}
                    ${net}
                  </p>
                ) : (
                  <p className="text-sm mt-1" style={{ color: "var(--chalk-muted)" }}>
                    Not submitted
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {(["East", "West"] as const).map((conf) => (
        <ConferenceTable
          key={conf}
          conference={conf}
          picks={picks ?? {}}
          standings={standings ?? {}}
          teamResults={scoring?.teamResults ?? []}
        />
      ))}
    </main>
  );
}

function ConferenceTable({
  conference,
  picks,
  standings,
  teamResults,
}: {
  conference: "East" | "West";
  picks: Record<string, Record<string, Category> | null>;
  standings: Record<string, { seed: number; category: Category; conference: string }>;
  teamResults: {
    team: string;
    actual: Category | null;
    correctUsers: string[];
    incorrectUsers: string[];
    moneyMoved: boolean;
  }[];
}) {
  const teams = teamsForConference(conference);

  return (
    <section className="mb-10">
      <h2 className="font-display text-xl font-medium mb-3">
        {conference === "East" ? "Eastern" : "Western"} Conference
      </h2>
      <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid var(--line)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ backgroundColor: "var(--panel-raised)" }}>
              <th className="text-left px-4 py-2 font-normal" style={{ color: "var(--chalk-muted)" }}>
                Team
              </th>
              {USERS.map((u) => (
                <th key={u} className="text-left px-3 py-2 font-normal" style={{ color: "var(--chalk-muted)" }}>
                  {u}
                </th>
              ))}
              <th className="text-left px-3 py-2 font-normal" style={{ color: "var(--chalk-muted)" }}>
                Actual
              </th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t, i) => {
              const standing = standings[t.name];
              const result = teamResults.find((r) => r.team === t.name);
              return (
                <tr
                  key={t.name}
                  style={{ backgroundColor: i % 2 === 0 ? "var(--panel)" : "var(--panel-raised)" }}
                >
                  <td className="px-4 py-2">{t.name}</td>
                  {USERS.map((u) => {
                    const userPicks = picks[u];
                    const pick = userPicks ? userPicks[t.name] : undefined;
                    if (!userPicks) {
                      return (
                        <td key={u} className="px-3 py-2" style={{ color: "var(--chalk-muted)" }}>
                          &mdash;
                        </td>
                      );
                    }
                    return (
                      <td key={u} className="px-3 py-2">
                        {pick ? (
                          <span
                            className="px-2 py-0.5 rounded text-xs"
                            style={{ backgroundColor: CAT_STYLE[pick].bg, color: CAT_STYLE[pick].fg }}
                          >
                            {pick}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2">
                    {standing ? (
                      <span
                        className="px-2 py-0.5 rounded text-xs"
                        style={{
                          backgroundColor: CAT_STYLE[standing.category].bg,
                          color: CAT_STYLE[standing.category].fg,
                        }}
                      >
                        {standing.category} (#{standing.seed})
                      </span>
                    ) : (
                      <span style={{ color: "var(--chalk-muted)" }}>TBD</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
