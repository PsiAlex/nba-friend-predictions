"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { USERS } from "@/lib/teams";

// Colors scoped to this page only — the rest of the site keeps its
// dark court/amber theme, only the login screen uses navy/orange.
const NAVY_BG = "#0b1050";
const ORANGE = "#f2801f";
const ORANGE_BRIGHT = "#ff9a3d";
const CARD_BG = "#151a5e";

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
    <main
      className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: NAVY_BG }}
    >
      <div className="w-full max-w-2xl">
        <div className="text-center mb-10">
          <p
            className="font-serif uppercase tracking-[0.3em] text-xs font-semibold"
            style={{ color: ORANGE }}
          >
            Season 2025&ndash;26
          </p>
          <h1 className="font-serif text-4xl font-bold mt-3" style={{ color: "#f5f3ec" }}>
            Playoff Picks
          </h1>
          <p className="mt-3 font-serif text-base" style={{ color: "#8a8fc0" }}>
            Pick your name, enter your PIN.
          </p>
        </div>

        {!name ? (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
            {USERS.map((n) => (
              <button
                key={n}
                onClick={() => setName(n)}
                className="rounded py-8 font-serif text-lg font-medium transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: ORANGE,
                  color: "#1a1300",
                  border: "3px solid #05070f",
                }}
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={submit} className="max-w-sm mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-serif text-2xl font-bold" style={{ color: "#f5f3ec" }}>
                {name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setName(null);
                  setPin("");
                  setError(null);
                }}
                className="font-serif text-sm underline"
                style={{ color: "#8a8fc0" }}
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
              className="w-full text-center text-2xl tracking-[0.5em] rounded py-4 outline-none font-serif"
              style={{
                backgroundColor: CARD_BG,
                border: "2px solid #2a3080",
                color: "#f5f3ec",
              }}
            />
            {error && (
              <p className="font-serif text-sm" style={{ color: "#ff6b6b" }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pin.length !== 4 || loading}
              className="w-full rounded py-3 font-serif font-bold text-lg disabled:opacity-40"
              style={{ backgroundColor: ORANGE, color: "#1a1300", border: "3px solid #05070f" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = ORANGE_BRIGHT)}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = ORANGE)}
            >
              {loading ? "Checking..." : "Enter"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
