"use client";

import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, Check, Flame, Gem, Lock, Moon, Music2, Play, RotateCcw, Settings, ShieldCheck, Sparkles, Star, Volume2, VolumeX, X } from 'lucide-react';
import { curriculum } from '../../curriculum';
import { levels } from '../../learning';
import { DEMO_MODE } from '../../demo';
import { buildRounds, levelInfo, roundPoints, starsFor } from '../../game/rounds';
import { finishLevel, readGame, stageStars, writeGame, type GameState } from '../../game/state';
import { playCue, type KamayoCue } from '../../sound';
import { SignDictionary } from '../SignDictionary';
import { CountUp } from '../MayaReaction';
import World3D, { ISLANDS, LIBRARY, preloadModels, stagePoints, stonePos, type Pose, type Shot } from './World3D';

// The game loop around the 3D world (2026-12-07). Everything is a camera move, not a page:
// hub → island (story lines the first time) → a level on the island's edge → back to the island.
type Phase = 'ask' | 'right' | 'wrong' | 'reveal' | 'done';
const STORY = ['Every journey starts with a wave hello.', 'On this island, people, places and things get their names.', 'Here, questions open doors and routines find their rhythm.', 'The world grows wider: colours, prices and longer chats.', 'At the top, ideas and stories travel between people.'];
const HUB_MAYA = new THREE.Vector3(0, 0.9, 11);

export interface WorldGameProps {
  skipOpening: boolean; onEnter: () => void; startOpeningAudio: () => void;
  orientationDone: boolean; reviewDue: boolean; streak: number; baseXp: number;
  soundOn: boolean; toggleSound: () => void; musicOn: boolean; toggleMusic: () => void;
  calm: boolean; toggleCalm: () => void; dark: boolean; toggleDark: () => void;
  onOrientationDone: () => void; onReviewDone: (missed: number) => void; onPracticed: () => void;
  onResetDemo: () => void; resetArmed: boolean;
}

export default function WorldGame(p: WorldGameProps) {
  // Opening: wait for a tap (so music can play), crane down while the islands rise, Maya flies in,
  // then a title card with the guest start. Returning visitors in the same session skip it.
  const [shot, setShot] = useState<Shot>(() => p.skipOpening ? { kind: 'hub' } : { kind: 'opening' });
  const [openingStart, setOpeningStart] = useState<number>(p.skipOpening ? -1 : Number.POSITIVE_INFINITY);
  const [opening, setOpening] = useState<'tap' | 'flying' | 'title' | 'done'>(p.skipOpening ? 'done' : 'tap');
  const [mayaArrived, setMayaArrived] = useState(p.skipOpening);
  const [quality, setQuality] = useState<'high' | 'low'>(() => { try { return localStorage.getItem('kamayo-quality') === 'low' || /Android|iPhone|iPad/i.test(navigator.userAgent) && (navigator.hardwareConcurrency ?? 8) <= 4 ? 'low' : 'high'; } catch { return 'high'; } });
  // From the vault (Making an animated portfolio fast): start WebGL after the page is idle, keep
  // the heavy effects for desktops, and stop redrawing while a panel covers the world.
  const [ready, setReady] = useState(false);
  useEffect(() => { const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }; const go = () => { preloadModels(); setReady(true); }; if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 900 }); else window.setTimeout(go, 200); }, []);
  const [narrow, setNarrow] = useState(() => { try { return window.matchMedia('(max-aspect-ratio: 4/5)').matches; } catch { return false; } });
  useEffect(() => { const q = window.matchMedia('(max-aspect-ratio: 4/5)'); const f = () => setNarrow(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const [hubFocus, setHubFocus] = useState(2);
  const focusHub = (n: number) => { const k = (n + 5) % 5; setHubFocus(k); setShot({ kind: 'hub', focus: k }); cue('whoosh'); };
  const [desktopEffects] = useState(() => { try { return window.matchMedia('(min-width: 1024px)').matches; } catch { return false; } });
  const lowerQuality = (q: 'high' | 'low') => { setQuality(q); try { localStorage.setItem('kamayo-quality', q); } catch { /* optional */ } };
  const beginOpening = () => {
    p.startOpeningAudio(); setOpening('flying'); setOpeningStart(performance.now() / 1000);
    const k = p.calm ? 0.05 : 1;
    window.setTimeout(() => { setMayaArrived(true); setFx(f => ({ ...f, hop: f.hop + 1 })); }, 4500 * k);
    window.setTimeout(() => { setOpening('title'); setShot({ kind: 'title' }); }, 7200 * k);
  };
  const enterWorld = () => { setOpening('done'); setShot({ kind: 'hub', focus: hubFocus }); p.onEnter(); cue('whoosh'); };
  const [game, setGame] = useState<GameState>(() => readGame());
  const [sheet, setSheet] = useState<null | 'book' | 'settings'>(null);
  const [story, setStory] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  useEffect(() => { writeGame(game); }, [game]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 3200); return () => window.clearTimeout(t); }, [toast]);
  const cue = (c: KamayoCue) => playCue(c, p.soundOn);

  const levelDone = (id: number) => id === 1 ? p.orientationDone || Boolean(game.stars[1]) : Boolean(game.stars[id]);
  const nextLevel = useMemo(() => { for (let id = 1; id <= 100; id++) if (!levelDone(id)) return id; return 100; }, [game, p.orientationDone]);
  const doneByStage = curriculum.map((_, i) => stageStars(game, i).cleared + (i === 0 && p.orientationDone && !game.stars[1] ? 1 : 0));
  const xp = p.baseXp + game.xp;
  const cleared = doneByStage.reduce((a, b) => a + b, 0);

  /* ---- level state ---- */
  const [level, setLevel] = useState<number | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const rounds = useMemo(() => level ? buildRounds(level) : [], [level]);
  const [ri, setRi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [phase, setPhase] = useState<Phase>('ask');
  const [score, setScore] = useState(0);
  const [firstRight, setFirstRight] = useState(0);
  const [result, setResult] = useState<{ stars: number; xp: number } | null>(null);
  const [fx, setFx] = useState({ confetti: 0, punch: 0, shake: 0, hop: 0 });
  const [pop, setPop] = useState<{ word: string; key: number } | null>(null);
  const [combo, setCombo] = useState(0);
  const [celebrate, setCelebrate] = useState<null | { stage: number; unit: number; island: boolean }>(null);
  const round = level && phase !== 'done' ? rounds[ri] ?? null : null;

  const startLevel = (id: number, review = false) => {
    const stage = levelInfo(id).level.stage;
    setLevel(id); setReviewMode(review); setRi(0); setPicked(null); setTries(0); setPhase('ask'); setScore(0); setFirstRight(0); setResult(null); setCombo(0); setCelebrate(null);
    setShot({ kind: 'level', stage, level: id }); cue('whoosh'); setFx(f => ({ ...f, hop: f.hop + 1 }));
  };
  const leaveLevel = () => { if (!level) return; const stage = levelInfo(level).level.stage; setLevel(null); setShot({ kind: 'island', stage }); cue('whoosh'); };
  const openIsland = (stage: number) => { setShot({ kind: 'island', stage }); cue('whoosh'); setFx(f => ({ ...f, hop: f.hop + 1 })); if (!game.seenStory.includes(stage)) window.setTimeout(() => setStory(stage), p.calm ? 0 : 900); };
  const openLibrary = () => { cue('whoosh'); setShot({ kind: 'library' }); window.setTimeout(() => setSheet('book'), p.calm ? 0 : 750); };
  const closeSheet = () => { setSheet(null); if (shot.kind === 'library') setShot({ kind: 'hub', focus: hubFocus }); };
  const goHub = () => { setLevel(null); setShot({ kind: 'hub', focus: hubFocus }); setSheet(null); cue('whoosh'); };

  const pick = (i: number) => { if (phase !== 'ask') return; setPicked(i); cue('select'); setFx(f => ({ ...f, hop: f.hop + 1 })); };
  const check = () => {
    if (picked === null || !round) return;
    if (picked === round.answer) {
      const first = tries === 0; const nextCombo = first ? combo + 1 : 0; const bonus = nextCombo >= 2 ? 20 * (nextCombo - 1) : 0;
      setCombo(nextCombo); setScore(s => s + roundPoints(first) + bonus); if (first) setFirstRight(n => n + 1);
      setPhase('right'); cue('correct'); setFx(f => ({ ...f, confetti: f.confetti + 1, punch: f.punch + 1 })); setPop({ word: nextCombo >= 2 ? `COMBO ×${nextCombo}!` : first ? 'TAMA!' : 'AYAN!', key: Date.now() });
    } else {
      const final = tries >= 1; setTries(t => t + 1); setCombo(0); setPhase(final ? 'reveal' : 'wrong'); cue('retry'); setFx(f => ({ ...f, shake: f.shake + 1 })); setPop({ word: 'HALOS!', key: Date.now() });
    }
  };
  const next = () => {
    if (phase === 'wrong') { setPicked(null); setPhase('ask'); setFx(f => ({ ...f, hop: f.hop + 1 })); return; }
    if (ri + 1 >= rounds.length) {
      const stars = starsFor(firstRight, rounds.length); const id = level!;
      const { next: g2, xpGained } = finishLevel(game, id, stars); setGame(g2); p.onPracticed();
      if (id === 1) { if (reviewMode) p.onReviewDone(rounds.length - firstRight); else if (!p.orientationDone) p.onOrientationDone(); }
      const stage = levelInfo(id).level.stage;
      const unit = Math.floor(((id - 1) % 20) / 5); const unitIds = [0, 1, 2, 3, 4].map(k => stage * 20 + unit * 5 + 1 + k);
      const unitDone = (g: GameState) => unitIds.every(u => g.stars[u] || (u === 1 && p.orientationDone));
      const islandNow = stageStars(g2, stage).cleared === 20 && stageStars(game, stage).cleared < 20;
      if ((unitDone(g2) && !unitDone(game)) || islandNow) { const c = { stage, unit, island: islandNow }; window.setTimeout(() => { setCelebrate(c); setShot({ kind: 'celebrate', stage }); cue('reward'); setFx(f => ({ ...f, confetti: f.confetti + 1 })); }, 1700); }
      setResult({ stars, xp: id === 1 && !p.orientationDone ? 20 : xpGained }); setPhase('done'); cue('complete');
      setFx(f => ({ ...f, confetti: f.confetti + 1 }));
      setShot({ kind: 'island', stage });
      return;
    }
    setRi(ri + 1); setPicked(null); setTries(0); setPhase('ask'); cue('whoosh'); setFx(f => ({ ...f, hop: f.hop + 1 }));
  };

  /* ---- Maya's place and pose follow the shot ---- */
  let mayaAt = mayaArrived ? HUB_MAYA : new THREE.Vector3(16, 10, 18); let pose: Pose = !mayaArrived ? 'fly' : opening === 'flying' ? 'fly' : opening === 'title' ? 'cheer' : 'idle';
  if (shot.kind === 'island') { const s = shot.stage; const n = Math.floor((nextLevel - 1) / 20) === s ? (nextLevel - 1) % 20 : 0; mayaAt = stonePos(s, n).add(new THREE.Vector3(0, 0.1, 0)); pose = phase === 'done' && level ? 'cheer' : 'idle'; }
  if (shot.kind === 'level') {
    const st = stagePoints(shot.stage, narrow);
    mayaAt = picked !== null && phase !== 'done' ? st.answers[picked].clone().add(new THREE.Vector3(0, 0.25, 0)) : st.start.clone().add(new THREE.Vector3(0, 0.05, 0));
    pose = phase === 'right' ? 'cheer' : phase === 'wrong' ? 'think' : phase === 'reveal' ? 'sad' : 'idle';
  }
  if (shot.kind === 'hub') pose = p.reviewDue ? 'think' : 'idle';
  if (shot.kind === 'library') { mayaAt = new THREE.Vector3(LIBRARY[0] + 1.15, LIBRARY[1] + 0.2, LIBRARY[2] + 0.7); pose = 'idle'; }
  if (shot.kind === 'celebrate') { const [x, y, z] = ISLANDS[shot.stage]; mayaAt = new THREE.Vector3(x, y + 0.3, z + 1.2); pose = 'cheer'; }
  const answerStates = round ? (round.kind === 'pick-picture' ? round.images : round.options).map((_, i) => {
    if (phase === 'right' && i === picked) return 'right' as const;
    if ((phase === 'wrong' || phase === 'reveal') && i === picked) return 'wrong' as const;
    if (phase === 'reveal' && i === round.answer) return 'reveal' as const;
    return i === picked ? 'picked' as const : 'idle' as const;
  }) : [];
  const mayaLabel = p.reviewDue ? 'Review time!' : nextLevel === 1 ? 'Start your first lesson' : `Play level ${nextLevel}`;
  const onMaya = () => { if (p.reviewDue) startLevel(1, true); else startLevel(nextLevel); };

  const info = level ? levelInfo(level) : null;
  const focusStage = shot.kind === 'island' || shot.kind === 'level' ? shot.stage : -1;

  return <div className="w3">
    {ready && <World3D narrow={narrow} paused={sheet !== null} desktopEffects={desktopEffects} onLibrary={openLibrary} shot={shot} calm={p.calm} openingStart={openingStart} quality={quality} onQuality={lowerQuality} stars={game.stars} doneByStage={doneByStage} mayaAt={mayaAt} mayaPose={pose} hopKey={fx.hop}
      confetti={fx.confetti} punch={fx.punch} shake={fx.shake} onIsland={openIsland} onStone={id => startLevel(id)}
      round={phase === 'done' ? null : round} answerStates={answerStates} onAnswer={pick} nextLevel={nextLevel}
      mayaBubble={shot.kind === 'hub' && !narrow ? <button type="button" className="w3-bubble" data-review={p.reviewDue || undefined} onClick={onMaya}><Play size={14} fill="currentColor"/>{mayaLabel}</button> : undefined}/>}

    {opening === 'tap' && <div className="w3-open"><img src="/visual/maya/logo-clay.webp" alt="" width={110} height={103}/><p className="intro-word">kamayo<span>.</span></p><button type="button" className="intro-play" autoFocus onClick={beginOpening}><Play size={28} fill="currentColor"/><span>Tap to begin</span></button><p className="intro-hint">Turn your sound on for music.</p><button type="button" className="intro-skip" onClick={() => { setMayaArrived(true); setOpeningStart(-1); enterWorld(); }}>Skip intro</button></div>}
    {opening === 'flying' && <button type="button" className="intro-skip" onClick={() => { setMayaArrived(true); setOpeningStart(-1); enterWorld(); }}>Skip intro</button>}
    {opening === 'title' && <div className="w3-titlecard"><h1>kamayo<span>.</span></h1><p>Small signs. Big connections.</p>{DEMO_MODE && <p className="w3-demo-note"><ShieldCheck size={15}/> Demo mode: no sign-in, nothing collected. Progress stays on this device.</p>}<button type="button" className="button green-button intro-go" autoFocus onClick={enterWorld}>{DEMO_MODE ? 'Start as a guest' : 'Start the journey'} <ArrowRight size={18}/></button></div>}
    {opening === 'done' && <>
    {/* HUD */}
    <header className="g-hud">
      <button type="button" className="g-brand" onClick={goHub} aria-label="Back to the islands"><img src="/visual/maya/logo-circle.webp" alt="" width={34} height={34}/><span>kamayo<b>.</b></span></button>
      {DEMO_MODE && <span className="g-demo" title="Sign-in and accounts are off. Progress stays on this device."><ShieldCheck size={14}/> Demo · guest</span>}
      <div className="g-stats">
        <span className="g-stat" aria-label={`${p.streak} day streak`}><Flame size={18}/>{p.streak}</span>
        <span className="g-level" aria-label={`Player level ${1 + Math.floor(xp / 60)}, ${xp % 60} of 60 XP to the next level`}><b>Lv {1 + Math.floor(xp / 60)}</b><i><em style={{ width: `${(xp % 60) / 60 * 100}%` }}/></i><Gem size={14}/>{xp}</span>
        <button type="button" className="g-round sm" onClick={p.toggleSound} aria-pressed={p.soundOn} aria-label={p.soundOn ? 'Sound effects off' : 'Sound effects on'}>{p.soundOn ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button>
        <button type="button" className={`g-round sm ${p.musicOn ? '' : 'off'}`} onClick={p.toggleMusic} aria-pressed={p.musicOn} aria-label={p.musicOn ? 'Music off' : 'Music on'}><Music2 size={18}/></button>
        <button type="button" className="g-round sm" onClick={() => { setSheet('settings'); cue('select'); }} aria-label="Settings"><Settings size={18}/></button>
      </div>
    </header>

    {shot.kind === 'hub' && narrow && <div className="w3-carousel">
      <button type="button" className="g-round lg" onClick={() => focusHub(hubFocus - 1)} aria-label="Previous island"><ChevronLeft size={28}/></button>
      <div><span>STAGE {hubFocus + 1} · {doneByStage[hubFocus]}/20</span><button type="button" className="button green-button" onClick={() => openIsland(hubFocus)}>{curriculum[hubFocus].title} <ArrowRight size={16}/></button>
        <button type="button" className="w3-bubble" data-review={p.reviewDue || undefined} onClick={onMaya}><Play size={14} fill="currentColor"/>{mayaLabel}</button></div>
      <button type="button" className="g-round lg" onClick={() => focusHub(hubFocus + 1)} aria-label="Next island"><ChevronRight size={28}/></button>
    </div>}
    {shot.kind === 'hub' && <div className="g-dock">
      <button type="button" className="g-pill" onClick={openLibrary}><BookOpen size={18}/> Sign book</button>
      <span className="g-progress"><Sparkles size={15}/> {cleared}/100 levels</span>
    </div>}

    {shot.kind === 'island' && !level && <>
      <button type="button" className="g-back" onClick={goHub}><ArrowLeft size={18}/> Islands</button>
      <div className="w3-title"><span>STAGE {focusStage + 1} · {doneByStage[focusStage]}/20 CLEARED</span><h1>{curriculum[focusStage].title}</h1><p>Tap a stone to play. Gold stones are cleared.</p></div>
      <nav className="w3-units" aria-label="Units on this island">{curriculum[focusStage].units.map((u, n) => { const first = focusStage * 20 + n * 5 + 1; const done = [0, 1, 2, 3, 4].filter(k => levelDone(first + k)).length; return <button key={u.title} type="button" onClick={() => startLevel(Math.min(...[0, 1, 2, 3, 4].map(k => first + k).filter(id => !levelDone(id)), first + 4))}><b>Unit {focusStage * 4 + n + 1}</b>{u.title}<em>{done}/5</em></button>; })}</nav>
    </>}

    {story !== null && shot.kind === 'island' && <div className="w3-story" role="dialog" aria-label="Island story">
      <p>{STORY[story]}</p><p className="w3-story-2">{curriculum[story].summary}</p>
      <button type="button" className="button green-button" autoFocus onClick={() => { setGame(g => ({ ...g, seenStory: [...new Set([...g.seenStory, story])] })); setStory(null); cue('select'); }}>Let’s go <ArrowRight size={17}/></button>
    </div>}

    {/* Level HUD */}
    {level && info && phase !== 'done' && round && <>
      <div className="w3-levelbar">
        <button type="button" className="g-round" onClick={leaveLevel} aria-label="Leave level"><X size={22}/></button>
        <div className="w3-lt"><span>{info.stage.title.toUpperCase()} · LEVEL {level}{reviewMode ? ' · REVIEW' : ''}</span><strong>{info.level.title}</strong>
          <div className="gp-bar"><i style={{ width: `${((ri + (phase === 'right' ? 1 : 0)) / rounds.length) * 100}%` }}/></div><small>Round {ri + 1} / {rounds.length}</small></div>
        <div className="gp-score" aria-live="polite"><small>Your score</small><b>{String(score).padStart(3, '0')}</b>{combo >= 2 && <span className="w3-combo" key={combo}>Combo ×{combo}</span>}</div>
      </div>
      <p className="w3-prompt">{round.prompt}</p>
      {round.kind === 'fact' && <p className="w3-fact">{round.title}</p>}
      {phase === 'ask' && <button type="button" className="g-check" disabled={picked === null} onClick={check} aria-label="Check answer"><Check size={30}/></button>}
      {phase === 'ask' && picked === null && <p className="w3-hint">Tap an answer stone</p>}
      {phase !== 'ask' && <div className={`w3-feedback ${phase === 'right' ? 'right' : 'wrong'}`} role="status">
        <strong>{phase === 'right' ? (tries === 0 ? 'Tama! +100' : 'Got it! +50') : phase === 'reveal' ? 'Here’s the answer' : 'Not quite. One more try!'}</strong>
        <p>{phase === 'wrong' ? 'Look again, then pick another stone.' : round.explain}</p>
        <button type="button" className="button green-button" onClick={next} autoFocus>{phase === 'wrong' ? <>Try again <RotateCcw size={17}/></> : ri + 1 >= rounds.length ? <>Finish <ArrowRight size={17}/></> : <>Next <ArrowRight size={17}/></>}</button>
      </div>}
    </>}
    {pop && <div className="w3-pop" key={pop.key} aria-hidden="true" onAnimationEnd={() => setPop(null)}>{pop.word}</div>}

    {celebrate && result && level && <div className="w3-celebrate" role="status">
      <span className="w3-ribbon">{celebrate.island ? 'ISLAND CLEARED' : `UNIT ${celebrate.stage * 4 + celebrate.unit + 1} CLEARED`}</span>
      <h2>{celebrate.island ? curriculum[celebrate.stage].title : curriculum[celebrate.stage].units[celebrate.unit].title}</h2>
      <p>{celebrate.island ? 'All 20 levels on this island. Its badge is yours.' : 'Five levels done. One step closer to the island badge.'}</p>
      <div className="gp-win-actions">
        {level < 100 && <button type="button" className="button green-button" autoFocus onClick={() => startLevel(level + 1)}>Next level <ArrowRight size={17}/></button>}
        <button type="button" className="secondary-button" onClick={() => { setCelebrate(null); setLevel(null); setShot({ kind: 'island', stage: celebrate.stage }); }}>Back to the island</button>
      </div>
    </div>}
    {level && phase === 'done' && result && !celebrate && <div className="w3-win" role="status">
      <h2>{result.stars === 3 ? 'Epic win!' : 'Level cleared!'}</h2>
      <div className="gp-stars" aria-label={`${result.stars} of 3 stars`}>{[1, 2, 3].map(n => <Star key={n} size={46} className={n <= result.stars ? 'on' : ''} style={{ animationDelay: `${0.25 + n * 0.22}s` }} fill="currentColor"/>)}</div>
      <p className="gp-final">Score <b><CountUp to={score}/></b>{result.xp > 0 && <> · <span className="xp-pop">+{result.xp} XP</span></>}</p>
      <div className="gp-win-actions">
        <button type="button" className="secondary-button" onClick={() => startLevel(level, reviewMode)}><RotateCcw size={16}/> Play again</button>
        {level < 100 ? <button type="button" className="button green-button" autoFocus onClick={() => startLevel(level + 1)}>Next level <ArrowRight size={17}/></button> : null}
        <button type="button" className="secondary-button" onClick={() => setLevel(null)}>Stay on the island</button>
      </div>
    </div>}

    {toast && <div className="g-toast" role="status"><Sparkles size={18}/>{toast}</div>}

    {sheet && <div className="g-sheet-wrap" onClick={e => { if (e.target === e.currentTarget) closeSheet(); }}>
      <section className="g-sheet" role="dialog" aria-modal="true" aria-label={sheet === 'book' ? 'Sign book' : 'Settings'}>
        <button type="button" className="g-round sm g-sheet-x" onClick={closeSheet} aria-label="Close"><X size={18}/></button>
        {sheet === 'book' ? <><h2><BookOpen size={22}/> Sign book</h2><p className="muted-small">Every word in Kamayo, with the team’s signer clips where we have them.</p><SignDictionary/></> : <>
          <h2><Settings size={22}/> Settings</h2>
          <div className="g-statrow"><div><Gem size={20}/><b>{xp}</b><span>XP</span></div><div><Check size={20}/><b>{cleared}/100</b><span>Levels</span></div><div><Flame size={20}/><b>{p.streak}</b><span>Day streak</span></div></div>
          {([
            ['Sound effects', 'Taps, chimes and Maya’s reactions.', p.soundOn, p.toggleSound, <Volume2 key="i" size={18}/>],
            ['Music', 'A quiet track that softens during lessons.', p.musicOn, p.toggleMusic, <Music2 key="i" size={18}/>],
            ['Calm motion', 'Cuts instead of camera flights; no shake or confetti.', p.calm, p.toggleCalm, <Sparkles key="i" size={18}/>],
            ['Evening mode', 'A softer palette for menus.', p.dark, p.toggleDark, <Moon key="i" size={18}/>],
          ] as const).map(([t, d, on, fn, icon]) => <div className="setting-row" key={t}><div><h3>{icon} {t}</h3><p>{d}</p></div><button className={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={t} onClick={fn}><span/></button></div>)}
          {DEMO_MODE && <div className="g-demo-box"><ShieldCheck size={20}/><div><b>Demo mode</b><p>Sign-in and accounts are off, so no email or password is collected. Progress stays in this browser.</p><button type="button" className="secondary-button" onClick={p.onResetDemo}><RotateCcw size={15}/> {p.resetArmed ? 'Tap again to reset' : 'Reset demo'}</button></div></div>}
          <p className="muted-small"><Lock size={12}/> Kamayo never uses your camera. Sign clips are by our team’s signers and are waiting for review by a fluent Deaf FSL signer.</p>
        </>}
      </section>
    </div>}
    </>}
  </div>;
}
