import { describe, expect, it } from 'vitest';
import { completeOrientation, completeReview, currentStreak, initialProgress, nextAction, recordPractice, restoreProgress, weekPracticeCount } from '../src/learning';

describe('practice days and streak (Asia/Manila calendar days)', () => {
  it('counts a practice day once, however many activities happen that day', () => {
    const p = recordPractice(recordPractice(initialProgress, '2026-12-07'), '2026-12-07');
    expect(p.practiceDays).toEqual(['2026-12-07']);
  });
  it('keeps the streak alive until the end of the next day, then resets', () => {
    const days = ['2026-12-04', '2026-12-05', '2026-12-06'];
    expect(currentStreak(days, '2026-12-06')).toBe(3);
    expect(currentStreak(days, '2026-12-07')).toBe(3);   // not practiced yet today: still alive
    expect(currentStreak(days, '2026-12-08')).toBe(0);   // a full day missed
  });
  it('counts practice days in the current Monday–Sunday week for the weekly quest', () => {
    expect(weekPracticeCount(['2026-12-05', '2026-12-07', '2026-12-08', '2026-12-10'], '2026-12-10')).toBe(3); // Mon 7 .. Sun 13
  });
  it('separates showing up from learning: a review adds a practice day but no new completed level or XP', () => {
    const done = completeOrientation(initialProgress, '2026-12-01');
    const reviewed = completeReview(done, '2026-12-02');
    expect(reviewed.completed).toEqual([1]);
    expect(reviewed.xp).toBe(done.xp);
    expect(reviewed.practiceDays).toEqual(['2026-12-01', '2026-12-02']);
    expect(reviewed.reviewStep).toBe(1);
    expect(reviewed.reviewAt).toBe('2026-12-05');   // the next interval (3 days)
  });
  it('restores saved practice days and ignores malformed ones', () => {
    const p = restoreProgress(JSON.stringify({ completed: [1], practiceDays: ['2026-12-01', 'nope', 3, '2026-12-01'], reviewStep: 2 }));
    expect(p.practiceDays).toEqual(['2026-12-01']);
    expect(p.reviewStep).toBe(2);
  });
});

describe('one obvious next action on Home', () => {
  it('starts new learners on the first lesson', () => {
    expect(nextAction(initialProgress, '2026-12-07').kind).toBe('start');
  });
  it('puts a due review ahead of new material', () => {
    const p = { ...completeOrientation(initialProgress, '2026-12-01') };
    const a = nextAction(p, '2026-12-02');
    expect(a.kind).toBe('review');
    expect(a.label).toMatch(/Review/);
  });
  it('otherwise continues to the next open lesson', () => {
    const p = completeOrientation(initialProgress, '2026-12-01');
    const a = nextAction(p, '2026-12-01');
    expect(a.kind).toBe('continue');
    expect(a.levelId).toBe(2);
  });
});
