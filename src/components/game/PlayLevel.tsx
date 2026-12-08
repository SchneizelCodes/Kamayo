"use client";

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw, Star, X } from 'lucide-react';
import { buildRounds, levelInfo, roundPoints, starsFor, type Round } from '../../game/rounds';
import { materialPosterUrl, materialVideoUrl, materialWebmUrl } from '../../materials';
import { playCue } from '../../sound';
import { CountUp, MayaReaction } from '../MayaReaction';

// One level as a game (2026-12-07), in the spirit of Interland's lands: a question card over the
// island, big answer tiles, a round check button, a score in the corner and EEVEE reacting. A miss
// gets one more try for half points; a second miss shows the answer and moves on.
type Phase = { kind: 'ask' } | { kind: 'right'; firstTry: boolean } | { kind: 'wrong'; final: boolean } | { kind: 'done' };

export default function PlayLevel({ levelId, soundOn, onExit, onFinish, onNext, bg }: {
  levelId: number; soundOn: boolean; bg: React.ReactNode;
  onExit: () => void;
  onFinish: (stars: number) => number; // returns XP gained
  onNext: (() => void) | null;
}) {
  const { level, stage } = levelInfo(levelId);
  const rounds = useMemo(() => buildRounds(levelId), [levelId]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: 'ask' });
  const [score, setScore] = useState(0);
  const [firstTryRight, setFirstTryRight] = useState(0);
  const [result, setResult] = useState<{ stars: number; xp: number } | null>(null);
  const round: Round | undefined = rounds[i];

  const check = () => {
    if (picked === null || !round) return;
    if (picked === round.answer) {
      const first = tries === 0;
      setScore(s => s + roundPoints(first)); if (first) setFirstTryRight(n => n + 1);
      setPhase({ kind: 'right', firstTry: first }); playCue('correct', soundOn);
    } else {
      const final = tries >= 1;
      setTries(t => t + 1); setPhase({ kind: 'wrong', final }); playCue('retry', soundOn);
    }
  };
  const next = () => {
    if (phase.kind === 'wrong' && !phase.final) { setPicked(null); setPhase({ kind: 'ask' }); return; }
    if (i + 1 >= rounds.length) {
      const stars = starsFor(firstTryRight, rounds.length);
      const xp = onFinish(stars);
      setResult({ stars, xp }); setPhase({ kind: 'done' }); playCue('complete', soundOn);
      return;
    }
    setI(i + 1); setPicked(null); setTries(0); setPhase({ kind: 'ask' }); playCue('whoosh', soundOn);
  };
  const replay = () => { setI(0); setPicked(null); setTries(0); setScore(0); setFirstTryRight(0); setResult(null); setPhase({ kind: 'ask' }); };

  const options = round && round.kind !== 'pick-picture' ? round.options : [];
  return <div className="gp" role="dialog" aria-modal="true" aria-label={`Level ${levelId}: ${level.title}`}>
    <div className="gp-bg" aria-hidden="true">{bg}</div>
    <header className="gp-top">
      <button type="button" className="g-round" onClick={onExit} aria-label="Leave level"><X size={22}/></button>
      <div className="gp-title"><span>{stage.title.toUpperCase()} · LEVEL {levelId}</span><strong>{level.title}</strong>
        <div className="gp-bar" aria-label={`Round ${Math.min(i + 1, rounds.length)} of ${rounds.length}`}><i style={{ width: `${((i + (phase.kind === 'right' || phase.kind === 'done' ? 1 : 0)) / rounds.length) * 100}%` }}/></div>
        <small>Round {Math.min(i + 1, rounds.length)} / {rounds.length}</small></div>
      <div className="gp-score" aria-live="polite"><small>Your score</small><b>{String(score).padStart(3, '0')}</b></div>
    </header>

    {phase.kind !== 'done' && round && <main className="gp-stage" key={i}>
      <div className="gp-card">
        <p className="gp-prompt">{round.prompt}</p>
        {round.kind === 'clip' && <div className="gp-clip"><video key={round.clipId} autoPlay loop muted playsInline poster={materialPosterUrl(round.clipId)} aria-label="Signer clip for this question">
          {materialWebmUrl(round.clipId) && <source src={materialWebmUrl(round.clipId)} type="video/webm"/>}<source src={materialVideoUrl(round.clipId)} type="video/mp4"/></video>
          <span className="gp-chip">Team signer · FSL review pending</span></div>}
        {round.kind === 'picture' && <figure className="gp-pic"><img src={round.imageUrl} alt={round.imageAlt}/></figure>}
        {round.kind === 'word' && <p className="gp-word">“{round.word}”</p>}
        {round.kind === 'pick-picture'
          ? <div className="gp-pics" role="group" aria-label="Choose a picture">{round.images.map((im, n) => <button key={im.id} type="button" className={tileClass(n)} aria-pressed={picked === n} disabled={phase.kind !== 'ask'} onClick={() => { setPicked(n); playCue('select', soundOn); }}><img src={im.url} alt={im.alt}/></button>)}</div>
          : <div className="gp-tiles" role="group" aria-label="Answers">{options.map((o, n) => <button key={o} type="button" className={tileClass(n)} aria-pressed={picked === n} disabled={phase.kind !== 'ask'} onClick={() => { setPicked(n); playCue('select', soundOn); }}><span className="gp-letter">{String.fromCharCode(65 + n)}</span>{o}</button>)}</div>}
      </div>
    </main>}

    {phase.kind === 'ask' && <button type="button" className="g-check" disabled={picked === null} onClick={check} aria-label="Check answer"><Check size={30}/></button>}

    {(phase.kind === 'right' || phase.kind === 'wrong') && round && <div className={`gp-feedback ${phase.kind}`} role="status">
      <MayaReaction key={`${i}-${tries}-${phase.kind}`} mood={phase.kind === 'right' ? 'correct' : 'retry'} variant={i + tries}/>
      <div><strong>{phase.kind === 'right' ? (phase.firstTry ? 'Tama! +100' : 'Got it! +50') : phase.final ? `The answer: ${answerText(round)}` : 'Not quite. One more try!'}</strong>
        <p>{phase.kind === 'wrong' && !phase.final ? 'Look again, then pick another answer.' : round.explain}</p></div>
      <button type="button" className="button green-button gp-next" onClick={next} autoFocus>{phase.kind === 'wrong' && !phase.final ? <>Try again <RotateCcw size={17}/></> : i + 1 >= rounds.length ? <>Finish <ArrowRight size={17}/></> : <>Next <ArrowRight size={17}/></>}</button>
    </div>}

    {phase.kind === 'done' && result && <div className="gp-win" role="status">
      <MayaReaction mood="complete" size="big" variant={levelId}/>
      <h2>{result.stars === 3 ? 'Epic win!' : 'Level cleared!'}</h2>
      <div className="gp-stars" aria-label={`${result.stars} of 3 stars`}>{[1, 2, 3].map(n => <Star key={n} size={42} className={n <= result.stars ? 'on' : ''} style={{ animationDelay: `${0.25 + n * 0.22}s` }} fill="currentColor"/>)}</div>
      <p className="gp-final">Score <b><CountUp to={score}/></b>{result.xp > 0 && <> · <span className="xp-pop">+{result.xp} XP</span></>}</p>
      <p className="muted-small">Practice round. Sign clips are still waiting for review by a fluent Deaf FSL signer.</p>
      <div className="gp-win-actions">
        <button type="button" className="secondary-button" onClick={replay}><RotateCcw size={16}/> Play again</button>
        {onNext ? <button type="button" className="button green-button" onClick={onNext} autoFocus>Next level <ArrowRight size={17}/></button> : <button type="button" className="button green-button" onClick={onExit} autoFocus>Back to the island <ArrowRight size={17}/></button>}
      </div>
    </div>}
  </div>;

  function tileClass(n: number) {
    const show = phase.kind !== 'ask' && picked === n;
    const reveal = phase.kind === 'wrong' && phase.final && round && n === round.answer;
    return `gp-tile ${picked === n ? 'picked' : ''} ${show ? (phase.kind === 'right' ? 'right' : 'wrong') : ''} ${reveal ? 'reveal' : ''}`;
  }
}
function answerText(r: Round) { return r.kind === 'pick-picture' ? `the picture with “${r.target}”` : r.options[r.answer]; }
