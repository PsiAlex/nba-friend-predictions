"use client";

import { useEffect, useState } from "react";
import { TEAMS } from "@/lib/teams";

const ADMIN_USER = "Alex";

interface TradeRow {
  id: number;
  team_a: string;
  team_b: string;
  opened_at: string;
  closes_at: string;
  note: string | null;
  created_by?: string;
}

export default function TradesPage() {
  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [teamA, setTeamA] = useState("");
  const [teamB, setTeamB] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/trades");
    const data = await res.json();
    setTrades(data.trades ?? []);
  }

  useEffect(() => {
    load();
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user ?? null));
  }, []);

  const isAdmin = currentUser === ADMIN_USER;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/trades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamA, teamB, note }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }
    setTeamA("");
    setTeamB("");
    setNote("");
    load();
  }

  const now = Date.now();

  return (
    <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      <a href="/bets" className="text-sm underline" style={{ color: "var(--chalk-muted)" }}>
        &larr; back to bets
      </a>
      <h1 className="font-display text-3xl font-semibold mt-4 mb-2">Trade Windows</h1>
      <p className="text-sm mb-8" style={{ color: "var(--chalk-muted)" }}>
        {isAdmin
          ? "Pick the two teams involved in a trade \u2014 both reopen for 5 days, even for people already locked in."
          : "Only Alex can flag trades and reopen picks. Here's the history of what's been flagged so far."}
      </p>

      {isAdmin && (
        <form
          onSubmit={submit}
          className="rounded-lg p-5 mb-10 space-y-3"
          style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
        >
          <div className="grid grid-cols-2 gap-3">
            <select
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              className="rounded px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)", color: "var(--chalk)" }}
            >
              <option value="">Team A...</option>
              {TEAMS.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
            <select
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              className="rounded px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)", color: "var(--chalk)" }}
            >
              <option value="">Team B...</option>
              {TEAMS.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional) — e.g. player name"
            className="w-full rounded px-3 py-2 text-sm outline-none"
            style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)", color: "var(--chalk)" }}
          />
          {error && (
            <p className="text-sm" style={{ color: "var(--eliminated)" }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={!teamA || !teamB || submitting}
            className="w-full rounded-lg py-2.5 font-display font-medium disabled:opacity-40"
            style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
          >
            {submitting ? "Opening..." : "Open 5-Day Trade Window"}
          </button>
        </form>
      )}

      <h2 className="font-display text-lg font-medium mb-3">History</h2>
      <div className="space-y-2">
        {trades.length === 0 && (
          <p className="text-sm" style={{ color: "var(--chalk-muted)" }}>
            No trades flagged yet.
          </p>
        )}
        {trades.map((t) => {
          const active = new Date(t.closes_at).getTime() > now;
          return (
            <div
              key={t.id}
              className="rounded-lg px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
            >
              <div>
                <p className="text-sm">
                  {t.team_a} &harr; {t.team_b}
                </p>
                {t.note && (
                  <p className="text-xs mt-0.5" style={{ color: "var(--chalk-muted)" }}>
                    {t.note}
                  </p>
                )}
              </div>
              <span
                className="text-xs px-2 py-1 rounded"
                style={{
                  backgroundColor: active ? "var(--playin-bg)" : "var(--panel-raised)",
                  color: active ? "var(--playin)" : "var(--chalk-muted)",
                }}
              >
                {active
                  ? `open until ${new Date(t.closes_at).toLocaleDateString()}`
                  : "closed"}
              </span>
            </div>
          );
        })}
      </div>
    </main>
  );
}
