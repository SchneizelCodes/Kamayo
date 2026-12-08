"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import { curriculum } from '../../curriculum';
import { contributedMedia, materialPosterUrl, materialVideoUrl, materialWebmUrl, type ContributedMedia } from '../../materials';
import { displayTitle } from '../../dictionary';

// Review grove (2026-12-08). Replaces the sign book: every sign clip the learner has met floats on
// its own card with a speech bubble saying what it means ("Thank you!"), signs they missed come first,
// and a card opens into a slow-motion player with a one-tap check. Meanings are the labels our team's
// signer gave each clip; they are still waiting for review by a fluent Deaf FSL signer. Nothing here
// describes how a sign is made.

/** Which island first uses each clip. */
const clipStage: Record<string, number> = {};
curriculum.forEach((s, i) => s.units.forEach(u => u.mediaIds.forEach(id => { if (clipStage[id] === undefined) clipStage[id] = i; })));

/** Turn a review key (a clip id or a missed word) into a clip, when there is one. */
export function clipForKey(key: string): ContributedMedia | undefined {
  const k = key.toLowerCase();
  return contributedMedia.find(c => c.id === k || c.title.toLowerCase() === k || c.aliases.some(a => a.toLowerCase() === k));
}
const bubbleText = (c: ContributedMedia) => `${displayTitle(c.title)}!`;
const alias = (c: ContributedMedia) => c.aliases.find(a => a.toLowerCase() !== c.title.toLowerCase());

function Clip({ c, play, rate = 1, big = false }: { c: ContributedMedia; play: boolean; rate?: number; big?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const v = ref.current; if (!v) return; v.playbackRate = rate; if (play) void v.play().catch(() => { /* waits for a tap */ }); else v.pause(); }, [play, rate]);
  const webm = materialWebmUrl(c.id);
  return <video ref={ref} className={big ? 'rg-video big' : 'rg-video'} width={big ? 360 : 180} height={big ? 480 : 240} muted loop playsInline preload={big ? 'auto' : 'metadata'} poster={materialPosterUrl(c.id)} disablePictureInPicture aria-label={`Team signer clip labelled ${c.title}`}>
    <source src={materialVideoUrl(c.id)} type="video/mp4"/>{webm && <source src={webm} type="video/webm"/>}
  </video>;
}

export function ReviewGrove({ missed, islandOpen, focusKey, onReviewed, onClose, calm, cue }: {
  missed: Record<string, number>; islandOpen: boolean[]; focusKey?: string | null;
  onReviewed: (key: string) => void; onClose: () => void; calm: boolean; cue: (c: 'select' | 'correct' | 'retry' | 'whoosh') => void;
}) {
  const due = useMemo(() => Object.entries(missed).sort((a, b) => b[1] - a[1]).map(([k]) => k), [missed]);
  const dueClips = due.map(k => ({ key: k, clip: clipForKey(k) }));
  const [tab, setTab] = useState<'due' | 'all'>(due.length ? 'due' : 'all');
  const [open, setOpen] = useState<string | null>(focusKey ? (clipForKey(focusKey)?.id ?? null) : null);
  const [hover, setHover] = useState<string | null>(null);
  const [rate, setRate] = useState(1);
  const [check, setCheck] = useState<null | { options: string[]; answer: number; picked: number | null }>(null);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (open) setOpen(null); else onClose(); } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open, onClose]);
  const usable = contributedMedia.filter(c => !c.note);
  const all = contributedMedia;
  const shown = tab === 'due' ? dueClips.filter(d => d.clip).map(d => d.clip!) : all;
  const wordsOnly = tab === 'due' ? dueClips.filter(d => !d.clip).map(d => d.key) : [];
  const current = open ? contributedMedia.find(c => c.id === open) ?? null : null;
  const missedKey = (c: ContributedMedia) => due.find(k => clipForKey(k)?.id === c.id);

  const startCheck = (c: ContributedMedia) => {
    const others = usable.filter(o => o.id !== c.id).sort(() => Math.random() - 0.5).slice(0, 2).map(o => displayTitle(o.title));
    const options = [displayTitle(c.title), ...others].sort(() => Math.random() - 0.5);
    setCheck({ options, answer: options.indexOf(displayTitle(c.title)), picked: null }); cue('select');
  };
  const pick = (i: number) => {
    if (!check || !current || check.picked !== null) return;
    setCheck({ ...check, picked: i });
    if (i === check.answer) { cue('correct'); const k = missedKey(current); if (k) onReviewed(k); } else cue('retry');
  };

  return <div className="rg" role="dialog" aria-modal="true" aria-label="Review grove">
    <header className="rg-head">
      <button type="button" className="g-round" onClick={open ? () => { setOpen(null); setCheck(null); } : onClose} aria-label={open ? 'Back to all cards' : 'Close the review grove'}>{open ? <ArrowLeft size={20}/> : <X size={20}/>}</button>
      <div><span>REVIEW GROVE</span><h2>{open && current ? displayTitle(current.title) : 'Watch it again, keep it for good.'}</h2></div>
    </header>
    {!open && <>
      <nav className="rg-tabs" aria-label="Which cards">
        <button type="button" aria-pressed={tab === 'due'} onClick={() => setTab('due')}>Needs review <b>{due.length}</b></button>
        <button type="button" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>All signs <b>{all.length}</b></button>
      </nav>
      <div className="rg-tip"><img src="/visual/maya/pose-reading.webp" alt="" width={64} height={64}/><p>{tab === 'due' ? (due.length ? 'These tripped you up. Watch each one, then try the quick check. Get it right and it leaves this list.' : 'Nothing to review. Miss a sign in a level and I’ll keep it here for you.') : 'Every sign clip in Kamayo. Cards from islands you haven’t opened yet stay wrapped.'}</p></div>
      <div className="rg-grid">
        {shown.map((c, i) => {
          const locked = !islandOpen[clipStage[c.id] ?? 0];
          const n = missed[missedKey(c) ?? ''] ?? 0;
          return <button type="button" key={c.id} className={`rg-card ${locked ? 'locked' : ''}`} style={{ animationDelay: calm ? '0s' : `${(i % 6) * 0.35}s` }} disabled={locked}
            onClick={() => { setOpen(c.id); setRate(1); setCheck(null); cue('whoosh'); }} onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(c.id)} onBlur={() => setHover(null)}
            aria-label={locked ? `Locked: meet this sign on island ${(clipStage[c.id] ?? 0) + 1}` : `${c.title}${n ? `, missed ${n} times` : ''}. Open`}>
            {locked ? <div className="rg-wrap"><Lock size={26}/><small>Island {(clipStage[c.id] ?? 0) + 1}</small></div> : <Clip c={c} play={hover === c.id && !calm}/>}
            {!locked && <span className="rg-bubble" aria-hidden="true">{bubbleText(c)}{alias(c) && <i>{alias(c)}</i>}</span>}
            {n > 0 && <span className="rg-miss">missed ×{n}</span>}
            {c.note && <span className="rg-note">meaning being checked</span>}
          </button>;
        })}
        {wordsOnly.map(w => <div key={w} className="rg-card word"><span className="rg-bubble">{displayTitle(w)}</span><p>A picture or word round. Its sign clip isn’t recorded yet.</p><button type="button" className="secondary-button" onClick={() => onReviewed(w)}><Check size={15}/> I’ve got it</button></div>)}
      </div>
    </>}
    {open && current && <section className="rg-focus">
      <div className="rg-stage">
        <Clip c={current} play rate={rate} big/>
        <span className="rg-bubble big" aria-hidden="true">{bubbleText(current)}{alias(current) && <i>{alias(current)}</i>}</span>
        <span className="w3-chip">Team signer · FSL review pending</span>
      </div>
      <div className="rg-side">
        <p className="rg-label">Labelled by our team’s signer as <b>“{displayTitle(current.title)}”</b>{alias(current) && <> · Filipino lookup word <b>{alias(current)}</b></>}.</p>
        <div className="rg-speeds" role="group" aria-label="Playback speed">{[0.5, 0.75, 1].map(r => <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)}>{r}×</button>)}</div>
        {current.movementSteps.length > 0 && <details className="rg-steps"><summary>What the recording shows</summary><ol>{current.movementSteps.map(s => <li key={s}>{s}</li>)}</ol><small>Written from the recording. Not an approved description of the sign.</small></details>}
        {!current.note && (!check ? <button type="button" className="button green-button" onClick={() => startCheck(current)}><Sparkles size={17}/> Quick check</button> : <div className="rg-check">
          <p>Which meaning fits this clip?</p>
          <div>{check.options.map((o, i) => <button key={o} type="button" className={check.picked === null ? '' : i === check.answer ? 'right' : i === check.picked ? 'wrong' : ''} onClick={() => pick(i)}>{o}</button>)}</div>
          {check.picked !== null && <p role="status" className={check.picked === check.answer ? 'ok' : 'no'}>{check.picked === check.answer ? (missedKey(current) ? 'Tama! It’s off your review list.' : 'Tama! You know this one.') : 'Not this time. Watch it once more at 0.5×, then try again.'}</p>}
          {check.picked !== null && <button type="button" className="secondary-button" onClick={() => startCheck(current)}><RotateCcw size={15}/> Again</button>}
        </div>)}
      </div>
    </section>}
  </div>;
}
