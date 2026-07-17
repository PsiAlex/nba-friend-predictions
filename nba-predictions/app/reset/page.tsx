"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { USERS } from "@/lib/teams";

const ADMIN_USER = "Alex";

export default function ResetPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [target, setTarget] = useState<"all" | string>("");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setCurrentUser(d.user ?? null);
        setChecked(true);
      });
  }, []);

  async function doReset() {
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/admin/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }
    setDone(target === "all" ? "Everyone was reset." : `${target}'s picks were reset.`);
    setConfirming(false);
    setTarget("");
  }

  if (!checked) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--chalk-muted)" }}>Loading...</p>
      </main>
    );
  }

  if (currentUser !== ADMIN_USER) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 text-center">
        <div>
          <p className="mb-4" style={{ color: "var(--chalk-muted)" }}>
            Only Alex can reset bets.
          </p>
          <a
            href="/bets"
            className="inline-block rounded-lg px-6 py-3 font-display font-medium"
            style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
          >
            Back to bets
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-xl mx-auto">
      <a href="/bets" className="text-sm underline" style={{ color: "var(--chalk-muted)" }}>
        &larr; back to bets
      </a>
      <h1 className="font-display text-3xl font-semibold mt-4 mb-2">Reset Bets</h1>
      <p className="text-sm mb-8" style={{ color: "var(--chalk-muted)" }}>
        This erases picks completely and unlocks them so someone can start over.
        This can&rsquo;t be undone.
      </p>

      {done && (
        <div
          className="rounded-lg px-4 py-3 mb-6 text-sm"
          style={{ backgroundColor: "var(--playoffs-bg)", color: "var(--playoffs)" }}
        >
          {done}
        </div>
      )}

      <div
        className="rounded-lg p-5 space-y-4"
        style={{ backgroundColor: "var(--panel)", border: "1px solid var(--line)" }}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            onClick={() => {
              setTarget("all");
              setConfirming(true);
              setDone(null);
            }}
            className="rounded-lg py-3 text-sm font-display"
            style={{
              backgroundColor: target === "all" ? "var(--eliminated-bg)" : "var(--court-bg)",
              color: target === "all" ? "var(--eliminated)" : "var(--chalk)",
              border: "1px solid var(--line)",
            }}
          >
            Everyone
          </button>
          {USERS.map((u) => (
            <button
              key={u}
              onClick={() => {
                setTarget(u);
                setConfirming(true);
                setDone(null);
              }}
              className="rounded-lg py-3 text-sm font-display"
              style={{
                backgroundColor: target === u ? "var(--eliminated-bg)" : "var(--court-bg)",
                color: target === u ? "var(--eliminated)" : "var(--chalk)",
                border: "1px solid var(--line)",
              }}
            >
              {u}
            </button>
          ))}
        </div>

        {confirming && target && (
          <div
            className="rounded-lg p-4"
            style={{ backgroundColor: "var(--eliminated-bg)" }}
          >
            <p className="text-sm mb-3" style={{ color: "var(--eliminated)" }}>
              Are you sure you want to erase{" "}
              {target === "all" ? "everyone's" : `${target}'s`} picks? This can&rsquo;t
              be undone.
            </p>
            {error && (
              <p className="text-sm mb-3" style={{ color: "var(--eliminated)" }}>
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button
                onClick={doReset}
                disabled={submitting}
                className="flex-1 rounded-lg py-2.5 font-display font-medium disabled:opacity-40"
                style={{ backgroundColor: "var(--eliminated)", color: "#0b0f14" }}
              >
                {submitting ? "Resetting..." : "Yes, reset"}
              </button>
              <button
                onClick={() => {
                  setConfirming(false);
                  setTarget("");
                }}
                className="flex-1 rounded-lg py-2.5 font-display font-medium"
                style={{ backgroundColor: "var(--panel-raised)", border: "1px solid var(--line)" }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
