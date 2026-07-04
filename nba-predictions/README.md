# Playoff Picks

A private prediction tracker for 4 friends: pick which NBA teams make the
playoffs, the play-in, or get eliminated. Live standings decide who's right,
and the site calculates who owes who money.

See the setup guide your Claude conversation walked through for full
click-by-click deployment instructions (GitHub → Supabase → Vercel).

## Quick reference

- `supabase-schema.sql` — run once in the Supabase SQL editor
- `.env.local.example` — copy to `.env.local` for local dev, and add the same
  variables in Vercel's Project Settings for production
- `vercel.json` — a daily cron job that refreshes standings from ESPN's public
  API (Vercel's free tier only allows once-a-day cron; see the setup guide for
  how to get more frequent updates for free using an external scheduler)

## Local development

```bash
npm install
cp .env.local.example .env.local   # then fill in real values
npm run dev
```

## How the money works

- Every team you pick gets sorted into Playoffs (top 6 seed), Play-In (7-10),
  or Eliminated (11-15), based on live conference standings.
- Once everyone's picks are locked in, whoever guessed a team's category
  correctly gets $2 from everyone who guessed it wrong, for that team.
- If nobody got a team right, no money changes hands for it.
- If a listed star player gets traded, flag it on the Trades page — both
  teams reopen for pick changes for 5 days, even after lock-in.
