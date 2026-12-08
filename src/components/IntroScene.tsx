"use client";

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, SkipForward } from 'lucide-react';

// Opening scene (2026-12-07), in the spirit of Interland's floating islands. Rendered in Blender
// EEVEE: the camera glides down through clay clouds, the five stage islands rise into place and
// EEVEE flies in. Music and effects are mixed into the video, so the first tap starts everything
// together (browsers block sound before a tap). Skip is always there, and calm motion shows the
// final picture instead of the film.
export const INTRO_SEEN_KEY = 'kamayo-intro-seen';
const TITLE_AT = 5.9;

export function introSeen(): boolean {
  try { return sessionStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { return false; }
}
function markSeen() { try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* Optional. */ } }

export default function IntroScene({ onDone, soundOn, calm }: { onDone: () => void; soundOn: boolean; calm: boolean }) {
  const [phase, setPhase] = useState<'tap' | 'play' | 'title'>('tap');
  const [tall, setTall] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const begin = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const q = window.matchMedia('(max-aspect-ratio: 1/1)');
    const sync = () => setTall(q.matches); sync();
    q.addEventListener('change', sync);
    begin.current?.focus();
    return () => q.removeEventListener('change', sync);
  }, []);
  // Desktop film only for now; phones show it cropped to the centre.
  const v = 'wide';
  void tall;
  const finish = () => { markSeen(); video.current?.pause(); onDone(); };
  const start = () => {
    if (calm) { setPhase('title'); return; }
    setPhase('play');
    const el = video.current; if (!el) return;
    el.muted = !soundOn; el.volume = 0.75; el.currentTime = 0;
    void el.play().catch(() => setPhase('title'));
  };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  });
  return <div className={`intro intro--${phase}`} role="dialog" aria-modal="true" aria-label="Welcome to Kamayo">
    <img className="intro-still" src={`/intro/kamayo-intro-${v}-${phase === 'title' && calm ? 'end' : 'start'}.webp`} alt="" aria-hidden="true"/>
    <video ref={video} className="intro-video" playsInline preload="auto" aria-hidden="true" key={v}
      poster={`/intro/kamayo-intro-${v}-start.webp`}
      onTimeUpdate={e => { if (e.currentTarget.currentTime >= TITLE_AT && phase === 'play') setPhase('title'); }}
      onEnded={() => setPhase('title')}>
      <source src={`/intro/kamayo-intro-${v}.webm`} type="video/webm"/>
      <source src={`/intro/kamayo-intro-${v}.mp4`} type="video/mp4"/>
    </video>
    {phase === 'tap' && <div className="intro-tap">
      <img src="/visual/maya/logo-clay.webp" alt="" width={120} height={112} className="intro-logo"/>
      <span className="fsl-flag">🇵🇭 Filipino Sign Language · FSL</span>
      <p className="intro-word">kamayo<span>.</span></p>
      <p className="fsl-lead">Learn <b>Filipino Sign Language</b> by playing.</p>
      <button ref={begin} type="button" className="intro-play" onClick={start}><Play size={30} fill="currentColor"/><span>Tap to begin</span></button>
      <p className="intro-hint">{soundOn ? 'Turn your sound on for music.' : 'Sound is off. Turn it on in the app any time.'}</p>
    </div>}
    {phase === 'title' && <div className="intro-title">
      <h1>kamayo<span>.</span></h1>
      <p>Learn Filipino Sign Language, one island at a time.</p>
      <button type="button" className="button green-button intro-go" onClick={finish} autoFocus>Start the journey <ArrowRight size={18}/></button>
    </div>}
    {phase !== 'title' && <button type="button" className="intro-skip" onClick={finish}>Skip intro <SkipForward size={15}/></button>}
  </div>;
}
