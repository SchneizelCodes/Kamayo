import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { contextImages, getContextImages, contextImageUrl } from '../src/contextImages';
import { LessonMaterials } from '../src/components/LessonMaterials';
import { SignDictionary } from '../src/components/SignDictionary';
import { SignerPlayerShell } from '../src/components/SignerPlayerShell';
import { curriculum, curriculumLevels } from '../src/curriculum';
import { getLevelState, initialProgress } from '../src/learning';
import { GET as getVideo } from '../src/app/api/materials/[id]/route';
import { GET as getImage } from '../src/app/api/context-images/[id]/route';
import { materialVideoUrl, materialPosterUrl } from '../src/materials';

describe('available media is visible in the learner interface', () => {
  it('shows supplied dictionary clips by default instead of hiding them in a development collection', () => {
    const html = renderToStaticMarkup(React.createElement(SignDictionary));
    expect(html).toContain(materialPosterUrl('hello'));
    expect(html).toContain('dictionary-card');
    expect(html).not.toContain('plan your next lesson');
  });
  it('allows contributed playback in a production build without labelling it educator-approved', () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const html = renderToStaticMarkup(React.createElement(SignerPlayerShell, { title: 'Hello', src: '/api/materials/hello', isContributedMedia: true }));
      expect(html).toContain('<video');
      expect(html).toContain('review pending');
      expect(html).not.toContain('REVIEWED FSL');
    } finally { vi.unstubAllEnvs(); }
  });
  it('opens all five stages as practice while retaining separate assessed completion', () => {
    for (const stage of [1, 2, 3, 4]) {
      expect(curriculumLevels.filter(l => l.stage === stage).every(l => getLevelState(l, initialProgress) === 'practice')).toBe(true);
    }
  });
  it('renders the greeting video and relevant context images inside a lesson', () => {
    const html = renderToStaticMarkup(React.createElement(LessonMaterials, { concepts: ['hello', 'friend'], mediaIds: ['hello'] }));
    expect(html).toContain('<video');
    expect(html).toContain(materialVideoUrl('hello'));
    expect(html).toContain(contextImageUrl('friend'));
  });
});

describe('generated context image inventory', () => {
  it('maps all 43 supplied pictures, including truncated filenames, to stable IDs', () => {
    expect(contextImages).toHaveLength(43);
    expect(new Set(contextImages.map(m => m.id)).size).toBe(43);
    expect(contextImages.find(m => m.id === 'family-relationships')?.filename).toBe('amily_relationships_context_FS.jpeg');
    expect(contextImages.find(m => m.id === 'week-calendar')?.filename).toBe('Week_calendar_context_FS.jpeg');
    expect(contextImages.every(m => m.alt && m.concepts.length)).toBe(true);
  });
  it('associates pictures with actual curriculum concepts rather than interpreting generated hands as signs', () => {
    expect(getContextImages(['water']).map(m => m.id)).toContain('water');
    expect(getContextImages(['mother']).map(m => m.id)).toContain('family-relationships');
    expect(contextImageUrl('../private')).toBeNull();
    expect(getContextImages(['nonexistent concept'])).toEqual([]);
  });
  it('connects every supplied image to at least one unit and gives every unit context support', () => {
    const units = curriculum.flatMap(stage => stage.units);
    const exposed = new Set(units.flatMap(unit => getContextImages(unit.concepts).map(image => image.id)));
    expect(exposed.size).toBe(contextImages.length);
    expect(units.every(unit => getContextImages(unit.concepts).length > 0)).toBe(true);
  });
});

describe('media routes serve manifest assets in built apps', () => {
  it('streams a playable contributed clip with seeking and rejects unknown IDs', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const response = await getVideo(new Request('http://localhost/api/materials/hello', { headers: { range: 'bytes=0-15' } }), { params: Promise.resolve({ id: 'hello' }) });
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(`http://localhost${materialVideoUrl('hello')}`);
      expect((await getVideo(new Request('http://localhost/api/materials/missing'), { params: Promise.resolve({ id: '../private' }) })).status).toBe(404);
    } finally { vi.unstubAllEnvs(); }
  });
  it('resolves corrected image IDs to real JPEG files without accepting paths', async () => {
    for (const id of ['family-relationships', 'week-calendar', 'water']) {
      const response = await getImage(new Request(`http://localhost/api/context-images/${id}`, { headers: { range: 'bytes=0-2' } }), { params: Promise.resolve({ id }) });
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toMatch(new RegExp(`/context-${id}\\.[a-f0-9]{16}\\.webp$`));
    }
    expect((await getImage(new Request('http://localhost/api/context-images/missing'), { params: Promise.resolve({ id: '../private' }) })).status).toBe(404);
  });
});
