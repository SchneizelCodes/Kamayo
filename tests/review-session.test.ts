import { describe, expect, it } from 'vitest';
import { advanceReview, startReview } from '../src/learning';

describe('due review session: recall first, mistakes come back', () => {
  it('starts with every orientation question in order', () => {
    expect(startReview(3)).toEqual({ queue: [0, 1, 2], missed: [] });
  });
  it('moves on after a correct answer', () => {
    expect(advanceReview(startReview(3), true)).toEqual({ queue: [1, 2], missed: [] });
  });
  it('sends a missed question to the end of the session once', () => {
    const s = advanceReview(startReview(3), false);
    expect(s).toEqual({ queue: [1, 2, 0], missed: [0] });
    const again = advanceReview({ queue: [0], missed: [0] }, false);   // missed twice: no endless loop
    expect(again.queue).toEqual([]);
  });
});

import { completeOrientation, completeReview, initialProgress } from '../src/learning';
describe('the next review date follows recall', () => {
  it('waits longer after a clean review, and keeps the interval after a miss', () => {
    const done = completeOrientation(initialProgress, '2026-12-01');
    expect(completeReview(done, '2026-12-02', true).reviewAt).toBe('2026-12-05');    // step 1: 3 days
    const missed = completeReview(done, '2026-12-02', false);
    expect(missed.reviewStep).toBe(0);
    expect(missed.reviewAt).toBe('2026-12-03');                                        // back tomorrow
    expect(missed.practiceDays).toContain('2026-12-02');                               // still counts as showing up
  });
});
