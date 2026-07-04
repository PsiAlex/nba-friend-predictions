import { TEAMS, Category, Conference } from "./teams";

export const RATE_PER_TEAM = 2; // $2 per wrong-vs-right pairing, per team

export interface StandingsMap {
  [team: string]: { seed: number; category: Category; conference: Conference };
}

export interface LockedPicks {
  [userName: string]: { picks: Record<string, Category>; locked: boolean };
}

export interface TeamResult {
  team: string;
  conference: Conference;
  actual: Category | null;
  correctUsers: string[];
  incorrectUsers: string[];
  moneyMoved: boolean;
}

export interface UserTotals {
  received: number;
  paid: number;
  net: number;
  netByConference: Record<Conference, number>;
}

export interface ScoringResult {
  teamResults: TeamResult[];
  // ledger[payer][receiver] = amount payer owes receiver
  ledger: Record<string, Record<string, number>>;
  totals: Record<string, UserTotals>;
}

export function computeScoring(
  lockedPicks: LockedPicks,
  standings: StandingsMap
): ScoringResult {
  const users = Object.keys(lockedPicks).filter((u) => lockedPicks[u].locked);
  const ledger: Record<string, Record<string, number>> = {};
  const totals: Record<string, UserTotals> = {};

  for (const u of users) {
    ledger[u] = {};
    totals[u] = {
      received: 0,
      paid: 0,
      net: 0,
      netByConference: { East: 0, West: 0 },
    };
    for (const v of users) {
      if (u !== v) ledger[u][v] = 0;
    }
  }

  const teamResults: TeamResult[] = [];

  for (const team of TEAMS) {
    const standing = standings[team.name];
    const actual = standing ? standing.category : null;

    const correctUsers: string[] = [];
    const incorrectUsers: string[] = [];

    if (actual && users.length >= 2) {
      for (const u of users) {
        const pick = lockedPicks[u].picks[team.name];
        if (!pick) continue;
        if (pick === actual) correctUsers.push(u);
        else incorrectUsers.push(u);
      }
    }

    const moneyMoved = correctUsers.length > 0 && incorrectUsers.length > 0;

    if (moneyMoved) {
      for (const payer of incorrectUsers) {
        for (const receiver of correctUsers) {
          ledger[payer][receiver] += RATE_PER_TEAM;
          totals[payer].paid += RATE_PER_TEAM;
          totals[payer].netByConference[team.conference] -= RATE_PER_TEAM;
          totals[receiver].received += RATE_PER_TEAM;
          totals[receiver].netByConference[team.conference] += RATE_PER_TEAM;
        }
      }
    }

    teamResults.push({
      team: team.name,
      conference: team.conference,
      actual,
      correctUsers,
      incorrectUsers,
      moneyMoved,
    });
  }

  for (const u of users) {
    totals[u].net = totals[u].received - totals[u].paid;
  }

  return { teamResults, ledger, totals };
}
