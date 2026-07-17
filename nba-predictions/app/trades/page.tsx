"use client";

import { useEffect, useState } from "react";
import { TEAMS, Category, CATEGORIES } from "@/lib/teams";

const ADMIN_USER = "Alex";

interface TradeRow {
  id: number;
  teams: string[];
  opened_at: string;
  closes_at: string;
  note: string | null;
  created_by?: string;
  active: boolean;
  myStatus: "pending" | "dismissed" | "confirmed" | "closed";
}

export default function TradesPage() {
  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [myPicks, setMyPicks] = useState<Record<string, Category>>({});
  const [countInput, setCountInput] = useState("");
  const [teamCount, setTeamCount] = useState<number | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  async function load() {
    const [tradesRes, picksRes] = await Promise.all([
      fetch("/api/trades"),
      fetch("/api/picks"),
    ]);
    const tradesData = await tradesRes.json();
    const picksData = await picksRes.json();
    setTrades(tradesData.trades ?? []);
    setMyPicks(picksData.picks ?? {});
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
      setFormError("Enter a number between 2 and 30.");
      return;
    }
    setFormError(null);
    setTeamCount(n);
    setSelectedTeams(Array(n).fill(""));
  }

  function resetForm() {
    setCountInput("");
    setTeamCount(null);
    setSelectedTeams([]);
    setNote("");
    setFormError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedTeams.some((t) => !t)) {
      setFormError("Pick a team for every slot.");
      return;
    }
    if (new Set(selectedTeams).size !== selectedTeams.length) {
      setFormError("The same team was picked more than once.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    const res = await fetch("/api/trades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teams: selectedTeams, note }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setFormError(data.error ?? "Something went wrong.");
      return;
    }
    resetForm();
    load();
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-semibold">Trades</h1>
        <a href="/bets" className="text-sm underline" style={{ color: "var(--chalk-muted)" }}>
          &larr; go back
        </a>
      </div>

      {isAdmin && (
        <div
          className="rounded-lg p-5 mb-10 space-y-4"
          style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
        >
          <p className="text-sm" style={{ color: "var(--chalk-muted)" }}>
            Flag a trade and every team involved reopens for 5 days for everyone,
            even people already locked in.
          </p>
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
              {formError && (
                <p className="text-sm mt-2" style={{ color: "var(--eliminated)" }}>
                  {formError}
                </p>
              )}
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
              {formError && (
                <p className="text-sm" style={{ color: "var(--eliminated)" }}>
                  {formError}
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
        </div>
      )}

      <h2 className="font-display text-lg font-medium mb-3">
        {trades.filter((t) => t.myStatus === "pending").length > 0
          ? "Trades needing your response are highlighted"
          : "All trades"}
      </h2>
      {trades.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--chalk-muted)" }}>
          No trades flagged yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {trades.map((t, i) => (
            <TradeCard
              key={t.id}
              index={i + 1}
              trade={t}
              myPicks={myPicks}
              onHandled={load}
            />
          ))}
        </div>
      )}
    </main>
  );
}

function TradeCard({
  index,
  trade,
  myPicks,
  onHandled,
}: {
  index: number;
  trade: TradeRow;
  myPicks: Record<string, Category>;
  onHandled: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<Record<string, Category>>({});
  const [submitting, setSubmitting] = useState(false);

  const isPending = trade.myStatus === "pending";

  function startOpen() {
    if (!isPending) return;
    const initial: Record<string, Category> = {};
    for (const team of trade.teams) {
      if (myPicks[team]) initial[team] = myPicks[team];
    }
    setDraft(initial);
    setExpanded(false);
    setOpen(true);
  }

  async function handleNo() {
    await fetch("/api/notifications/dismiss", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradeId: trade.id }),
    });
    setOpen(false);
    onHandled();
  }

  async function handleConfirm() {
    setSubmitting(true);
    await fetch("/api/notifications/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradeId: trade.id, changes: draft }),
    });
    setSubmitting(false);
    setOpen(false);
    onHandled();
  }

  const closesDate = new Date(trade.closes_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  const statusLabel =
    trade.myStatus === "pending"
      ? "needs your response"
      : trade.myStatus === "dismissed"
      ? "dismissed"
      : trade.myStatus === "confirmed"
      ? "updated"
      : "closed";

  return (
    <div
      className="rounded-lg p-4"
      style={{
        backgroundColor: isPending ? "var(--playin-bg)" : "var(--panel)",
        border: `1px solid ${isPending ? "var(--playin)" : "var(--line)"}`,
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="font-display text-sm font-medium">Trade {index}</p>
        <span
          className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded"
          style={{
            backgroundColor: isPending ? "var(--playin)" : "var(--panel-raised)",
            color: isPending ? "#0b0f14" : "var(--chalk-muted)",
          }}
        >
          {statusLabel}
        </span>
      </div>
      <p className="text-sm mb-1">{trade.teams.join(", ")}</p>
      {trade.note && (
        <p className="text-xs mb-2" style={{ color: "var(--chalk-muted)" }}>
          {trade.note}
        </p>
      )}
      <p className="text-xs mb-3" style={{ color: "var(--chalk-muted)" }}>
        {trade.active ? `open until ${closesDate}` : "window closed"}
      </p>

      {isPending && !open && (
        <button
          onClick={startOpen}
          className="w-full rounded-lg py-2 text-sm font-display font-medium"
          style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
        >
          Review
        </button>
      )}

      {open && !expanded && (
        <div>
          <p className="text-sm mb-2">Would you like to change your bets?</p>
          <div className="flex gap-2">
            <button
              onClick={() => setExpanded(true)}
              className="flex-1 rounded-lg py-2 text-sm font-display font-medium"
              style={{ backgroundColor: "var(--playoffs)", color: "#0b0f14" }}
            >
              Yes
            </button>
            <button
              onClick={handleNo}
              className="flex-1 rounded-lg py-2 text-sm font-display font-medium"
              style={{ backgroundColor: "var(--eliminated)", color: "#0b0f14" }}
            >
              No
            </button>
          </div>
        </div>
      )}

      {open && expanded && (
        <div>
          <div className="space-y-2 mb-3">
            {trade.teams.map((team) => (
              <div key={team}>
                <label className="text-xs mb-0.5 block" style={{ color: "var(--chalk-muted)" }}>
                  {team}
                </label>
                <select
                  value={draft[team] ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, [team]: e.target.value as Category }))
                  }
                  className="w-full rounded px-2 py-1.5 text-xs outline-none"
                  style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)", color: "var(--chalk)" }}
                >
                  <option value="">Select...</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                      {myPicks[team] === c ? " (current)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleConfirm}
              disabled={submitting}
              className="flex-1 rounded-lg py-2 text-sm font-display font-medium disabled:opacity-40"
              style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
            >
              {submitting ? "Saving..." : "Confirm"}
            </button>
            <button
              onClick={() => setOpen(false)}
              className="flex-1 rounded-lg py-2 text-sm font-display font-medium"
              style={{ backgroundColor: "var(--panel-raised)", border: "1px solid var(--line)" }}
            >
              Come back later
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
