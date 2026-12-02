import { describe, expect, it } from 'vitest';
import { curriculum, curriculumLevels } from '../src/curriculum';
import { contributedMedia, getContributedMedia } from '../src/materials';
import { parseByteRange, canPreviewMaterials } from '../src/server/materialsPreview';
import { dictionaryPlan, searchDictionaryPlan } from '../src/dictionary';
import { eligibleConceptMedia, CATALOGUE_TOPICS, type ReviewedMediaAsset, type ConceptRecord } from '../src/contentContract';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CurriculumExplorer } from '../src/components/CurriculumExplorer';
import { initialProgress } from '../src/learning';

describe('stages and material coverage', () => {
  it('provides specific goals and lesson briefs for all five stages and 100 levels', () => {
    expect(curriculum).toHaveLength(5);
    expect(curriculumLevels).toHaveLength(100);
    expect(new Set(curriculumLevels.map(l => l.id)).size).toBe(100);
    expect(curriculumLevels.filter(l => l.checkpoint)).toHaveLength(20);
    expect(curriculumLevels.filter(l => l.stageCheck)).toHaveLength(5);
    for (const stage of curriculum) {
      expect(stage.units).toHaveLength(4);
      expect(stage.outcomes.length).toBeGreaterThanOrEqual(3);
      for (const unit of stage.units) {
        expect(unit.lessons).toHaveLength(4);
        expect(unit.concepts.length).toBeGreaterThanOrEqual(4);
      }
    }
    expect(curriculumLevels.filter(l => l.published).map(l => l.id)).toEqual([1]);
    expect(curriculumLevels.every(l => l.goal && l.activity && l.materials.length)).toBe(true);
  });
  it('keeps the 20 supplied videos distinct and unapproved, including the combined holiday clip', () => {
    expect(contributedMedia).toHaveLength(20);
    expect(new Set(contributedMedia.map(m => m.filename)).size).toBe(20);
    expect(contributedMedia.every(m => m.status === 'awaiting_review')).toBe(true);
    expect(getContributedMedia('../Hello.mp4')).toBeUndefined();
    expect(getContributedMedia('happy-parents-day')?.concepts).toHaveLength(2);
    expect(curriculum[0].units.some(u => u.mediaIds.includes('hello'))).toBe(true);
    expect(curriculum[1].units.some(u => u.mediaIds.includes('happy-parents-day'))).toBe(false);
  });
});

describe('dictionary and published-media selection', () => {
  it('finds supplied phrases by Filipino alias and keeps stage filters independent', () => {
    expect(dictionaryPlan.length).toBeGreaterThan(100);
    expect(searchDictionaryPlan('salamat', null, true).some(e => e.title === 'thank you')).toBe(true);
    expect(searchDictionaryPlan('mabuti', null, true).some(e => e.title === 'I am fine')).toBe(true);
    expect(searchDictionaryPlan('family', 1, false).some(e => e.title === 'family')).toBe(true);
    expect(searchDictionaryPlan('', 4, true)).toEqual([]);
    expect(searchDictionaryPlan('no such sign xyz', null, false)).toEqual([]);
  });
  it('rejects cross-concept or stale media and requires image descriptions', () => {
    const asset: ReviewedMediaAsset = { id: 'a', conceptId: 'topic-greetings', contentVersion: 1, src: '/sign.mp4', captionText: 'Greeting', performerCredit: 'Contributor', contributorPermissionRef: 'permission', fslReviewedBy: 'reviewer', framingCheckedBy: 'checker', allowLearnerPlayback: true, allowOfflinePack: false, mirrored: false, status: 'published' };
    const concept: ConceptRecord = { ...CATALOGUE_TOPICS[0], status: 'published', mediaAssets: [asset] };
    expect(eligibleConceptMedia(concept)).toHaveLength(1);
    expect(eligibleConceptMedia({ ...concept, contentVersion: 2 })).toEqual([]);
    expect(eligibleConceptMedia({ ...concept, id: 'another-concept' })).toEqual([]);
    expect(eligibleConceptMedia({ ...concept, mediaAssets: [{ ...asset, kind: 'image', altText: '' }] })).toEqual([]);
    expect(eligibleConceptMedia({ ...concept, mediaAssets: [{ ...asset, kind: 'image', altText: 'Reviewed reference sequence' }] })).toHaveLength(1);
    expect(eligibleConceptMedia({ ...concept, status: 'draft' })).toEqual([]);
  });
  it('renders all 20 specific lesson links in each new stage with honest review status', () => {
    for (const stage of [1, 2, 3, 4]) {
      const html = renderToStaticMarkup(React.createElement(CurriculumExplorer, { progress: initialProgress, stage, onStageChange: () => {}, onStart: () => {}, onDictionary: () => {} }));
      expect(html.match(/class="map-level upcoming"/g)).toHaveLength(20);
      expect(html).toContain(curriculum[stage].title);
      expect(html).toContain('review pending');
      expect(html).toContain('View lesson plan');
    }
  });
});

describe('local material preview boundary and seeking', () => {
  it('serves contributed media only from a development loopback request', () => {
    expect(canPreviewMaterials('development', '127.0.0.1:3014')).toBe(true);
    expect(canPreviewMaterials('development', 'localhost:3014')).toBe(true);
    expect(canPreviewMaterials('production', 'localhost:3014')).toBe(false);
    expect(canPreviewMaterials('development', 'example.com')).toBe(false);
    expect(canPreviewMaterials('development', 'localhost.example.com')).toBe(false);
  });
  it('handles full, open and suffix byte ranges without accepting malformed ranges', () => {
    expect(parseByteRange(null, 100)).toBeNull();
    expect(parseByteRange('bytes=10-19', 100)).toEqual({ start: 10, end: 19 });
    expect(parseByteRange('bytes=95-', 100)).toEqual({ start: 95, end: 99 });
    expect(parseByteRange('bytes=-10', 100)).toEqual({ start: 90, end: 99 });
    expect(parseByteRange('bytes=0-999', 100)).toEqual({ start: 0, end: 99 });
    for (const bad of ['bytes=100-', 'bytes=20-10', 'bytes=-0', 'bytes=0-1,3-4', 'items=0-1']) {
      expect(parseByteRange(bad, 100)).toBe('invalid');
    }
  });
});
