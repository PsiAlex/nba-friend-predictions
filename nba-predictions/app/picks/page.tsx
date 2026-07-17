"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { teamsForConference, REQUIRED_COUNTS, Category } from "@/lib/teams";

const CATS: Category[] = ["Playoffs", "Play-In", "Eliminated"];

const CAT_STYLE: Record<Category, { bg: string; fg: string }> = {
  Playoffs: { bg: "var(--playoffs-bg)", fg: "var(--playoffs)" },
  "Play-In": { bg: "var(--playin-bg)", fg: "var(--playin)" },
  Eliminated: { bg: "var(--eliminated-bg)", fg: "var(--eliminated)" },
};

export default function PicksPage() {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const [picks, setPicks] = useState<Record<string, Category>>({});
  const [locked, setLocked] = useState(false);
  const [reopened, setReopened] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lockError, setLockError] = useState<string[] | null>(null);
  const [lockSubmitting, setLockSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const meRes = await fetch("/api/auth/me");
      const me = await meRes.json();
      if (!me.user) {
        router.push("/login");
        return;
      }
      setName(me.user);

      const picksRes = await fetch("/api/picks");
      const data = await picksRes.json();
      setPicks(data.picks ?? {});
      setLocked(data.locked ?? false);
      setReopened(data.reopenedTeams ?? []);
      setLoading(false);
    })();
  }, [router]);

  const east = useMemo(() => teamsForConference("East"), []);
  const west = useMemo(() => teamsForConference("West"), []);

  function countsFor(teams: { name: string }[]) {
    const counts: Record<Category, number> = {
      Playoffs: 0,
      "Play-In": 0,
      Eliminated: 0,
    };
    for (const t of teams) {
      const p = picks[t.name];
      if (p) counts[p]++;
    }
    return counts;
  }

  async function setPick(team: string, category: Category) {
    const updated = { ...picks, [team]: category };
    setPicks(updated);
    setSaving(true);
    setLockError(null);
    try {
      await fetch("/api/picks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ picks: { [team]: category } }),
      });
    } finally {
      setSaving(false);
    }
  }

  async function lockIn() {
    setLockSubmitting(true);
    setLockError(null);
    const res = await fetch("/api/picks", { method: "POST" });
    const data = await res.json();
    setLockSubmitting(false);
    if (!res.ok) {
      setLockError(data.details ?? [data.error ?? "Something went wrong."]);
      return;
    }
    router.push("/bets");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--chalk-muted)" }}>Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <div>
          <p
            className="font-display uppercase tracking-[0.3em] text-xs"
            style={{ color: "var(--amber)" }}
          >
            {name}&rsquo;s picks
          </p>
          <h1 className="font-display text-3xl font-semibold mt-1">
            Make your predictions
          </h1>
        </div>
        <button
          onClick={logout}
          className="text-sm underline"
          style={{ color: "var(--chalk-muted)" }}
        >
          log out
        </button>
      </header>

      {locked && (
        <div
          className="rounded-lg px-4 py-3 mb-6 text-sm"
          style={{
            backgroundColor: "var(--panel)",
            border: "1px solid var(--line)",
          }}
        >
          Your picks are locked in.
          {reopened.length > 0 ? (
            <>
              {" "}
              These teams are temporarily open due to a trade:{" "}
              <strong>{reopened.join(", ")}</strong>.
            </>
          ) : (
            " Everything else stays put unless a trade reopens a team."
          )}{" "}
          <a href="/bets" className="underline" style={{ color: "var(--amber)" }}>
            View everyone&rsquo;s bets &rarr;
          </a>
        </div>
      )}

      <div className="overflow-x-auto">
        <div
          className="grid gap-6"
          style={{ gridTemplateColumns: "repeat(2, minmax(280px, 1fr))", minWidth: 580 }}
        >
          <ConferenceSection
            title="Eastern Conference"
            teams={east}
            picks={picks}
            counts={countsFor(east)}
            locked={locked}
            reopened={reopened}
            onPick={setPick}
          />
          <ConferenceSection
            title="Western Conference"
            teams={west}
            picks={picks}
            counts={countsFor(west)}
            locked={locked}
            reopened={reopened}
            onPick={setPick}
          />
        </div>
      </div>

      {!locked && (
        <div className="mt-10">
          {lockError && (
            <ul
              className="mb-4 text-sm space-y-1 rounded-lg p-4"
              style={{
                backgroundColor: "var(--eliminated-bg)",
                color: "var(--eliminated)",
              }}
            >
              {lockError.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
          <button
            onClick={lockIn}
            disabled={lockSubmitting}
            className="w-full rounded-lg py-4 font-display text-lg font-medium disabled:opacity-40"
            style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
          >
            {lockSubmitting ? "Locking in..." : "Lock In My Picks"}
          </button>
          <p
            className="text-xs text-center mt-2"
            style={{ color: "var(--chalk-muted)" }}
          >
            {saving ? "Saving..." : "Changes save automatically."} Once locked,
            picks can&rsquo;t be changed except for teams involved in a trade.
          </p>
        </div>
      )}
    </main>
  );
}

function ConferenceSection({
  title,
  teams,
  picks,
  counts,
  locked,
  reopened,
  onPick,
}: {
  title: string;
  teams: { name: string }[];
  picks: Record<string, Category>;
  counts: Record<Category, number>;
  locked: boolean;
  reopened: string[];
  onPick: (team: string, cat: Category) => void;
}) {
  return (
    <section className="mb-10">
      <div className="mb-3">
        <h2 className="font-display text-xl font-medium mb-1">{title}</h2>
        <div className="flex text-xs" style={{ gap: "10px" }}>
          {CATS.map((cat, idx) => {
            const ok = counts[cat] === REQUIRED_COUNTS[cat];
            return (
              <span
                key={cat}
                style={{
                  color: ok ? CAT_STYLE[cat].fg : "var(--chalk-muted)",
                  paddingLeft: idx > 0 ? "10px" : 0,
                  borderLeft: idx > 0 ? "1px solid var(--line)" : "none",
                  whiteSpace: "nowrap",
                }}
              >
                {cat}: {counts[cat]}/{REQUIRED_COUNTS[cat]}
              </span>
            );
          })}
        </div>
      </div>
      <div
        className="rounded-lg overflow-hidden"
        style={{ border: "1px solid var(--line)" }}
      >
        {teams.map((t, i) => {
          const isReopened = reopened.includes(t.name);
          const disabled = locked && !isReopened;
          const current = picks[t.name];
          return (
            <div
              key={t.name}
              className="flex items-center justify-between px-3 py-2"
              style={{
                backgroundColor: i % 2 === 0 ? "var(--panel)" : "var(--panel-raised)",
              }}
            >
              <span className="text-sm">
                {t.name}
                {isReopened && (
                  <span
                    className="ml-2 text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: "var(--playin-bg)", color: "var(--playin)" }}
                  >
                    trade
                  </span>
                )}
              </span>
              <select
                value={current ?? ""}
                disabled={disabled}
                onChange={(e) => onPick(t.name, e.target.value as Category)}
                className="rounded px-2 py-1 text-xs outline-none disabled:opacity-50"
                style={{
                  backgroundColor: current ? CAT_STYLE[current].bg : "var(--court-bg)",
                  color: current ? CAT_STYLE[current].fg : "var(--chalk-muted)",
                  border: "1px solid var(--line)",
                }}
              >
                <option value="" disabled>
                  Select...
                </option>
                {CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </section>
  );
}
