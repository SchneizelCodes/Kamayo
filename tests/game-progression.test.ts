import { describe, expect, it } from 'vitest';
import { emptyGame, finishLevel, isIslandOpen, isLevelOpen, noteMiss, noteReviewed, parseGame, rankFor, shellsFor } from '../src/game/state';

describe('locked progression (2026-12-08)', () => {
  it('opens only level 1 at the start, then each level after the one before is cleared', () => {
    expect(isLevelOpen(emptyGame, 1)).toBe(true);
    expect(isLevelOpen(emptyGame, 2)).toBe(false);
    const g = finishLevel(emptyGame, 1, 1).next;
    expect(isLevelOpen(g, 2)).toBe(true);
    expect(isLevelOpen(g, 3)).toBe(false);
  });
  it('opens an island only when every level on the island before it is cleared', () => {
    let g = emptyGame;
    expect(isIslandOpen(g, 0)).toBe(true);
    expect(isIslandOpen(g, 1)).toBe(false);
    for (let id = 1; id <= 19; id++) g = finishLevel(g, id, 2).next;
    expect(isIslandOpen(g, 1)).toBe(false);
    g = finishLevel(g, 20, 1).next;
    expect(isIslandOpen(g, 1)).toBe(true);
    expect(isLevelOpen(g, 21)).toBe(true);
  });
  it('unlock-all (teacher and demo setting) opens everything', () => {
    const g = { ...emptyGame, unlockAll: true };
    expect(isLevelOpen(g, 87)).toBe(true);
    expect(isIslandOpen(g, 4)).toBe(true);
  });
});

describe('review list', () => {
  it('remembers missed signs and clears them after review', () => {
    let g = noteMiss(emptyGame, 'thank-you');
    g = noteMiss(g, 'thank-you');
    expect(g.missed['thank-you']).toBe(2);
    g = noteReviewed(g, 'thank-you');
    expect(g.missed['thank-you']).toBeUndefined();
  });
  it('keeps the review list and settings through storage, dropping junk', () => {
    const g = parseGame(JSON.stringify({ stars: { 1: 3 }, missed: { 'thank-you': 2, '<script>': 'x', hello: -1 }, unlockAll: true, tutorialDone: true }));
    expect(g.missed).toEqual({ 'thank-you': 2 });
    expect(g.unlockAll).toBe(true);
    expect(g.tutorialDone).toBe(true);
  });
});

describe('rewards', () => {
  it('pays shells from stars, so they cannot be inflated by editing storage', () => {
    const g = parseGame(JSON.stringify({ stars: { 1: 3, 2: 1 }, shells: 99999 }));
    expect(shellsFor(g)).toBe(3 * 10 + 1 * 10 + 2 * 5);
  });
  it('ranks climb with cleared levels', () => {
    expect(rankFor(0).name).toBe('Iron');
    expect(rankFor(25).name).toBe('Silver');
    expect(rankFor(100).name).toBe('Champion');
  });
});
