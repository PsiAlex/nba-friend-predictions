"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const NAMES = ["Alex", "Axel", "Luis", "Jonas"];

export default function LoginPage() {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <p
            className="font-display uppercase tracking-[0.3em] text-xs"
            style={{ color: "var(--amber)" }}
          >
            Season 2025&ndash;26
          </p>
          <h1 className="font-display text-4xl font-semibold mt-2">
            Playoff Picks
          </h1>
          <p className="mt-2 text-sm" style={{ color: "var(--chalk-muted)" }}>
            Pick your name, enter your PIN.
          </p>
        </div>

        {!name ? (
          <div className="grid grid-cols-2 gap-3">
            {NAMES.map((n) => (
              <button
                key={n}
                onClick={() => setName(n)}
                className="rounded-lg py-6 font-display text-xl font-medium transition-colors"
                style={{
                  backgroundColor: "var(--panel)",
                  border: "1px solid var(--line)",
                }}
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl">{name}</span>
              <button
                type="button"
                onClick={() => {
                  setName(null);
                  setPin("");
                  setError(null);
                }}
                className="text-sm underline"
                style={{ color: "var(--chalk-muted)" }}
              >
                not you?
              </button>
            </div>
            <input
              autoFocus
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="PIN"
              className="w-full text-center text-2xl tracking-[0.5em] rounded-lg py-4 outline-none"
              style={{
                backgroundColor: "var(--panel)",
                border: "1px solid var(--line)",
                color: "var(--chalk)",
              }}
            />
            {error && (
              <p className="text-sm" style={{ color: "var(--eliminated)" }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pin.length !== 4 || loading}
              className="w-full rounded-lg py-3 font-display font-medium text-lg disabled:opacity-40"
              style={{ backgroundColor: "var(--amber)", color: "#0b0f14" }}
            >
              {loading ? "Checking..." : "Enter"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
