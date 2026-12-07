import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { displayTitle } from '../src/dictionary';

const css = fs.readFileSync('src/styles.css', 'utf8');

describe('phone layout keeps the next learning action near the top', () => {
  it('caps decorative page banners on phones so lessons and search start above the fold', () => {
    expect(css).toMatch(/@media \(max-width: 760px\) \{[^}]*\.page-banner \{[^}]*max-height: 132px/);
  });
  it('lets section headings wrap instead of squeezing their actions into a narrow column', () => {
    expect(css).toMatch(/@media \(max-width: 520px\) \{[^}]*\.section-heading \{[^}]*flex-wrap: wrap/);
  });
  it('sizes the dialog signer canvas so its controls fit on a phone screen', () => {
    expect(css).toMatch(/\.content-dialog \.lesson-materials \.signer-shell--portrait \.signer-stage \{[^}]*50svh/);
  });
});

describe('dictionary titles', () => {
  it('uses one display form on the card and in the opened entry', () => {
    expect(displayTitle('hello')).toBe('Hello');
    expect(displayTitle('I do not understand')).toBe('I do not understand');
  });
});
