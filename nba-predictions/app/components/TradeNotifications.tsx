"use client";

import { useEffect, useState } from "react";
import { Category, CATEGORIES } from "@/lib/teams";

interface TradeNotification {
  id: number;
  teams: string[];
  closes_at: string;
  note: string | null;
}

export default function TradeNotifications() {
  const [queue, setQueue] = useState<TradeNotification[]>([]);
  const [myPicks, setMyPicks] = useState<Record<string, Category>>({});
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<Record<string, Category>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const meRes = await fetch("/api/auth/me");
      const me = await meRes.json();
      if (!me.user) return;

      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setQueue(data.notifications ?? []);
      setMyPicks(data.myPicks ?? {});
    })();
  }, []);

  const current = queue[0];

  useEffect(() => {
    if (current) {
      const initial: Record<string, Category> = {};
      for (const team of current.teams) {
        if (myPicks[team]) initial[team] = myPicks[team];
      }
      setDraft(initial);
    }
    setExpanded(false);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return null;

  function popFromQueue() {
    setQueue((q) => q.slice(1));
  }

  async function handleNo() {
    await fetch("/api/notifications/dismiss", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradeId: current.id }),
    });
    popFromQueue();
  }

  function handleComeBackLater() {
    // Don't call dismiss — it'll show again next time the page loads.
    popFromQueue();
  }

  async function handleConfirm() {
    setSubmitting(true);
    await fetch("/api/notifications/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradeId: current.id, changes: draft }),
    });
    setSubmitting(false);
    popFromQueue();
  }

  const closesDate = new Date(current.closes_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6"
        style={{ backgroundColor: "var(--panel-raised)", border: "1px solid var(--line)" }}
      >
        <p
          className="font-display text-xl font-semibold mb-1"
          style={{ color: "var(--amber)" }}
        >
          Trade Notification!
        </p>
        <p className="text-xs mb-4" style={{ color: "var(--chalk-muted)" }}>
          Open until {closesDate}
        </p>

        {!expanded ? (
          <>
            <p className="text-sm mb-1" style={{ color: "var(--chalk-muted)" }}>
              Teams involved:
            </p>
            <div
              className="rounded-lg p-3 mb-5 text-sm"
              style={{ backgroundColor: "var(--court-bg)", border: "1px solid var(--line)" }}
            >
              {current.teams.join(", ")}
              {current.note && (
                <p className="text-xs mt-2" style={{ color: "var(--chalk-muted)" }}>
                  {current.note}
                </p>
              )}
            </div>
            <p className="text-sm mb-3">Would you like to change your bets?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setExpanded(true)}
                className="flex-1 rounded-lg py-2.5 font-display font-medium"
                style={{ backgroundColor: "var(--playoffs)", color: "#0b0f14" }}
              >
                Yes
              </button>
              <button
                onClick={handleNo}
                className="flex-1 rounded-lg py-2.5 font-display font-medium"
                style={{ backgroundColor: "var(--eliminated)", color: "#0b0f14" }}
              >
                No
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-3 mb-5">
              {current.teams.map((team) => (
                <div key={team}>
                  <label className="text-xs mb-1 block" style={{ color: "var(--chalk-muted)" }}>
                    {team}
                  </label>
                  <select
                    value={draft[team] ?? ""}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, [team]: e.target.value as Category }))
                    }
                    className="w-full rounded px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: "var(--court-bg)",
                      border: "1px solid var(--line)",
                      color: "var(--chalk)",
                    }}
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
            <div className="flex gap-3">
              <button
                onClick={handleConfirm}
                disabled={submitting}
                className="flex-1 rounded-lg py-2.5 font-display font-medium disabled:opacity-40"
                style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
              >
                {submitting ? "Saving..." : "Confirm"}
              </button>
              <button
                onClick={handleComeBackLater}
                className="flex-1 rounded-lg py-2.5 font-display font-medium"
                style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
              >
                Come back later
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
