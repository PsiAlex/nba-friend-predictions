"use client";

import { useEffect, useState } from "react";
import { TEAMS } from "@/lib/teams";

const ADMIN_USER = "Alex";

interface TradeRow {
  id: number;
  teams: string[];
  opened_at: string;
  closes_at: string;
  note: string | null;
  created_by?: string;
}

export default function TradesPage() {
  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [countInput, setCountInput] = useState("");
  const [teamCount, setTeamCount] = useState<number | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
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

  function confirmCount() {
    const n = parseInt(countInput, 10);
    if (!n || n < 2 || n > 30) {
      setError("Enter a number between 2 and 30.");
      return;
    }
    setError(null);
    setTeamCount(n);
    setSelectedTeams(Array(n).fill(""));
  }

  function resetForm() {
    setCountInput("");
    setTeamCount(null);
    setSelectedTeams([]);
    setNote("");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedTeams.some((t) => !t)) {
      setError("Pick a team for every slot.");
      return;
    }
    if (new Set(selectedTeams).size !== selectedTeams.length) {
      setError("The same team was picked more than once.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/trades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teams: selectedTeams, note }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }
    resetForm();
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
          ? "Flag a trade and every team involved reopens for 5 days, even for people already locked in."
          : "Only Alex can flag trades and reopen picks. Here's the history of what's been flagged so far."}
      </p>

      {isAdmin && (
        <div
          className="rounded-lg p-5 mb-10 space-y-4"
          style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
        >
          {teamCount === null ? (
            <div>
              <label className="text-xs mb-1 block" style={{ color: "var(--chalk-muted)" }}>
                How many teams involved in a trade?
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  placeholder="2-30"
                  className="flex-1 rounded px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)", color: "var(--chalk)" }}
                />
                <button
                  onClick={confirmCount}
                  className="rounded-lg px-4 py-2 font-display font-medium"
                  style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
                >
                  Confirm
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm" style={{ color: "var(--chalk-muted)" }}>
                  {teamCount} team{teamCount > 1 ? "s" : ""} involved
                </p>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs underline"
                  style={{ color: "var(--chalk-muted)" }}
                >
                  start over
                </button>
              </div>
              {selectedTeams.map((val, i) => (
                <select
                  key={i}
                  value={val}
                  onChange={(e) =>
                    setSelectedTeams((teams) =>
                      teams.map((t, idx) => (idx === i ? e.target.value : t))
                    )
                  }
                  className="w-full rounded px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)", color: "var(--chalk)" }}
                >
                  <option value="">Team {i + 1}...</option>
                  {TEAMS.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ))}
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
                disabled={submitting}
                className="w-full rounded-lg py-2.5 font-display font-medium disabled:opacity-40"
                style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
              >
                {submitting ? "Opening..." : "Open 5-Day Trade Window"}
              </button>
            </form>
          )}
          {teamCount === null && error && (
            <p className="text-sm" style={{ color: "var(--eliminated)" }}>
              {error}
            </p>
          )}
        </div>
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
              className="rounded-lg px-4 py-3 flex items-center justify-between gap-4"
              style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
            >
              <div>
                <p className="text-sm">{(t.teams ?? []).join(" \u2194 ")}</p>
                {t.note && (
                  <p className="text-xs mt-0.5" style={{ color: "var(--chalk-muted)" }}>
                    {t.note}
                  </p>
                )}
              </div>
              <span
                className="text-xs px-2 py-1 rounded shrink-0"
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
