// Game progress for guests (2026-12-07): stars per level and game XP, kept only in this browser
// next to the preview progress. Accounts are off in demo mode, so nothing is sent anywhere.
export const GAME_STORAGE_KEY = 'kamayo-game-v1';
export type GameState = { stars: Record<number, number>; xp: number; seenStory: number[] };
export const emptyGame: GameState = { stars: {}, xp: 0, seenStory: [] };

export function parseGame(raw: string | null): GameState {
  try {
    const g = JSON.parse(raw || '{}');
    const stars: Record<number, number> = {};
    if (g && typeof g.stars === 'object') for (const [k, v] of Object.entries(g.stars)) {
      const id = Number(k); const n = Number(v);
      if (Number.isInteger(id) && id >= 1 && id <= 100 && [1, 2, 3].includes(n)) stars[id] = n;
    }
    const seenStory = Array.isArray(g.seenStory) ? g.seenStory.filter((n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 5) : [];
    // XP is recomputed from stars so it can't be inflated by editing storage.
    return { stars, xp: Object.values(stars).length * 10, seenStory };
  } catch { return { ...emptyGame, stars: {}, seenStory: [] }; }
}
export function readGame(): GameState { try { return parseGame(localStorage.getItem(GAME_STORAGE_KEY)); } catch { return { ...emptyGame, stars: {}, seenStory: [] }; } }
export function writeGame(g: GameState) { try { localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(g)); } catch { /* Optional. */ } }

/** Record a finished level. Stars only go up; XP is earned once per level. */
export function finishLevel(g: GameState, levelId: number, stars: number): { next: GameState; xpGained: number } {
  const had = g.stars[levelId] ?? 0;
  const nextStars = { ...g.stars, [levelId]: Math.max(had, stars) };
  return { next: { ...g, stars: nextStars, xp: Object.keys(nextStars).length * 10 }, xpGained: had ? 0 : 10 };
}
export function stageStars(g: GameState, stage: number) {
  let total = 0, cleared = 0;
  for (let id = stage * 20 + 1; id <= stage * 20 + 20; id++) { const s = g.stars[id] ?? 0; total += s; if (s) cleared++; }
  return { total, cleared };
}
