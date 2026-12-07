"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, Flame, Gem, Lock, Moon, Music2, Play, RotateCcw, Settings, ShieldCheck, Sparkles, Star, Volume2, VolumeX, X } from 'lucide-react';
import { curriculum } from '../../curriculum';
import { levels } from '../../learning';
import { DEMO_MODE } from '../../demo';
import { finishLevel, readGame, stageStars, writeGame, type GameState } from '../../game/state';
import { playCue } from '../../sound';
import { SignDictionary } from '../SignDictionary';
import PlayLevel from './PlayLevel';

// Kamayo as a game (2026-12-07). No pages: after the welcome screen everything happens in one
// full-screen world, like Interland. The island map is the hub; an island opens its units as a
// path of stepping stones; a stone starts a level. The sign book and settings slide over the world.
const SPOTS = {
  wide: [[0.1655, 0.4193], [0.2937, 0.6179], [0.5, 0.3556], [0.7062, 0.6312], [0.8342, 0.4374]],
  tall: [[0.2758, 0.3248], [0.7079, 0.2762], [0.2577, 0.5608], [0.7235, 0.4661], [0.5, 0.642]],
} as const;
const MAYA = { wide: [0.5, 0.7714], tall: [0.5, 0.9097] } as const;
type Screen = { kind: 'world' } | { kind: 'island'; stage: number; unit: number } | { kind: 'play'; level: number };
type Sheet = null | 'book' | 'settings';

export interface GameShellProps {
  orientationDone: boolean; reviewDue: boolean; streak: number; baseXp: number;
  soundOn: boolean; toggleSound: () => void; musicOn: boolean; toggleMusic: () => void;
  calm: boolean; toggleCalm: () => void; dark: boolean; toggleDark: () => void;
  onOrientation: () => void; onPracticed: () => void; onResetDemo: () => void; resetArmed: boolean;
}

function useTall() {
  const [tall, setTall] = useState(false);
  useEffect(() => { const q = window.matchMedia('(max-aspect-ratio: 4/5)'); const f = () => setTall(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  return tall;
}

export default function GameShell(p: GameShellProps) {
  const tall = useTall();
  const layout = tall ? 'tall' : 'wide';
  const [screen, setScreen] = useState<Screen>({ kind: 'world' });
  const [sheet, setSheet] = useState<Sheet>(null);
  const [game, setGame] = useState<GameState>(() => typeof window === 'undefined' ? { stars: {}, xp: 0, seenStory: [] } : readGame());
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [story, setStory] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  useEffect(() => { writeGame(game); }, [game]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 3200); return () => window.clearTimeout(t); }, [toast]);

  const still = () => p.calm || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cue = (c: Parameters<typeof playCue>[0]) => playCue(c, p.soundOn);
  const levelDone = (id: number) => id === 1 ? p.orientationDone : Boolean(game.stars[id]);
  const nextLevel = useMemo(() => { for (let id = 1; id <= 100; id++) if (!levelDone(id)) return id; return 100; }, [game, p.orientationDone]);
  const xp = p.baseXp + game.xp;
  const cleared = (p.orientationDone ? 1 : 0) + Object.keys(game.stars).filter(k => k !== '1').length;

  const openIsland = (stage: number, x?: number, y?: number) => {
    cue('whoosh');
    const go = () => { setZoom(null); setScreen({ kind: 'island', stage, unit: Math.floor((nextLevel - 1) / 20) === stage ? Math.floor(((nextLevel - 1) % 20) / 5) : 0 }); if (!game.seenStory.includes(stage)) setStory(stage); };
    if (x === undefined || still()) return go();
    setZoom({ x, y: y! }); window.setTimeout(go, 520);
  };
  const startLevel = (id: number) => { if (id === 1) { p.onOrientation(); return; } cue('whoosh'); setScreen({ kind: 'play', level: id }); };
  const maya = () => {
    if (p.reviewDue || !p.orientationDone) { p.onOrientation(); return; }
    startLevel(nextLevel);
  };
  const mayaLabel = p.reviewDue ? 'Review time!' : !p.orientationDone ? 'Start your first lesson' : `Play level ${nextLevel}`;

  const art = (focus?: { x: number; y: number }, extra = '') => <div className={`gw-art ${extra}`} style={focus ? { '--zx': `${focus.x * 100}%`, '--zy': `${focus.y * 100}%` } as React.CSSProperties : undefined}>
    <img src={`/intro/kamayo-intro-${layout}-end.webp`} alt="" draggable={false}/>
  </div>;
  const islandFocus = (stage: number) => ({ x: SPOTS[layout][stage][0], y: SPOTS[layout][stage][1] });

  return <div className={`game game--${layout}`}>
    {/* HUD */}
    <header className="g-hud">
      <button type="button" className="g-brand" onClick={() => { setScreen({ kind: 'world' }); setSheet(null); }} aria-label="Back to the islands"><img src="/visual/maya/logo-circle.webp" alt="" width={34} height={34}/><span>kamayo<b>.</b></span></button>
      {DEMO_MODE && <span className="g-demo" title="Sign-in and accounts are off. Progress stays on this device."><ShieldCheck size={14}/> Demo · guest</span>}
      <div className="g-stats">
        <span className="g-stat" aria-label={`${p.streak} day streak`}><Flame size={18}/>{p.streak}</span>
        <span className="g-stat" aria-label={`${xp} XP`}><Gem size={18}/>{xp}</span>
        <button type="button" className="g-round sm" onClick={p.toggleSound} aria-pressed={p.soundOn} aria-label={p.soundOn ? 'Sound effects off' : 'Sound effects on'}>{p.soundOn ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button>
        <button type="button" className={`g-round sm ${p.musicOn ? '' : 'off'}`} onClick={p.toggleMusic} aria-pressed={p.musicOn} aria-label={p.musicOn ? 'Music off' : 'Music on'}><Music2 size={18}/></button>
        <button type="button" className="g-round sm" onClick={() => { setSheet('settings'); cue('select'); }} aria-label="Settings"><Settings size={18}/></button>
      </div>
    </header>

    {/* WORLD */}
    {screen.kind === 'world' && <main className="gw" aria-label="Island map">
      <div className={`gw-stage ${zoom ? 'is-zooming' : ''}`} style={zoom ? { '--zx': `${zoom.x * 100}%`, '--zy': `${zoom.y * 100}%` } as React.CSSProperties : undefined}>
        {art()}
        {curriculum.map((s, i) => {
          const [x, y] = SPOTS[layout][i]; const st = stageStars(game, i); const done = st.cleared + (i === 0 && p.orientationDone && !game.stars[1] ? 1 : 0);
          return <button key={s.title} type="button" className="gw-island" style={{ left: `${x * 100}%`, top: `${y * 100}%`, '--d': `${i * 0.35}s` } as React.CSSProperties} onClick={() => openIsland(i, x, y)} aria-label={`Stage ${i + 1}: ${s.title}. ${done} of 20 levels cleared.`}>
            <span className="gw-ring" aria-hidden="true"/>
            <span className="gw-tag"><b>{i + 1}</b><span>{s.title}</span>{done > 0 && <em><Star size={11} fill="currentColor"/>{done}/20</em>}</span>
          </button>;
        })}
        <button type="button" className="gw-maya" style={{ left: `${MAYA[layout][0] * 100}%`, top: `${MAYA[layout][1] * 100}%` }} onClick={maya} aria-label={mayaLabel}>
          <span className="gw-bubble" data-review={p.reviewDue || undefined}><Play size={14} fill="currentColor"/>{mayaLabel}</span>
        </button>
      </div>
      <div className="g-dock">
        <button type="button" className="g-pill" onClick={() => { setSheet('book'); cue('select'); }}><BookOpen size={18}/> Sign book</button>
        <span className="g-progress"><Sparkles size={15}/> {cleared}/100 levels</span>
      </div>
    </main>}

    {/* ISLAND */}
    {screen.kind === 'island' && (() => {
      const s = curriculum[screen.stage]; const u = s.units[screen.unit]; const st = stageStars(game, screen.stage);
      const first = screen.stage * 20 + screen.unit * 5 + 1;
      const ids = [0, 1, 2, 3, 4].map(n => first + n);
      const setUnit = (n: number) => { cue('whoosh'); setScreen({ kind: 'island', stage: screen.stage, unit: (n + 4) % 4 }); };
      return <main className="gi" aria-label={`Stage ${screen.stage + 1}: ${s.title}`}>
        {art(islandFocus(screen.stage), 'is-zoomed')}
        <button type="button" className="g-back" onClick={() => { cue('whoosh'); setScreen({ kind: 'world' }); }}><ArrowLeft size={18}/> Islands</button>
        <div className="gi-head"><span className="eyebrow">STAGE {screen.stage + 1} · {st.cleared}/20 CLEARED · {st.total}/60 STARS</span><h1>{s.title}</h1></div>
        <section className="gi-unit" key={screen.unit} aria-live="polite">
          <button type="button" className="g-round lg gi-prev" onClick={() => setUnit(screen.unit - 1)} aria-label="Previous unit"><ChevronLeft size={28}/></button>
          <div className="gi-card">
            <span className="eyebrow">UNIT {screen.stage * 4 + screen.unit + 1}</span>
            <h2>{u.title}</h2><p>{u.goal}</p>
            <ol className="gi-path">{ids.map((id, n) => {
              const lv = levels.find(l => l.id === id)!; const stars = id === 1 ? (p.orientationDone ? 3 : 0) : game.stars[id] ?? 0;
              const isNext = id === nextLevel;
              return <li key={id} style={{ '--n': n } as React.CSSProperties}>
                <button type="button" className={`gi-stone ${stars ? 'done' : ''} ${isNext ? 'next' : ''} ${lv.checkpoint ? 'check' : ''}`} onClick={() => startLevel(id)} aria-label={`Level ${id}: ${lv.title}${stars ? `, ${stars} stars` : ''}`}>
                  {stars ? <Check size={22}/> : lv.checkpoint ? <Star size={22}/> : <span>{id}</span>}
                  {isNext && <img className="gi-maya" src="/visual/maya/pose-hopping.webp" alt="" aria-hidden="true"/>}
                </button>
                <span className="gi-label">{lv.title}</span>
                {stars > 0 && <span className="gi-stars" aria-hidden="true">{[1, 2, 3].map(k => <Star key={k} size={11} fill="currentColor" className={k <= stars ? 'on' : ''}/>)}</span>}
              </li>;
            })}</ol>
          </div>
          <button type="button" className="g-round lg gi-next" onClick={() => setUnit(screen.unit + 1)} aria-label="Next unit"><ChevronRight size={28}/></button>
        </section>
        <div className="gi-dots" role="tablist" aria-label="Units">{s.units.map((x, n) => <button key={x.title} type="button" role="tab" aria-selected={n === screen.unit} aria-label={x.title} onClick={() => setUnit(n)}/>)}</div>
        {story === screen.stage && <div className="g-story" role="dialog" aria-label="Island story">
          <p key="a">{['Every journey starts with a wave hello.', 'On this island, people, places and things get their names.', 'Here, questions open doors and routines find their rhythm.', 'The world grows wider: colours, prices and longer chats.', 'At the top, ideas and stories travel between people.'][screen.stage]}</p>
          <p key="b" className="g-story-2">{s.summary}</p>
          <button type="button" className="button green-button" onClick={() => { setStory(null); setGame(g => ({ ...g, seenStory: [...new Set([...g.seenStory, screen.stage])] })); cue('select'); }} autoFocus>Let’s go <ChevronRight size={17}/></button>
        </div>}
      </main>;
    })()}

    {/* PLAY */}
    {screen.kind === 'play' && <PlayLevel key={screen.level} levelId={screen.level} soundOn={p.soundOn}
      bg={art(islandFocus(Math.floor((screen.level - 1) / 20)), 'is-zoomed is-dim')}
      onExit={() => { const stage = Math.floor((screen.level - 1) / 20); setScreen({ kind: 'island', stage, unit: Math.floor(((screen.level - 1) % 20) / 5) }); }}
      onFinish={stars => {
        const { next, xpGained } = finishLevel(game, screen.level, stars); setGame(next); p.onPracticed();
        const stage = Math.floor((screen.level - 1) / 20);
        const before = stageStars(game, stage).cleared, after = stageStars(next, stage).cleared;
        if (after === 20 && before < 20) { setToast(`Island badge earned: ${curriculum[stage].title}!`); cue('reward'); }
        return xpGained;
      }}
      onNext={screen.level < 100 ? () => startLevel(screen.level + 1) : null}/>}

    {toast && <div className="g-toast" role="status"><Sparkles size={18}/>{toast}</div>}

    {/* SHEETS */}
    {sheet && <div className="g-sheet-wrap" onClick={e => { if (e.target === e.currentTarget) setSheet(null); }}>
      <section className="g-sheet" role="dialog" aria-modal="true" aria-label={sheet === 'book' ? 'Sign book' : 'Settings'}>
        <button type="button" className="g-round sm g-sheet-x" onClick={() => setSheet(null)} aria-label="Close"><X size={18}/></button>
        {sheet === 'book' ? <><h2><BookOpen size={22}/> Sign book</h2><p className="muted-small">Every word in Kamayo, with the team’s signer clips where we have them.</p><SignDictionary/></> : <>
          <h2><Settings size={22}/> Settings</h2>
          <div className="g-statrow"><div><Gem size={20}/><b>{xp}</b><span>XP</span></div><div><Check size={20}/><b>{cleared}/100</b><span>Levels</span></div><div><Flame size={20}/><b>{p.streak}</b><span>Day streak</span></div></div>
          {[
            ['Sound effects', 'Taps, chimes and Maya’s reactions.', p.soundOn, p.toggleSound, <Volume2 key="i" size={18}/>],
            ['Music', 'A quiet track that softens during lessons.', p.musicOn, p.toggleMusic, <Music2 key="i" size={18}/>],
            ['Calm motion', 'Turns off zooms, bounces and confetti.', p.calm, p.toggleCalm, <Sparkles key="i" size={18}/>],
            ['Evening mode', 'A softer palette for your screen.', p.dark, p.toggleDark, <Moon key="i" size={18}/>],
          ].map(([t, d, on, fn, icon]) => <div className="setting-row" key={t as string}><div><h3>{icon as React.ReactNode} {t as string}</h3><p>{d as string}</p></div><button className={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on as boolean} aria-label={t as string} onClick={fn as () => void}><span/></button></div>)}
          {DEMO_MODE && <div className="g-demo-box"><ShieldCheck size={20}/><div><b>Demo mode</b><p>Sign-in and accounts are off, so no email or password is collected. Progress stays in this browser.</p><button type="button" className="secondary-button" onClick={p.onResetDemo}><RotateCcw size={15}/> {p.resetArmed ? 'Tap again to reset' : 'Reset demo'}</button></div></div>}
          <p className="muted-small"><Lock size={12}/> Kamayo never uses your camera. Sign clips are by our team’s signers and are waiting for review by a fluent Deaf FSL signer.</p>
        </>}
      </section>
    </div>}
  </div>;
}
