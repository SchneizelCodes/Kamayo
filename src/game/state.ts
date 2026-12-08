// Game progress for guests (2026-12-07, extended 2026-12-08): stars per level, game XP, the
// review list of missed signs, shells to spend, and a few game settings. Kept only in this browser
// next to the preview progress. Accounts are off in demo mode, so nothing is sent anywhere.
export const GAME_STORAGE_KEY = 'kamayo-game-v1';
export type TimeOfDay = 'auto' | 'morning' | 'afternoon' | 'evening' | 'night';
export type GameState = {
  stars: Record<number, number>; xp: number; seenStory: number[];
  /** Missed sign or word key → how many times it was missed since its last review. */
  missed: Record<string, number>;
  /** Shells spent in the shop; earned shells are worked out from stars. */
  spent: number; owned: string[]; equipped: Record<string, string>;
  unlockAll: boolean; tutorialDone: boolean; timeOfDay: TimeOfDay;
  /** XP earned per Manila date (YYYY-MM-DD), for the weekly board. */
  daily: Record<string, number>;
};
export const emptyGame: GameState = { stars: {}, xp: 0, seenStory: [], missed: {}, spent: 0, owned: [], equipped: {}, unlockAll: false, tutorialDone: false, timeOfDay: 'auto', daily: {} };
const fresh = (): GameState => ({ ...emptyGame, stars: {}, seenStory: [], missed: {}, owned: [], equipped: {}, daily: {} });
const KEY = /^[a-z0-9][a-z0-9' -]{0,40}$/;
const TIMES: TimeOfDay[] = ['auto', 'morning', 'afternoon', 'evening', 'night'];

export function parseGame(raw: string | null): GameState {
  try {
    const g = JSON.parse(raw || '{}');
    const stars: Record<number, number> = {};
    if (g && typeof g.stars === 'object') for (const [k, v] of Object.entries(g.stars)) {
      const id = Number(k); const n = Number(v);
      if (Number.isInteger(id) && id >= 1 && id <= 100 && [1, 2, 3].includes(n)) stars[id] = n;
    }
    const seenStory = Array.isArray(g.seenStory) ? g.seenStory.filter((n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 5) : [];
    const missed: Record<string, number> = {};
    if (g && typeof g.missed === 'object' && g.missed) for (const [k, v] of Object.entries(g.missed)) { const n = Number(v); if (KEY.test(k) && Number.isInteger(n) && n > 0 && n < 1000) missed[k] = n; }
    const owned = Array.isArray(g.owned) ? [...new Set(g.owned.filter((s: unknown) => typeof s === 'string' && KEY.test(s)))] as string[] : [];
    const equipped: Record<string, string> = {};
    if (g && typeof g.equipped === 'object' && g.equipped) for (const [k, v] of Object.entries(g.equipped)) if (KEY.test(k) && typeof v === 'string' && owned.includes(v)) equipped[k] = v;
    const daily: Record<string, number> = {};
    if (g && typeof g.daily === 'object' && g.daily) for (const [k, v] of Object.entries(g.daily)) { const n = Number(v); if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(n) && n >= 0 && n <= 5000) daily[k] = n; }
    const base = { ...fresh(), stars, seenStory, missed, owned, equipped, daily, unlockAll: g.unlockAll === true, tutorialDone: g.tutorialDone === true, timeOfDay: TIMES.includes(g.timeOfDay) ? g.timeOfDay : 'auto' };
    // XP and shells are recomputed from stars so they can't be inflated by editing storage.
    const spent = Number(g.spent); base.spent = Number.isFinite(spent) && spent >= 0 ? Math.min(spent, shellsEarned(stars) + Object.keys(stars).length * 5) : 0;
    return { ...base, xp: Object.values(stars).length * 10 };
  } catch { return fresh(); }
}
export function readGame(): GameState { try { return parseGame(localStorage.getItem(GAME_STORAGE_KEY)); } catch { return fresh(); } }
export function writeGame(g: GameState) { try { localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(g)); } catch { /* Optional. */ } }

/** Record a finished level. Stars only go up; XP is earned once per level. */
export function finishLevel(g: GameState, levelId: number, stars: number, today?: string): { next: GameState; xpGained: number } {
  const had = g.stars[levelId] ?? 0;
  const nextStars = { ...g.stars, [levelId]: Math.max(had, stars) };
  const xpGained = had ? 0 : 10;
  const daily = today ? { ...g.daily, [today]: (g.daily[today] ?? 0) + xpGained + 2 } : g.daily;
  return { next: { ...g, stars: nextStars, xp: Object.keys(nextStars).length * 10, daily }, xpGained };
}
export function stageStars(g: GameState, stage: number) {
  let total = 0, cleared = 0;
  for (let id = stage * 20 + 1; id <= stage * 20 + 20; id++) { const s = g.stars[id] ?? 0; total += s; if (s) cleared++; }
  return { total, cleared };
}

/* ---- locked progression: one level after another, one island after another ---- */
export function isLevelOpen(g: GameState, levelId: number, orientationDone = false): boolean {
  if (g.unlockAll || levelId <= 1) return true;
  const prev = levelId - 1;
  return Boolean(g.stars[prev]) || (prev === 1 && orientationDone);
}
export function isIslandOpen(g: GameState, stage: number, orientationDone = false): boolean {
  return g.unlockAll || stage === 0 || isLevelOpen(g, stage * 20 + 1, orientationDone);
}

/* ---- review list ---- */
export function noteMiss(g: GameState, key: string): GameState {
  const k = key.toLowerCase(); if (!KEY.test(k)) return g;
  return { ...g, missed: { ...g.missed, [k]: (g.missed[k] ?? 0) + 1 } };
}
export function noteReviewed(g: GameState, key: string): GameState {
  const missed = { ...g.missed }; delete missed[key.toLowerCase()]; return { ...g, missed };
}

/* ---- rewards: shells (currency) and ranks ---- */
const shellsEarned = (stars: Record<number, number>) => Object.values(stars).reduce((a, s) => a + s * 10, 0);
/** Shells to spend: 10 per star plus 5 per cleared level (15–35 a level), minus what was spent. */
export function shellsFor(g: GameState): number {
  const n = Object.values(g.stars).length;
  return Math.max(0, shellsEarned(g.stars) + n * 5 - g.spent);
}
export const RANKS = [
  { at: 0, name: 'Iron', color: '#7d8590' },
  { at: 10, name: 'Bronze', color: '#b07a45' },
  { at: 20, name: 'Silver', color: '#8f9aa6' },
  { at: 40, name: 'Gold', color: '#d4a017' },
  { at: 60, name: 'Platinum', color: '#3fa7a0' },
  { at: 80, name: 'Diamond', color: '#4a8fe0' },
  { at: 100, name: 'Champion', color: '#c0392b' },
] as const;
export function rankFor(cleared: number) {
  let i = 0; for (let k = 0; k < RANKS.length; k++) if (cleared >= RANKS[k].at) i = k;
  const next = RANKS[i + 1];
  return { ...RANKS[i], index: i, next: next ? { name: next.name, at: next.at } : null };
}
