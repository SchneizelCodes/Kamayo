"use client";

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

// First-visit tour (2026-12-08). EEVEE flies to each part of the world and points it out: islands,
// stones, the level screen, the top bar, the review grove and settings. It can be skipped at any
// step and replayed from Settings ("How to play"). Each step names the thing on screen it is about,
// so the ring and EEVEE's 3D position follow it.
export type TourStep = { id: string; pose: string; title: string; text: string; target?: string; shot: 'hub' | 'island' | 'library' | 'level' };
export const TOUR: TourStep[] = [
  { id: 'hello', pose: 'pose-cheering', shot: 'hub', title: 'Kumusta! I’m EEVEE, a maya bird.', text: 'Kamayo is a game for learning Filipino Sign Language (FSL). I’ll show you around. It takes a minute, and you can skip any time.' },
  { id: 'islands', pose: 'pose-pointing', shot: 'hub', target: '[data-tut="island"]', title: 'Five islands, five stages', text: 'Start on Beginner island. The next island opens when you clear the one before it, so there’s always one clear next step.' },
  { id: 'stones', pose: 'pose-hopping', shot: 'island', title: 'Every stone is a level', text: 'Tap the glowing stone to play. Clear it and the next one unlocks. Gold stones are done; the ✦ stones are checkpoints.' },
  { id: 'level', pose: 'pose-thinking', shot: 'level', title: 'How a level works', text: 'Watch our team’s signer on the board, tap the answer stone you think fits, then press the round ✓. Missed one? You get a second try, and I’ll keep it for review.' },
  { id: 'stats', pose: 'pose-trophy', shot: 'hub', target: '[data-tut="stats"]', title: 'Streak, level and shells', text: 'Play a little each day to grow your streak. Levels earn XP and shells 🐚. Spend shells in the Tiangge shop on things for me and the islands.' },
  { id: 'review', pose: 'pose-reading', shot: 'library', target: '[data-tut="review"]', title: 'The review grove', text: 'Every sign you’ve met lives here, with a bubble saying what it means. Signs you missed come first. Get the quick check right and they leave the list.' },
  { id: 'settings', pose: 'pose-lantern', shot: 'hub', target: '[data-tut="settings"]', title: 'Make it yours', text: 'Pick morning, afternoon, evening or night, choose music from the playlist, and turn on calm motion. “How to play” replays this tour.' },
  { id: 'go', pose: 'pose-confetti', shot: 'hub', title: 'Ready?', text: 'Let’s play Level 1 together. Tama or halos, every try counts.' },
];

export function Tutorial({ step, onStep, onDone }: { step: number; onStep: (n: number) => void; onDone: (play: boolean) => void }) {
  const s = TOUR[step];
  const [ring, setRing] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!s.target) { setRing(null); return; }
    let id = 0; const find = () => { const el = document.querySelector(s.target!); setRing(el ? el.getBoundingClientRect() : null); id = window.setTimeout(find, 300); };
    id = window.setTimeout(find, 450); return () => window.clearTimeout(id);
  }, [step]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone(false); if (e.key === 'ArrowRight') step < TOUR.length - 1 ? onStep(step + 1) : onDone(true); if (e.key === 'ArrowLeft' && step > 0) onStep(step - 1); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [step]);
  const last = step === TOUR.length - 1;
  return <div className="tut" role="dialog" aria-modal="false" aria-labelledby="tut-title">
    {ring && <span className="tut-ring" aria-hidden="true" style={{ left: ring.left - 8, top: ring.top - 8, width: ring.width + 16, height: ring.height + 16 }}/>}
    <section className="tut-card" key={s.id}>
      <img src={`/visual/maya/${s.pose}.webp`} alt="" width={92} height={92}/>
      <div>
        <span className="tut-count">{step + 1} / {TOUR.length}</span>
        <h2 id="tut-title">{s.title}</h2>
        <p>{s.text}</p>
        {s.id === 'level' && <div className="tut-demo" aria-hidden="true"><span className="tut-board">▶ signer</span><span className="tut-stone">A</span><span className="tut-stone on">B</span><span className="tut-stone">C</span><span className="tut-check">✓</span></div>}
        <div className="tut-actions">
          {step > 0 && <button type="button" className="secondary-button" onClick={() => onStep(step - 1)}><ArrowLeft size={16}/> Back</button>}
          <button type="button" className="button green-button" autoFocus onClick={() => last ? onDone(true) : onStep(step + 1)}>{last ? 'Play Level 1' : 'Next'} <ArrowRight size={16}/></button>
        </div>
      </div>
      <button type="button" className="tut-skip" onClick={() => onDone(false)}><X size={15}/> Skip tour</button>
    </section>
  </div>;
}
