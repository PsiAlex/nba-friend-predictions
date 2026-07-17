export interface TradeRow {
  id: number;
  teams: string[];
  opened_at: string;
  closes_at: string;
  note: string | null;
  created_by?: string;
}

export const TRADE_WINDOW_DAYS = 5;

export function activeTradeTeams(trades: TradeRow[]): Set<string> {
  const now = Date.now();
  const teams = new Set<string>();
  for (const t of trades) {
    if (new Date(t.closes_at).getTime() > now) {
      for (const team of t.teams ?? []) teams.add(team);
    }
  }
  return teams;
}

// Which active trade (if any) covers a given team — used by the picks
// editor to know which trade's window a team belongs to.
export function activeTradeFor(trades: TradeRow[], team: string): TradeRow | null {
  const now = Date.now();
  for (const t of trades) {
    if (new Date(t.closes_at).getTime() > now && (t.teams ?? []).includes(team)) {
      return t;
    }
  }
  return null;
}
