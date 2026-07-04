export interface TradeRow {
  id: number;
  team_a: string;
  team_b: string;
  opened_at: string;
  closes_at: string;
  note: string | null;
}

export const TRADE_WINDOW_DAYS = 5;

export function activeTradeTeams(trades: TradeRow[]): Set<string> {
  const now = Date.now();
  const teams = new Set<string>();
  for (const t of trades) {
    if (new Date(t.closes_at).getTime() > now) {
      teams.add(t.team_a);
      teams.add(t.team_b);
    }
  }
  return teams;
}
