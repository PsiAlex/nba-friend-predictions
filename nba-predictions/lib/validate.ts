import { TEAMS, REQUIRED_COUNTS, Category, Conference } from "./teams";

export type PicksMap = Record<string, Category>; // team name -> category

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePicks(picks: PicksMap): ValidationResult {
  const errors: string[] = [];
  const conferences: Conference[] = ["East", "West"];

  for (const conf of conferences) {
    const teamsInConf = TEAMS.filter((t) => t.conference === conf);
    const counts: Record<Category, number> = {
      Playoffs: 0,
      "Play-In": 0,
      Eliminated: 0,
    };
    let missing = 0;

    for (const team of teamsInConf) {
      const pick = picks[team.name];
      if (!pick) {
        missing++;
        continue;
      }
      counts[pick]++;
    }

    if (missing > 0) {
      errors.push(`${conf}: ${missing} team(s) still need a pick.`);
      continue;
    }

    for (const cat of Object.keys(REQUIRED_COUNTS) as Category[]) {
      if (counts[cat] !== REQUIRED_COUNTS[cat]) {
        errors.push(
          `${conf}: you have ${counts[cat]} team(s) marked "${cat}", but it must be exactly ${REQUIRED_COUNTS[cat]}.`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
