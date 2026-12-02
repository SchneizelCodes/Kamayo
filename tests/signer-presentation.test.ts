import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { SignerPlayerShell } from '../src/components/SignerPlayerShell';
import { LessonMaterials } from '../src/components/LessonMaterials';
import { contributedMedia, MATERIAL_MEDIA_VERSION, materialVideoUrl, materialPosterUrl } from '../src/materials';

describe('silent signer-focused demonstrations', () => {
  it('reserves the same canvas before metadata and starts muted', () => {
    const html = renderToStaticMarkup(React.createElement(SignerPlayerShell, {
      title: 'Hello', src: materialVideoUrl('hello'), isContributedMedia: true,
    }));
    expect(html).toContain('muted=""');
    expect(html).toContain('width="720"');
    expect(html).toContain('height="960"');
  });
  it('shows observed clip movements instead of the generic framing checklist', () => {
    const html = renderToStaticMarkup(React.createElement(LessonMaterials, { concepts: ['hello'], mediaIds: ['hello'] }));
    expect(html).toContain('Movement in this clip');
    expect(html).toContain('The signer raises an open hand beside the face');
    expect(html).not.toContain('Check that the face, hands and signing space');
    expect(html).not.toContain('Watch the full signer, then replay');
  });
  it('covers all supplied recordings with distinct observations and safe crop/poster metadata', () => {
    expect(contributedMedia).toHaveLength(20);
    expect(new Set(contributedMedia.map(m => m.movementSteps.join(' '))).size).toBe(20);
    for (const media of contributedMedia) {
      expect(media.movementSteps.length).toBeGreaterThanOrEqual(2);
      expect(media.cropTop).toBeGreaterThanOrEqual(0);
      expect(media.cropTop).toBeLessThanOrEqual(480);
      expect(media.posterTime).toBeGreaterThan(0);
      expect(media.status).toBe('awaiting_review');
      expect(materialVideoUrl(media.id)).toContain(`v=${MATERIAL_MEDIA_VERSION}`);
      expect(materialPosterUrl(media.id)).toContain(`v=${MATERIAL_MEDIA_VERSION}`);
    }
  });
});
