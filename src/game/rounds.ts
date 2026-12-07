import { curriculum } from '../curriculum';
import { levels, questions } from '../learning';
import { contributedMedia } from '../materials';
import { contextImages, contextImageUrl } from '../contextImages';
import { dictionaryPlan, displayTitle } from '../dictionary';

// Kamayo game rounds (2026-12-07). Every level becomes a short game built only from material that
// exists: the team's signer clips, the context pictures and the dictionary's Filipino lookup words.
// Nothing here describes how a sign is made, and clips whose meaning is still being confirmed
// (they carry a review note) are never used as a right answer.
export type Round =
  | { kind: 'clip'; prompt: string; clipId: string; options: string[]; answer: number; explain: string }
  | { kind: 'picture'; prompt: string; imageId: string; imageUrl: string; imageAlt: string; options: string[]; answer: number; explain: string }
  | { kind: 'pick-picture'; prompt: string; target: string; images: { id: string; url: string; alt: string }[]; answer: number; explain: string }
  | { kind: 'word'; prompt: string; word: string; options: string[]; answer: number; explain: string }
  | { kind: 'group'; prompt: string; options: string[]; answer: number; explain: string }
  | { kind: 'fact'; prompt: string; title: string; options: string[]; answer: number; explain: string };

/** Small deterministic random generator so a level always plays the same way. */
function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}
function shuffle<T>(list: T[], r: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function withAnswer(correct: string, wrong: string[], r: () => number, count = 3) {
  const picks = shuffle([...new Set(wrong.filter(w => w.toLowerCase() !== correct.toLowerCase()))], r).slice(0, count - 1);
  const options = shuffle([correct, ...picks], r);
  return { options: options.map(displayTitle), answer: options.indexOf(correct) };
}

export const quizClips = contributedMedia.filter(m => !m.note);
const allConcepts = [...new Set(curriculum.flatMap(s => s.units.flatMap(u => u.concepts)))];

export function levelInfo(levelId: number) {
  const level = levels.find(l => l.id === levelId);
  if (!level) throw new Error(`Unknown level ${levelId}`);
  const stage = curriculum[level.stage];
  const unit = stage.units[level.unit % 4];
  return { level, stage, unit, indexInUnit: (levelId - 1) % 5 };
}

export function buildRounds(levelId: number): Round[] {
  // Level 1 is the orientation: the three FSL facts, played in the world like every other level.
  if (levelId === 1) return questions.map(q => ({ kind: 'fact' as const, prompt: q.prompt, title: q.title, options: [...q.options], answer: q.answer, explain: q.explanation }));
  const { level, unit, indexInUnit } = levelInfo(levelId);
  const r = rng(levelId);
  const count = level.checkpoint ? 6 : 4;
  const unitConcepts = unit.concepts;
  const others = allConcepts.filter(c => !unitConcepts.includes(c));
  const rounds: Round[] = [];

  // 1. Watch a clip, choose its meaning (only units that have supplied clips).
  const clips = quizClips.filter(c => unit.mediaIds.includes(c.id));
  const clipPool = shuffle(clips, rng(levelId * 7));
  const clipRounds = Math.min(level.checkpoint ? 3 : 2, clipPool.length);
  for (let i = 0; i < clipRounds; i++) {
    const clip = clipPool[(indexInUnit + i) % clipPool.length];
    const { options, answer } = withAnswer(clip.title, quizClips.map(c => c.title), r);
    if (rounds.some(x => x.kind === 'clip' && x.clipId === clip.id)) continue;
    rounds.push({ kind: 'clip', prompt: 'Watch the signer. Which meaning fits?', clipId: clip.id, options, answer, explain: `This clip is labelled “${clip.title}” by our team’s signer. It is waiting for review by a fluent Deaf FSL signer.` });
  }

  // 2. Pictures from the unit's scenes.
  const images = contextImages.filter(img => img.concepts.some(c => unitConcepts.includes(c)) && contextImageUrl(img.id));
  const imagePool = shuffle(images, rng(levelId * 13));
  for (let i = 0; rounds.length < count - 1 && i < Math.min(2, imagePool.length); i++) {
    const img = imagePool[(indexInUnit + i) % imagePool.length];
    const fits = img.concepts.filter(c => unitConcepts.includes(c));
    const correct = fits[(levelId + i) % fits.length];
    const wrong = others.filter(c => !img.concepts.includes(c));
    const { options, answer } = withAnswer(correct, wrong, r);
    if (rounds.some(x => x.kind === 'picture' && x.imageId === img.id)) continue;
    rounds.push({ kind: 'picture', prompt: 'Which word belongs in this picture?', imageId: img.id, imageUrl: contextImageUrl(img.id)!, imageAlt: img.alt, options, answer, explain: `“${displayTitle(correct)}” is part of this scene. Pictures show meaning and context, not how a sign is made.` });
  }

  // 3. Tap the picture that shows a word (needs three different scenes).
  if (rounds.length < count && images.length >= 1) {
    const target = images[indexInUnit % images.length];
    const word = target.concepts.find(c => unitConcepts.includes(c))!;
    const decoys = shuffle(contextImages.filter(img => !img.concepts.includes(word) && contextImageUrl(img.id)), r).slice(0, 2);
    if (decoys.length === 2) {
      const set = shuffle([target, ...decoys], r);
      rounds.push({ kind: 'pick-picture', prompt: `Tap the picture that shows “${displayTitle(word)}”.`, target: word, images: set.map(i => ({ id: i.id, url: contextImageUrl(i.id)!, alt: i.alt })), answer: set.indexOf(target), explain: `That scene includes “${displayTitle(word)}”.` });
    }
  }

  // 4. Filipino lookup words.
  const words = dictionaryPlan.filter(e => unitConcepts.includes(e.title)).flatMap(e => e.aliases.filter(a => a.toLowerCase() !== e.title.toLowerCase() && /^[a-z' -]+$/.test(a) && a.split(' ').length <= 3).map(a => ({ alias: a, title: e.title })))
    .filter(w => !allConcepts.map(c => c.toLowerCase()).includes(w.alias.toLowerCase()));
  for (const w of shuffle(words, rng(levelId * 17))) {
    if (rounds.length >= count) break;
    const { options, answer } = withAnswer(w.title, others.concat(unitConcepts.filter(c => c !== w.title)), r);
    rounds.push({ kind: 'word', prompt: `What does “${w.alias}” mean?`, word: w.alias, options, answer, explain: `“${w.alias}” is a Filipino lookup word for “${displayTitle(w.title)}” in the Kamayo dictionary.` });
  }

  // 5. Fill the rest: which word belongs to this unit's topic?
  const groupPool = shuffle(unitConcepts, rng(levelId * 23));
  for (let i = 0; rounds.length < count && i < groupPool.length; i++) {
    const correct = groupPool[i];
    const { options, answer } = withAnswer(correct, others, r);
    rounds.push({ kind: 'group', prompt: `Which word belongs to “${unit.title}”?`, options, answer, explain: `“${displayTitle(correct)}” is one of the words in ${unit.title}.` });
  }
  return rounds.slice(0, count);
}

/** Points for a round: full marks first try, half on the second. */
export function roundPoints(firstTry: boolean) { return firstTry ? 100 : 50; }
/** 3 stars for all first-try answers, 2 for at least half, 1 for finishing. */
export function starsFor(firstTryCorrect: number, total: number) {
  if (firstTryCorrect === total) return 3;
  return firstTryCorrect * 2 >= total ? 2 : 1;
}
