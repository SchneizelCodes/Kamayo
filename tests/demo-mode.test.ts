import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEMO_MODE, DEMO_STORAGE_KEYS, resetDemoData } from '../src/demo';
import { mayaLine, mayaPose } from '../src/components/MayaReaction';

describe('demo mode', () => {
  it('is on by default so public demos collect no account data', () => {
    expect(process.env.NEXT_PUBLIC_KAMAYO_DEMO ?? 'on').not.toBe('off');
    expect(DEMO_MODE).toBe(true);
  });

  it('reset clears every Kamayo key and the saved lesson step', () => {
    const removed: string[] = []; const removedSession: string[] = [];
    resetDemoData({ removeItem: k => { removed.push(k); } }, { removeItem: k => { removedSession.push(k); } });
    expect(removed).toEqual([...DEMO_STORAGE_KEYS]);
    expect(removed).toContain('kamayo-preview-v1');
    expect(removedSession).toEqual(['kamayo-orientation-step', 'kamayo-intro-seen']);
  });

  it('reset survives blocked storage', () => {
    expect(() => resetDemoData({ removeItem: () => { throw new Error('blocked'); } }, null)).not.toThrow();
  });

  it('creates no Supabase client and never submits the sign-in form in demo mode', () => {
    const account = readFileSync('src/account.tsx', 'utf8');
    expect(account).toMatch(/backend = !DEMO_MODE && url && key/);
    const auth = readFileSync('src/components/AuthPage.tsx', 'utf8');
    expect(auth).toMatch(/if \(DEMO_MODE\) return;/);
    expect(auth).toMatch(/<fieldset disabled=\{DEMO_MODE\}/);
  });
});

describe('Maya reactions', () => {
  it('uses different poses for right, wrong and complete', () => {
    const right = mayaPose('correct'); const wrong = mayaPose('retry'); const done = mayaPose('complete');
    expect(new Set([right, wrong, done]).size).toBe(3);
    expect(right).toMatch(/^\/visual\/maya\/pose-.+\.webp$/);
  });

  it('only uses existing pose art and never a signing pose', () => {
    for (const mood of ['correct', 'retry', 'complete'] as const) for (let v = 0; v < 4; v++) {
      const file = `public${mayaPose(mood, v)}`;
      expect(() => readFileSync(file)).not.toThrow();
      expect(file).not.toMatch(/sign/);
      expect(mayaLine(mood, v).length).toBeGreaterThan(0);
    }
  });
});

import { parseMusicSetting } from '../src/music';
import { stages } from '../src/learning';

describe('music and world map', () => {
  it('music follows the saved choice, else the demo default', () => {
    expect(parseMusicSetting(null, true)).toBe(true);
    expect(parseMusicSetting('off', true)).toBe(false);
    expect(parseMusicSetting('on', false)).toBe(true);
  });
  it('the world map has one island button per stage in both layouts', () => {
    const src = readFileSync('src/components/WorldMap.tsx', 'utf8');
    const block = (name: string) => (src.match(new RegExp(`${name}: \\[(.*?)\\]\\],`))?.[1] ?? '').split('], [').length;
    expect(block('wide')).toBe(stages.length);
    expect(block('tall')).toBe(stages.length);
  });
});
