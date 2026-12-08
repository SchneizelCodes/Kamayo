"use client";

import React, { useEffect, useState } from 'react';

// EEVEE reacts after an answer is checked (2026-12-07). She celebrates when you get it right, thinks it
// over with you when you miss, and throws confetti when a lesson is done. EEVEE never signs: her reactions
// are poses and body language only, so the mascot never shows a handshape that hasn't been reviewed.
// Motion is transform/opacity only and switches off with reduced motion.
export type MayaMood = 'correct' | 'retry' | 'complete';

const POSES: Record<MayaMood, string[]> = {
  correct: ['pose-cheering', 'pose-hopping'],
  retry: ['pose-thinking', 'pose-surprised'],
  complete: ['pose-confetti', 'pose-trophy'],
};
const LINES: Record<MayaMood, string[]> = {
  correct: ['Tama!', 'Galing!', 'Nice one!'],
  retry: ['Hmm, almost.', 'Let’s look again.', 'Halos na!'],
  complete: ['You did it!', 'Ang galing mo!'],
};
const BURST = 12;

export function mayaPose(mood: MayaMood, variant = 0): string {
  const list = POSES[mood];
  return `/visual/maya/${list[Math.abs(variant) % list.length]}.webp`;
}
export function mayaLine(mood: MayaMood, variant = 0): string {
  const list = LINES[mood];
  return list[Math.abs(variant) % list.length];
}

export function MayaReaction({ mood, variant = 0, size = 'small', speech = true }: { mood: MayaMood; variant?: number; size?: 'small' | 'big'; speech?: boolean }) {
  return <div className={`maya-react maya-react--${mood} maya-react--${size}`} aria-hidden="true">
    {mood !== 'retry' && <span className="maya-burst">{Array.from({ length: BURST }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties}/>)}</span>}
    <img src={mayaPose(mood, variant)} alt="" width={size === 'big' ? 200 : 96} height={size === 'big' ? 214 : 103} decoding="async"/>
    {speech && <span className="maya-bubble">{mayaLine(mood, variant)}</span>}
  </div>;
}

/** Counts up to a number once, for XP on the finish screen. Shows the final number at once with reduced motion. */
export function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const still = typeof window === 'undefined' || document.documentElement.dataset.motion === 'reduce' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || to <= 0) { setN(to); return; }
    let frame = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / ms); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return <>{n}</>;
}
