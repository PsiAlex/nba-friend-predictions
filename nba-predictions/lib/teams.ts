export type Conference = "East" | "West";

export interface Team {
  name: string;
  conference: Conference;
  espnAbbrev: string;
}

export const TEAMS: Team[] = [
  // Eastern Conference
  { name: "Atlanta Hawks", conference: "East", espnAbbrev: "ATL" },
  { name: "Boston Celtics", conference: "East", espnAbbrev: "BOS" },
  { name: "Brooklyn Nets", conference: "East", espnAbbrev: "BKN" },
  { name: "Charlotte Hornets", conference: "East", espnAbbrev: "CHA" },
  { name: "Chicago Bulls", conference: "East", espnAbbrev: "CHI" },
  { name: "Cleveland Cavaliers", conference: "East", espnAbbrev: "CLE" },
  { name: "Detroit Pistons", conference: "East", espnAbbrev: "DET" },
  { name: "Indiana Pacers", conference: "East", espnAbbrev: "IND" },
  { name: "Miami Heat", conference: "East", espnAbbrev: "MIA" },
  { name: "Milwaukee Bucks", conference: "East", espnAbbrev: "MIL" },
  { name: "New York Knicks", conference: "East", espnAbbrev: "NY" },
  { name: "Orlando Magic", conference: "East", espnAbbrev: "ORL" },
  { name: "Philadelphia 76ers", conference: "East", espnAbbrev: "PHI" },
  { name: "Toronto Raptors", conference: "East", espnAbbrev: "TOR" },
  { name: "Washington Wizards", conference: "East", espnAbbrev: "WSH" },
  // Western Conference
  { name: "Dallas Mavericks", conference: "West", espnAbbrev: "DAL" },
  { name: "Denver Nuggets", conference: "West", espnAbbrev: "DEN" },
  { name: "Golden State Warriors", conference: "West", espnAbbrev: "GS" },
  { name: "Houston Rockets", conference: "West", espnAbbrev: "HOU" },
  { name: "LA Clippers", conference: "West", espnAbbrev: "LAC" },
  { name: "Los Angeles Lakers", conference: "West", espnAbbrev: "LAL" },
  { name: "Memphis Grizzlies", conference: "West", espnAbbrev: "MEM" },
  { name: "Minnesota Timberwolves", conference: "West", espnAbbrev: "MIN" },
  { name: "New Orleans Pelicans", conference: "West", espnAbbrev: "NO" },
  { name: "Oklahoma City Thunder", conference: "West", espnAbbrev: "OKC" },
  { name: "Phoenix Suns", conference: "West", espnAbbrev: "PHX" },
  { name: "Portland Trail Blazers", conference: "West", espnAbbrev: "POR" },
  { name: "Sacramento Kings", conference: "West", espnAbbrev: "SAC" },
  { name: "San Antonio Spurs", conference: "West", espnAbbrev: "SA" },
  { name: "Utah Jazz", conference: "West", espnAbbrev: "UTAH" },
];

export const USERS = ["Alex", "Axel", "Luis", "Jonas", "Leo"] as const;
export type UserName = (typeof USERS)[number];

export type Category = "Playoffs" | "Play-In" | "Eliminated";
export const CATEGORIES: Category[] = ["Playoffs", "Play-In", "Eliminated"];

// Required count of teams per category, per conference
export const REQUIRED_COUNTS: Record<Category, number> = {
  Playoffs: 6,
  "Play-In": 4,
  Eliminated: 5,
};

export function categoryFromSeed(seed: number): Category {
  if (seed <= 6) return "Playoffs";
  if (seed <= 10) return "Play-In";
  return "Eliminated";
}

export function teamsForConference(conf: Conference): Team[] {
  return TEAMS.filter((t) => t.conference === conf).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}
