import { describe, expect, it } from 'vitest';
import { buildRounds, quizClips, starsFor } from '../src/game/rounds';
import { finishLevel, parseGame, emptyGame } from '../src/game/state';
import { contributedMedia } from '../src/materials';

describe('game rounds', () => {
  it('every level from 2 to 100 has a full set of answerable rounds', () => {
    for (let id = 2; id <= 100; id++) {
      const rounds = buildRounds(id);
      expect(rounds.length).toBeGreaterThanOrEqual(4);
      for (const r of rounds) {
        const n = r.kind === 'pick-picture' ? r.images.length : r.options.length;
        expect(r.answer).toBeGreaterThanOrEqual(0);
        expect(r.answer).toBeLessThan(n);
        if (r.kind !== 'pick-picture') expect(new Set(r.options).size).toBe(r.options.length);
      }
    }
  });
  it('levels always play the same way', () => {
    expect(buildRounds(21)).toEqual(buildRounds(21));
  });
  it('never uses a clip whose meaning is still being confirmed as an answer', () => {
    const unsure = contributedMedia.filter(m => m.note).map(m => m.id);
    expect(quizClips.some(c => unsure.includes(c.id))).toBe(false);
    for (let id = 2; id <= 100; id++) for (const r of buildRounds(id)) if (r.kind === 'clip') expect(unsure).not.toContain(r.clipId);
  });
  it('stars reward first-try answers', () => {
    expect(starsFor(4, 4)).toBe(3);
    expect(starsFor(2, 4)).toBe(2);
    expect(starsFor(1, 4)).toBe(1);
  });
});

describe('game progress', () => {
  it('stars only go up and XP is earned once per level', () => {
    const a = finishLevel(emptyGame, 21, 2);
    expect(a.xpGained).toBe(10);
    const b = finishLevel(a.next, 21, 1);
    expect(b.xpGained).toBe(0);
    expect(b.next.stars[21]).toBe(2);
  });
  it('ignores tampered storage and recomputes XP', () => {
    const g = parseGame(JSON.stringify({ stars: { 21: 3, 999: 3, 22: 7 }, xp: 99999 }));
    expect(g.stars).toEqual({ 21: 3 });
    expect(g.xp).toBe(10);
  });
});

import { existsSync, statSync } from 'node:fs';
describe('3D world assets', () => {
  it('ships every Blender landmark as a small compressed GLB', () => {
    for (const n of ['arch', 'kubo', 'store', 'jeepney', 'storytree', 'library']) {
      const f = `public/world/models/${n}.glb`;
      expect(existsSync(f)).toBe(true);
      expect(statSync(f).size).toBeLessThan(120_000);
    }
  });
  it('level 1 is the orientation, played in the world', () => {
    const r = buildRounds(1);
    expect(r.length).toBe(3);
    expect(r.every(x => x.kind === 'fact')).toBe(true);
  });
});
