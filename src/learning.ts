import { curriculum, curriculumLevels } from './curriculum';
export const stages = curriculum.map(stage => stage.title);
export const units = curriculum.flatMap(stage => stage.units.map(unit => unit.title));
export const levels = curriculumLevels;
export type Progress = { completed: number[]; xp: number; goal: number; onboarding: boolean; completedAt: string | null; reviewAt: string | null; practiceDays: string[]; reviewStep: number };
export const initialProgress: Progress = { completed: [], xp: 0, goal: 20, onboarding: false, completedAt: null, reviewAt: null, practiceDays: [], reviewStep: 0 };
export function getLevelState(level: typeof levels[number], p: Progress) {
  if (!level.published) return 'practice';
  if (p.completed.includes(level.id)) return 'completed';
  return level.prerequisites.every(id => p.completed.includes(id)) ? 'available' : 'locked';
}
/** Today's date in Asia/Manila, the same day boundary the database uses (public.kamayo_today). */
export function kamayoToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function reviewDate(step: number, today = kamayoToday()) {
  const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + [1, 3, 7, 14][Math.min(Math.max(step, 0), 3)]); return d.toISOString().slice(0, 10);
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayNumber = (d: string) => Math.round(Date.parse(`${d}T12:00:00Z`) / 86400000);

/** A practice day is a Manila calendar day with at least one finished activity. It measures showing up, not learning. */
export function recordPractice(p: Progress, today = kamayoToday()): Progress {
  if (p.practiceDays.includes(today)) return p;
  return { ...p, practiceDays: [...p.practiceDays, today].sort().slice(-400) };
}
/** Consecutive practice days ending today, or ending yesterday while today is still open. */
export function currentStreak(days: readonly string[], today = kamayoToday()): number {
  const set = new Set(days.map(dayNumber));
  let d = dayNumber(today);
  if (!set.has(d)) d -= 1;
  let n = 0;
  while (set.has(d)) { n += 1; d -= 1; }
  return n;
}
/** Practice days in the Monday–Sunday week containing today (weekly quest: practice on 3 days). */
export function weekPracticeCount(days: readonly string[], today = kamayoToday()): number {
  const t = dayNumber(today);
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = t - weekday;
  return new Set(days.map(dayNumber).filter(d => d >= monday && d <= t)).size;
}
export const WEEKLY_PRACTICE_TARGET = 3;

export function completeOrientation(p: Progress, today = kamayoToday()): Progress {
  if (p.completed.includes(1)) return p;
  return recordPractice({ ...p, completed: [1], xp: 20, completedAt: new Date().toISOString(), reviewAt: reviewDate(0, today), reviewStep: 0 }, today);
}
/** Finishing a due review: a practice day and a longer interval. No new XP or completed levels (practice is not assessment). */
export function completeReview(p: Progress, today = kamayoToday(), recalled = true): Progress {
  const step = recalled ? Math.min(p.reviewStep + 1, 3) : 0;
  return recordPractice({ ...p, reviewStep: step, reviewAt: reviewDate(step, today) }, today);
}
export type NextAction = { kind: 'start' | 'review' | 'continue'; label: string; detail: string; levelId: number };
/** One obvious next step for Home: a due review comes before new material. */
export function nextAction(p: Progress, today = kamayoToday()): NextAction {
  if (!p.completed.includes(1)) return { kind: 'start', label: 'Start your first lesson', detail: 'Welcome to FSL · about 3 minutes', levelId: 1 };
  if (p.reviewAt && p.reviewAt <= today) return { kind: 'review', label: 'Review: Welcome to FSL', detail: 'Due today · keeps it fresh', levelId: 1 };
  const next = levels.find(l => l.id > 1 && !p.completed.includes(l.id)) ?? levels[1];
  return { kind: 'continue', label: `Continue: ${next.title}`, detail: `Level ${next.id} · guided practice`, levelId: next.id };
}
export type ReviewSession = { queue: number[]; missed: number[] };
/** A due review asks before it explains: every question once, in order. */
export function startReview(count: number): ReviewSession { return { queue: Array.from({ length: count }, (_, i) => i), missed: [] }; }
/** Correct → next question. A first miss goes to the end of the session for one more try; a second miss moves on. */
export function advanceReview(s: ReviewSession, correct: boolean): ReviewSession {
  const [current, ...rest] = s.queue;
  if (current === undefined) return s;
  if (correct || s.missed.includes(current)) return { queue: rest, missed: s.missed };
  return { queue: [...rest, current], missed: [...s.missed, current] };
}
export function restoreProgress(raw: string | null): Progress {
  try {
    const p = JSON.parse(raw || '{}');
    const completed = Array.isArray(p.completed) && p.completed.includes(1) ? [1] : [];
    return { ...initialProgress, completed, xp: completed.length * 20, goal: [10, 20, 30].includes(p.goal) ? p.goal : 20, onboarding: p.onboarding === true, completedAt: typeof p.completedAt === 'string' && !isNaN(Date.parse(p.completedAt)) ? p.completedAt : null, reviewAt: typeof p.reviewAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.reviewAt) ? p.reviewAt : null, practiceDays: Array.isArray(p.practiceDays) ? ([...new Set(p.practiceDays.filter((d: unknown) => typeof d === "string" && DAY.test(d)))] as string[]).sort().slice(-400) : [], reviewStep: Number.isInteger(p.reviewStep) ? Math.min(Math.max(p.reviewStep, 0), 3) : 0 };
  } catch { return { ...initialProgress }; }
}
export const questions = [
  { title: 'A language of its own', hint: 'Think about what makes something a full language rather than a code for another one.', text: 'Filipino Sign Language is a visual language used by the Filipino Deaf community. It has its own grammar and cultural context.', prompt: 'What is Filipino Sign Language?', options: ['A language with its own grammar', 'English expressed word for word', 'The same sign language everywhere'], answer: 0, explanation: 'FSL is a language in its own right. Learn its structures from fluent FSL signers rather than translating English word for word.' },
  { title: 'Look at the whole picture', hint: 'Meaning can come from more than the hands.', text: 'When watching an FSL demonstration, keep the signer’s face, hands, and upper body in view. Facial expressions and body movements can carry meaning.', prompt: 'What should a clear demonstration show?', options: ['Only the hands', 'The face, hands, and upper body', 'Only a written translation'], answer: 1, explanation: 'Watch the whole signer. Facial expressions and body movements are part of signed communication.' },
  { title: 'Small steps, real connections', hint: 'Finishing a course and being fluent are not the same thing.', text: 'Replay demonstrations, take your time, and practice with educator-reviewed material. Finishing a course is a milestone; it does not automatically certify fluency.', prompt: 'What does completing Level 100 represent?', options: ['A professional interpreter qualification', 'Automatic fluency certification', 'Completion of Kamayo’s course'], answer: 2, explanation: 'Course completion is a meaningful milestone. Fluency requires broader communication experience and appropriate assessment.' },
];
