"use client";

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, BookOpen, Music2, Check, ChevronDown, ChevronRight, CircleHelp, Flame, Hand, Heart, Home, Leaf, LockKeyhole, Map, Menu, Play, RotateCcw, Search, Settings, ShieldCheck, Sparkles, Star, Target, Trophy, Users, Video, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { advanceReview, startReview, completeOrientation, completeReview, currentStreak, kamayoToday, nextAction, weekPracticeCount, WEEKLY_PRACTICE_TARGET, getLevelState, initialProgress, levels, questions, restoreProgress, stages, units, type Progress } from './learning';
import './styles.css';
import { AccountPanel, AccountProvider, backend, useAccount } from './account';
import { playCue, readSoundSetting, writeSoundSetting } from './sound';
import { EVIDENCE_LABELS } from './contentContract';
import { CurriculumExplorer } from './components/CurriculumExplorer';
import { SignDictionary } from './components/SignDictionary';
import { LessonMaterials } from './components/LessonMaterials';
import { StatBadges, StageJourney, TopicTicker, WordMatch } from './components/HomeJourney';
import HeaderNav from './components/HeaderNav';
import AuthPage from './components/AuthPage';
import { CountUp, MayaReaction } from './components/MayaReaction';
import { DEMO_MODE, readReducedMotion, resetDemoData, writeReducedMotion } from './demo';
import IntroScene, { introSeen } from './components/IntroScene';
import WorldMap from './components/WorldMap';
import GameShell from './components/game/GameShell';
import dynamic from 'next/dynamic';
// The 3D world loads only after the welcome screen, so the first screen stays light.
const WorldGame = dynamic(() => import('./components/world/WorldGame'), { ssr: false, loading: () => <div className="w3-loading"><img src="/visual/maya/pose-hopping.webp" alt="" width={120}/><p className="w3-loading-fsl">🇵🇭 Filipino Sign Language</p><p>kamayo<b>.</b> · Learn FSL by playing</p><small>Flying to the islands…</small></div> });
import { webglAvailable } from './components/world/webgl';
import { recordPractice } from './learning';
import './game.css';
import './world.css';
import { duckMusic, readMusicSetting, startMusic, stopMusic, writeMusicSetting } from './music';

type Page = 'Home' | 'Learn' | 'Review' | 'Dictionary' | 'Family' | 'Profile';
const nav = [{ name: 'Home', icon: Home }, { name: 'Learn', icon: Map }, { name: 'Review', icon: RotateCcw }, { name: 'Dictionary', icon: BookOpen }, { name: 'Family', icon: Users }, { name: 'Profile', icon: Settings }] as const;

function Sprout({ small = false, mood = 'calm' }: { small?: boolean; mood?: 'calm' | 'happy' | 'encourage' }) {
  const src = mood === 'happy' ? '/visual/maya/pose-cheering.webp' : mood === 'encourage' ? '/visual/maya/pose-pointing.webp' : '/visual/maya/front.webp';
  return <img src={src} alt="EEVEE, the maya bird (Philippine tree sparrow) who guides you" className={`sprout ${small ? 'small' : ''} sprout--${mood}`} width={small ? 110 : 210} height={small ? 118 : 225} style={{ objectFit: 'contain' }} decoding="async" />;
}
function App() {
  const account = useAccount();
  const [accountLoading, setAccountLoading] = useState(false);
  const [page, setPage] = useState<Page>('Home');
  const [guest, setGuest] = useState(() => { try { return localStorage.getItem('kamayo-guest') === '1'; } catch { return true; } });
  const continueAsGuest = () => { try { localStorage.setItem('kamayo-guest', '1'); } catch { /* storage blocked: stay a guest for this visit */ } setGuest(true); };
  const [progress, setProgress] = useState<Progress>(() => { try { return restoreProgress(localStorage.getItem('kamayo-preview-v1')); } catch { return { ...initialProgress }; } });
  const [storageError, setStorageError] = useState(false);
  const [progressOwner, setProgressOwner] = useState('local');
  const [lesson, setLesson] = useState(false);
  const [onboarding, setOnboarding] = useState(false);
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    sidebar.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenu(false);
      menuButton.current?.focus();
    };
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!sidebar.current?.contains(target) && !menuButton.current?.contains(target)) setMenu(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [menu]);
  const [stage, setStage] = useState(0);
  const [requestedLesson, setRequestedLesson] = useState<number | null>(null);
  const [homeList, setHomeList] = useState(false);
  const [dark, setDark] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => readSoundSetting(DEMO_MODE));
  const [calm, setCalm] = useState<boolean>(() => readReducedMotion());
  const [webgl] = useState<boolean>(() => typeof window !== 'undefined' && webglAvailable());
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const playOpeningAudio = () => { if (!soundOn) return; try { const a = new Audio('/intro/kamayo-opening.mp3'); a.volume = 0.75; void a.play().catch(() => { /* blocked */ }); } catch { /* optional */ } };
  const [introDone, setIntroDone] = useState<boolean>(() => typeof window === 'undefined' ? true : introSeen());
  const [musicOn, setMusicOn] = useState<boolean>(() => readMusicSetting(DEMO_MODE));
  const toggleMusic = () => { const next = !musicOn; setMusicOn(next); writeMusicSetting(next); if (next) startMusic(true); else stopMusic(); };
  // Browsers only allow music after a tap, so the first tap anywhere starts it.
  useEffect(() => { if (!introDone || !musicOn) return; const kick = () => startMusic(true); document.addEventListener('pointerdown', kick, { once: true }); return () => document.removeEventListener('pointerdown', kick); }, [introDone, musicOn]);
  useEffect(() => { document.documentElement.dataset.motion = calm ? 'reduce' : 'full'; }, [calm]);
  const toggleCalm = () => { const next = !calm; setCalm(next); writeReducedMotion(next); playCue('select', soundOn); };
  // Pages slide in from the side you are heading toward, like turning to the next screen of a game.
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [resetArmed, setResetArmed] = useState(false);
  const resetDemo = () => { if (!resetArmed) { setResetArmed(true); window.setTimeout(() => setResetArmed(false), 4000); return; } resetDemoData(); window.location.reload(); };
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    writeSoundSetting(next);
    if (next) playCue('select', true);
  };
  useEffect(() => { if (account.session || !account.ready || progressOwner !== 'local') return; try { localStorage.setItem('kamayo-preview-v1', JSON.stringify(progress)); setStorageError(false); } catch { setStorageError(true); } }, [progress, progressOwner, account.session, account.ready]);
  useEffect(() => {
    let alive = true;
    if (account.session) {
      setProgressOwner(account.session.user.id);
      setAccountLoading(true);
      setProgress({ ...initialProgress, onboarding: true });
      account.refresh().then(p => { if (alive && p) setProgress(p); }).catch(e => { if (alive) setNotice(e.message); }).finally(() => { if (alive) setAccountLoading(false); });
    } else if (account.ready) {
      try { setProgress(restoreProgress(localStorage.getItem('kamayo-preview-v1'))); } catch { setProgress({ ...initialProgress }); }
      setProgressOwner('local');
    }
    return () => { alive = false; };
  }, [account.session?.user.id, account.ready]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  useEffect(() => { duckMusic(lesson); }, [lesson]);
  const go = (next: Page) => { const order = nav.map(n => n.name as Page); if (next !== page) { setDir(order.indexOf(next) >= order.indexOf(page) ? 'fwd' : 'back'); playCue('whoosh', soundOn); } setRequestedLesson(null); setPage(next); setMenu(false); setNotice(''); if (menu) menuButton.current?.focus(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); };
  const start = () => { if (!account.ready || accountLoading) { setNotice('Please wait while your account progress loads.'); return; } progress.onboarding ? setLesson(true) : setOnboarding(true); };
  const todayXp = progress.completedAt && new Date(progress.completedAt).toDateString() === new Date().toDateString() ? progress.xp : 0;
  const daily = Math.min(100, todayXp / progress.goal * 100);
  const done = progress.completed.includes(1);
  const today = kamayoToday();
  const streak = currentStreak(progress.practiceDays, today);
  const weekDays = weekPracticeCount(progress.practiceDays, today);
  const action = nextAction(progress, today);
  const reviewDue = action.kind === 'review';
  const runAction = () => action.kind === 'continue' ? (setStage(0), go('Learn'), setRequestedLesson(action.levelId)) : start();
  // The app reads this browser's storage, so it renders only after mounting (no server/client mismatch).
  if (!mounted) return <div className="w3-loading"><img src="/visual/maya/logo-clay.webp" alt="" width={96}/></div>;
  // Demo mode with 3D: the live opening, guest start and the whole game happen inside one world.
  if (DEMO_MODE && webgl) return <WorldGame skipOpening={introDone} startOpeningAudio={playOpeningAudio} onEnter={() => { continueAsGuest(); try { sessionStorage.setItem('kamayo-intro-seen', '1'); } catch { /* optional */ } setIntroDone(true); window.setTimeout(() => startMusic(musicOn), soundOn ? 4200 : 0); }} orientationDone={done} reviewDue={reviewDue} streak={streak} baseXp={progress.xp} soundOn={soundOn} toggleSound={toggleSound} musicOn={musicOn} toggleMusic={toggleMusic} calm={calm} toggleCalm={toggleCalm} dark={dark} toggleDark={() => setDark(d => !d)} onOrientationDone={() => setProgress(p => ({ ...completeOrientation(p), onboarding: true }))} onReviewDone={missed => setProgress(p => completeReview(p, kamayoToday(), missed === 0))} onPracticed={() => setProgress(p => recordPractice(p, kamayoToday()))} onResetDemo={resetDemo} resetArmed={resetArmed}/>;
  if (!introDone) return <IntroScene soundOn={soundOn} calm={calm} onDone={() => { setIntroDone(true); startMusic(musicOn); }}/>;
  if (account.ready && !account.session && !guest) return <AuthPage onGuest={continueAsGuest}/>;
  // Game mode (2026-12-07): no pages after the welcome screen, one full-screen world like Interland.
  if (DEMO_MODE || !account.session) return <>
    <GameShell orientationDone={done} reviewDue={reviewDue} streak={streak} baseXp={progress.xp} soundOn={soundOn} toggleSound={toggleSound} musicOn={musicOn} toggleMusic={toggleMusic} calm={calm} toggleCalm={toggleCalm} dark={dark} toggleDark={() => setDark(d => !d)} onOrientation={start} onPracticed={() => setProgress(p => recordPractice(p, kamayoToday()))} onResetDemo={resetDemo} resetArmed={resetArmed}/>
    {onboarding && <Modal onClose={() => setOnboarding(false)} title="Make a little room for learning"><Sprout small mood="calm"/><p>Choose a daily intention. You can change it any time.</p><div className="goal-options">{[10, 20, 30].map((n, i) => <button key={n} className={progress.goal === n ? 'selected' : ''} onClick={() => { setProgress({ ...progress, goal: n }); playCue('select', soundOn); }}><span>{['A gentle start', 'A steady rhythm', 'A little extra'][i]}</span><strong>{n} XP / day</strong>{progress.goal === n && <Check size={19}/>}</button>)}</div><button className="button green-button full" onClick={() => { setProgress(p => ({ ...p, onboarding: true })); setOnboarding(false); setLesson(true); }}>Begin <ArrowRight size={18}/></button></Modal>}
    {lesson && <Lesson soundOn={soundOn} review={reviewDue} onClose={() => setLesson(false)} completed={done} onComplete={async result => { setProgress(p => p.completed.includes(1) ? (p.reviewAt && p.reviewAt <= kamayoToday() ? completeReview(p, kamayoToday(), !result?.missed) : p) : completeOrientation(p)); }}/>}
  </>;
  return <div className={`app-shell page-${page.toLowerCase()}`}>
    <a href="#main" className="skip-link">Skip to content</a>
    <aside ref={sidebar} id="learning-navigation" className={`sidebar ${menu ? 'open' : ''}`}>
      <button className="brand" onClick={() => go('Home')} aria-label="Kamayo home"><span className="brand-mark"><img src="/visual/maya/logo-circle.webp" alt="" width={26} height={26} style={{ objectFit: 'contain' }} /></span>kamayo<span className="brand-dot">.</span></button>
      <p className="brand-caption">SMALL SIGNS. BIG CONNECTIONS.</p>
      <nav aria-label="Main navigation">{nav.map(({ name, icon: Icon }) => <button key={name} className={`nav-item ${page === name ? 'active' : ''}`} onClick={() => go(name)} aria-current={page === name ? 'page' : undefined}><Icon size={21}/><span>{name === 'Family' ? 'Family explorer' : name}</span>{name === 'Learn' && <span className="new-pill">START</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="kind-card"><Heart size={19}/><p>A little practice.<br/><strong>A world of connection.</strong></p></div><button className="learner-button" onClick={() => go('Profile')}><span className="avatar">K</span><span>My learning space<small>{account.session ? 'Connected account' : 'Local preview'}</small></span><ChevronRight size={16}/></button></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><button ref={menuButton} className="mobile-menu icon-button" aria-label="Toggle navigation" aria-controls="learning-navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button><HeaderNav page={page} go={go} signedIn={!!account.session}/><div className="breadcrumb"><span className="breadcrumb-root">Your learning space</span> <ChevronRight size={13}/><strong>{page === 'Family' ? 'Family explorer' : page}</strong></div><div className="top-stats"><span className="language"><span className="flag">🇵🇭</span> Filipino Sign Language</span><span className="stat flame"><Flame size={19}/> {streak}<span className="sr-only">day practice streak</span></span><span className="stat xp"><Zap size={18}/> {progress.xp}<span className="sr-only">experience points</span></span><button type="button" className="sound-pill" aria-pressed={soundOn} aria-label={soundOn ? 'Mute gentle sound cues' : 'Enable gentle sound cues'} onClick={toggleSound}>{soundOn ? <Volume2 size={16}/> : <VolumeX size={16}/>}<span className="sound-label">{soundOn ? 'Sound on' : 'Sound off'}</span></button><button type="button" className={`sound-pill music-pill ${musicOn ? '' : 'is-off'}`} aria-pressed={musicOn} aria-label={musicOn ? 'Turn music off' : 'Turn music on'} onClick={toggleMusic}><Music2 size={16}/></button><button className="avatar" aria-label="Open profile" onClick={() => go('Profile')}>K</button></div></header>
      {DEMO_MODE && <div className="demo-banner" role="note"><ShieldCheck size={16}/><span><strong>Demo mode.</strong> Sign-in and accounts are off. Your progress stays on this device.</span><button type="button" className="demo-reset" onClick={resetDemo}>{resetArmed ? 'Tap again to reset' : 'Reset demo'}</button></div>}
      <main id="main" className="main-content">
        {storageError && <p role="alert" className="warning">Browser storage is unavailable. Progress will last only while this page stays open.</p>}
        {notice && <div className="notice" role="status"><CircleHelp size={19}/>{notice}<button className="icon-button" onClick={() => setNotice('')} aria-label="Dismiss message"><X size={17}/></button></div>}
        <div className="content-grid"><div key={page} className={`primary-content page-enter page-enter--${dir}`}>
          {page === 'Home' && <>
            <div className="page-heading"><div><p className="eyebrow">LET’S MAKE CONNECTIONS</p><h1 className="kamayo-title-enter">A little sign. A big hello<span className="green">.</span></h1><p>Your Filipino Sign Language journey starts with one small step.</p></div><span className="sun-doodle" aria-hidden="true">✳</span></div>
            <WorldMap action={action} onMaya={runAction} onIsland={n => { setStage(n); go('Learn'); }} playWhoosh={() => playCue('whoosh', soundOn)} completedByStage={stages.map((_, n) => levels.filter(l => l.stage === n && progress.completed.includes(l.id)).length)}/><div className="wm-quest"><div className="weekly-quest" role="status" aria-label={`Weekly goal: practiced on ${Math.min(weekDays, WEEKLY_PRACTICE_TARGET)} of ${WEEKLY_PRACTICE_TARGET} days this week`}><span className="weekly-quest-label">This week · practice on {WEEKLY_PRACTICE_TARGET} days</span><span className="weekly-quest-dots" aria-hidden="true">{Array.from({ length: WEEKLY_PRACTICE_TARGET }, (_, i) => <span key={i} className={i < weekDays ? 'on' : ''}/>)}</span></div></div>
            <StatBadges xp={progress.xp} completed={progress.completed.length} streak={streak}/>
            <section className="journey-section"><div className="section-heading"><h2>Your learning path</h2><div className="journey-actions"><button type="button" className="text-button" onClick={() => setHomeList(v => !v)}>{homeList ? 'Path view' : 'List view'}</button><button className="text-button" onClick={() => go('Learn')}>Explore all levels <ArrowRight size={16}/></button></div></div><div className="unit-banner"><span className="unit-icon"><Leaf size={25}/></span><div><span className="eyebrow">STAGE 1 · BEGINNER</span><h3>A new way to connect</h3><p>Start with the foundations. Build something meaningful.</p></div><span className="unit-progress">{done ? 1 : 0}/5 <span>levels</span></span></div><div className={homeList ? 'mini-list' : 'mini-path'}>{levels.slice(0, 5).map((l, i) => <div className={`mini-stop stop-${i} ${i === 0 ? 'current' : ''}`} key={l.id}><button className={`level-node ${i === 0 ? 'ready' : 'practice'}`} onClick={() => i === 0 ? start() : (setStage(0), go('Learn'), setRequestedLesson(l.id))} aria-label={`Level ${l.id}: ${l.title}${i > 0 ? ', open for practice' : ''}`}>{i === 0 ? done ? <Check size={26}/> : <Star size={28} fill="currentColor"/> : i === 4 ? <Trophy size={24}/> : <Play size={21}/>}</button><div><span>{i === 0 ? done ? 'Completed!' : 'Start here' : i === 4 ? 'Checkpoint' : `Level ${l.id}`}</span>{homeList ? <small> · {l.title}{i > 0 ? ' (practice)' : ''}</small> : i === 0 && <small>Welcome to FSL</small>}</div></div>)}</div><div className="path-caption"><ShieldCheck size={15}/> Open lessons to explore their videos and context pictures.</div></section>
            <StageJourney maya={<Sprout small mood="happy"/>} done={done} onStart={start} onLearn={(nextStage = 0) => { setStage(nextStage); go('Learn'); }}/>
            <TopicTicker/>
            <div className="section-heading"><h2>A little more to explore</h2><span className="muted-small">Find your own rhythm</span></div><div className="explore-grid"><button className="explore-card lavender" onClick={() => go('Dictionary')}><span className="explore-icon"><BookOpen size={25}/></span><div><h3>A world of signs</h3><p>Make room for new words.</p><span>Explore the dictionary <ArrowRight size={14}/></span></div><span className="card-spark">✧</span></button><button className="explore-card peach" onClick={() => go('Family')}><span className="explore-icon"><Users size={26}/></span><div><h3>People, connected</h3><p>Start with the ones closest to you.</p><span>Meet the family explorer <ArrowRight size={14}/></span></div></button></div>
            <WordMatch soundOn={soundOn}/>
          </>}
          {page === 'Learn' && <><PageHeading eyebrow="ONE SMALL STEP AT A TIME" title="Your learning journey." text="Five stages. One hundred steps toward connection."/><figure className="page-banner" aria-hidden="true"><img src="/visual/bg/learn.webp" alt="" width={1600} height={893} loading="lazy" decoding="async"/></figure><CurriculumExplorer progress={progress} onStart={start} onDictionary={() => go('Dictionary')} stage={stage} onStageChange={setStage} initialLessonId={requestedLesson}/></>}
          {page === 'Review' && <><PageHeading eyebrow="MAKE IT STICK" title="A little practice goes a long way." text="Return to what you’ve learned, whenever you need it."/><figure className="page-banner" aria-hidden="true"><img src="/visual/bg/review.webp" alt="" width={1600} height={893} loading="lazy" decoding="async"/></figure><section className="empty-state"><span className="large-icon mint"><RotateCcw size={35}/></span><h2>{done ? 'Keep the foundations fresh' : 'Your practice space is taking root'}</h2><p>{done ? `Your orientation review is scheduled for ${progress.reviewAt}. You can revisit it any time. Recognition and signing review will arrive with published sign lessons.` : 'Complete your first lesson to begin. As you learn, this space will bring earlier material back for practice.'}</p><button className="button green-button" onClick={start}>{done ? (reviewDue ? 'Review now · due today' : 'Review orientation') : 'Start your first lesson'}<ArrowRight size={18}/></button></section><section className="settings-card"><h2>How Kamayo distinguishes learning evidence</h2><div className="evidence-list">{(['viewed', 'comprehension_result', 'retrieval_result', 'self_practice', 'educator_assessment'] as const).map(key => <div className="evidence-row" key={key}><strong>{EVIDENCE_LABELS[key].title}</strong><p>{EVIDENCE_LABELS[key].summary}</p></div>)}</div></section><div className="info-card"><Sparkles/><div><h3>Practice, without the pressure</h3><p>Mistakes lead to explanations and another try. Your completed levels stay completed, even when a review is due.</p></div></div></>}
          {page === 'Dictionary' && <><PageHeading eyebrow="A WORLD OF EXPRESSION" title="Your sign dictionary." text="Explore phrases, videos, reference images and the materials behind your learning path."/><figure className="page-banner" aria-hidden="true"><img src="/visual/bg/dictionary.webp" alt="" width={1600} height={893} loading="lazy" decoding="async"/></figure><SignDictionary/></>}
          {page === 'Family' && <><PageHeading eyebrow="PEOPLE, CONNECTED" title="Every family has a story." text="Explore relationships, then learn their signs when reviewed lessons arrive."/><figure className="page-banner" aria-hidden="true"><img src="/visual/bg/family.webp" alt="" width={1600} height={893} loading="lazy" decoding="async"/></figure><FamilyExplorer/><div className="info-card"><Heart/><p>Families come in many forms. This is a relationship reference; no personal names or family records are collected.</p></div></>}
          {page === 'Profile' && <>{!account.session && !DEMO_MODE && <div className="info-card ka-cta"><div><h3>Keep your progress on every device</h3><p>Create a free account or sign in. Your guest progress on this device stays as it is.</p></div><button className="button green-button" onClick={() => { try { localStorage.removeItem('kamayo-guest'); } catch { /* ignore */ } setGuest(false); }}>Sign in or create an account</button></div>}{(account.session || !backend) && <AccountPanel/>}<PageHeading eyebrow="YOUR OWN PACE. YOUR OWN PATH." title="Look how you’re growing." text="Small steps count. Make your learning space work for you."/><section className="profile-card"><span className="avatar big">K</span><div><h2>A new connection maker</h2><p>{done ? 'Your journey has begun' : 'Every journey starts somewhere'}</p><span className="label">{DEMO_MODE ? 'DEMO MODE · GUEST ON THIS DEVICE' : 'LOCAL PREVIEW · NO ACCOUNT CONNECTED'}</span></div></section><div className="metric-grid"><div><img className="token" src="/visual/ui/gem.webp" alt="" width={44} height={44}/><strong>{progress.xp}</strong><span>Total XP</span></div><div><img className="token" src="/visual/ui/check-leaf.webp" alt="" width={44} height={44}/><strong>{progress.completed.length}/100</strong><span>Levels completed</span></div><div><img className="token" src="/visual/ui/flame.webp" alt="" width={44} height={44}/><strong>Beginner</strong><span>Current stage</span></div></div><section className="settings-card"><h2>Make it yours</h2><div className="setting-row"><div><h3>Daily goal</h3><p>A gentle target for everyday practice.</p></div><select aria-label="Daily XP goal" value={progress.goal} onChange={async e => { const goal = Number(e.target.value); if (account.session && backend) { const { error } = await backend.from('learner_preferences').upsert({ user_id: account.session.user.id, daily_goal: goal }); if (error) { setNotice('Could not save your daily goal. Please try again.'); return; } } setProgress(p => ({ ...p, goal })); }}>{[10, 20, 30].map(n => <option key={n} value={n}>{n} XP / day</option>)}</select></div><div className="setting-row"><div><h3>Evening mode</h3><p>A softer palette for your screen.</p></div><button className={`toggle ${dark ? 'on' : ''}`} role="switch" aria-checked={dark} aria-label="Evening mode" onClick={() => setDark(!dark)}><span/></button></div><div className="setting-row"><div><h3>Sound effects</h3><p>Taps, chimes and EEVEE’s reactions while you practice.</p></div><button className={`toggle ${soundOn ? 'on' : ''}`} role="switch" aria-checked={soundOn} aria-label="Sound effects" onClick={toggleSound}><span/></button></div><div className="setting-row"><div><h3>Background music</h3><p>A quiet track that gets softer during lessons.</p></div><button className={`toggle ${musicOn ? 'on' : ''}`} role="switch" aria-checked={musicOn} aria-label="Background music" onClick={toggleMusic}><span/></button></div><div className="setting-row"><div><h3>Calm motion</h3><p>Turns off page slides, EEVEE’s bounces and confetti.</p></div><button className={`toggle ${calm ? 'on' : ''}`} role="switch" aria-checked={calm} aria-label="Calm motion" onClick={toggleCalm}><span/></button></div><div className="setting-row"><div><h3>Progress storage</h3><p>{account.session ? 'Account results are verified and stored on the server. Local preview progress stays separate.' : (DEMO_MODE ? 'Demo mode: progress is saved only in this browser, and accounts are off. Use Reset demo to clear it.' : 'Preview progress is saved only in this browser. Sign in after Supabase is configured to sync progress.')}</p></div><ShieldCheck className="green"/></div></section><section className="badge-card"><Trophy size={30}/><div><h3>{done ? 'First step, taken!' : 'Your first milestone awaits'}</h3><p>{done ? 'You completed the FSL orientation. Keep that curiosity growing.' : 'Finish the orientation to earn your first learning milestone.'}</p></div></section></>}
        </div>
        <aside className="right-rail"><section className="daily-card"><div className="section-heading"><h3>Your daily intention</h3><Target size={18}/></div><p>A small moment for learning.</p><div className="daily-ring" style={{ '--daily': `${daily}%` } as React.CSSProperties}><span><Zap size={24}/><strong>{todayXp}<small> / {progress.goal} XP</small></strong><small>{daily === 100 ? 'Goal reached!' : 'You’ve got this'}</small></span></div><button className="text-button" onClick={() => go('Profile')}>Adjust your goal <ChevronRight size={14}/></button></section><section className="companion-card"><Sprout small/><h3>Hey, I’m EEVEE!</h3><p>We don’t have to get it perfect.<br/>We just have to start.</p><span className="maya-signature">Your little learning companion</span></section><section className="journey-facts"><span className="eyebrow">BUILT AROUND YOU</span><div><span className="fact-icon"><Video size={17}/></span><p>See it. Try it. Remember it.<small>Learn through visual experiences.</small></p></div><div><span className="fact-icon"><Heart size={17}/></span><p>Progress over perfection.<small>No lives lost. No pressure.</small></p></div><div><span className="fact-icon"><ShieldCheck size={17}/></span><p>Rooted in the Deaf community.<small>Sign content requires FSL review.</small></p></div></section><footer className="rail-footer">MADE FOR MEANINGFUL CONNECTIONS<br/><span>Kamayo · Filipino Sign Language</span></footer></aside>
        </div><footer className="mobile-footer">Small signs. Big connections. <Leaf size={13}/></footer>
      </main>
    </div>
    <nav className="bottom-nav" aria-label="Mobile navigation">{nav.filter(n => n.name !== 'Family').map(({ name, icon: Icon }) => <button key={name} className={page === name ? 'active' : ''} onClick={() => go(name)} aria-current={page === name ? 'page' : undefined}><Icon size={22}/><span>{name}</span></button>)}</nav>
    {onboarding && <Modal onClose={() => setOnboarding(false)} title="Make a little room for learning"><Sprout small mood="calm"/><p>Choose a daily intention. You can change it any time.</p><div className="goal-options">{[10, 20, 30].map((n, i) => <button key={n} className={progress.goal === n ? 'selected' : ''} onClick={() => { setProgress({ ...progress, goal: n }); playCue('select', soundOn); }}><span>{['A gentle start', 'A steady rhythm', 'A little extra'][i]}</span><strong>{n} XP / day</strong>{progress.goal === n && <Check size={19}/>}</button>)}</div><p className="muted-small">This preview saves progress in your browser. No account or camera is needed.</p><button className="button green-button full" onClick={() => { setProgress(p => ({ ...p, onboarding: true })); setOnboarding(false); setLesson(true); playCue('select', soundOn); }}>Let’s begin <ArrowRight size={18}/></button></Modal>}
    {lesson && <Lesson soundOn={soundOn} review={reviewDue} onClose={() => setLesson(false)} completed={done} onComplete={async result => { if (account.session) { const p = await account.refresh(); if (p) setProgress(p); } else setProgress(p => p.completed.includes(1) ? (p.reviewAt && p.reviewAt <= kamayoToday() ? completeReview(p, kamayoToday(), !result?.missed) : p) : completeOrientation(p)); }}/>}
  </div>;
}
function PageHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) { return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1 className="kamayo-title-enter">{title}</h1><p>{text}</p></div></div>; }
function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const previous = document.activeElement as HTMLElement; dialog.current?.showModal(); const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = prevOverflow; previous?.focus(); }; }, []);
  return <dialog ref={dialog} onCancel={e => { e.preventDefault(); onClose(); }} className="modal" aria-labelledby="modal-title"><button className="modal-close icon-button" onClick={onClose} aria-label="Close dialog"><X/></button><h2 id="modal-title">{title}</h2>{children}</dialog>;
}
function Lesson({ onClose, onComplete, completed, soundOn, review = false }: { onClose: () => void; onComplete: (result?: { missed: number }) => Promise<void>; completed: boolean; soundOn: boolean; review?: boolean }) {
  const [wasAlreadyDone] = useState(completed);
  const account = useAccount();
  // A due review (guest preview) asks before it explains, and a missed question comes back once at the end.
  const [reviewing] = useState(review && !account.session);
  const [session, setSession] = useState(() => startReview(questions.length));
  const [attempt, setAttempt] = useState<string | null>(null);
  const [busy, setBusy] = useState(Boolean(account.session));
  const [error, setError] = useState('');
  const [serverCorrect, setServerCorrect] = useState<boolean | null>(null);
  useEffect(() => {
    if (!account.session || !backend) return;
    let alive = true;
    backend.rpc('begin_orientation', { p_level: 1 }).then(async ({ data, error }) => {
      if (!alive) return;
      if (error) { setError(error.message); setBusy(false); return; }
      setAttempt(data);
      const saved = await backend!.from('learning_attempts').select('next_question,completed_at').eq('id', data).single();
      if (!alive) return;
      if (saved.error) setError('Could not resume this attempt. Close the lesson and try again.');
      else if (!saved.data.completed_at) setStep(saved.data.next_question);
      setBusy(false);
    });
    return () => { alive = false; };
  }, [account.session?.user.id]);
  const [step, setStep] = useState(0); const [selected, setSelected] = useState<number | null>(null); const [checked, setChecked] = useState(false); const [finished, setFinished] = useState(false); const [hint, setHint] = useState(false);
  // Each new step opens at its top, so the demonstration stage (signer first) is what the learner sees, not the previous step's buttons.
  useEffect(() => { const m = document.querySelector('dialog.modal'); if (m) m.scrollTop = 0; }, [step, finished]);
  const current = reviewing ? (session.queue[0] ?? 0) : step;
  const q = questions[current]; const correct = serverCorrect ?? selected === q.answer;
  const [resumed, setResumed] = useState(false);
  useEffect(() => { if (account.session) return; try { const v = Number(sessionStorage.getItem('kamayo-orientation-step')); if (v > 0 && v < questions.length) { setStep(v); setResumed(true); } } catch { /* Storage is optional. */ } }, []);
  const checkAnswer = async () => {
    setError('');
    if (account.session) {
      if (!attempt || !backend) { setError('Could not start this attempt. Close the lesson and try again.'); return; }
      setBusy(true);
      try { const { data, error } = await backend.rpc('answer_orientation', { p_attempt: attempt, p_question: step, p_option: selected }); if (error) throw error; setServerCorrect(data.correct); setChecked(true); playCue(data.correct ? 'correct' : 'retry', soundOn); } catch (e) { setError(e instanceof Error ? e.message : 'Could not check the answer. Try again.'); } finally { setBusy(false); }
    } else {
      const ok = selected === q.answer;
      setChecked(true);
      playCue(ok ? 'correct' : 'retry', soundOn);
    }
  };
  const nextReview = async (wasCorrect: boolean) => {
    const after = advanceReview(session, wasCorrect);
    if (!after.queue.length) {
      setBusy(true); setError('');
      try { await onComplete({ missed: after.missed.length }); setSession(after); setFinished(true); playCue('complete', soundOn); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save this review. Try again.'); } finally { setBusy(false); }
      return;
    }
    setSession(after); setSelected(null); setChecked(false); setHint(false); setServerCorrect(null);
  };
  const next = async () => {
    if (reviewing) return nextReview(true);
    if (step === questions.length - 1) {
      setBusy(true); setError('');
      try { await onComplete(); setFinished(true); playCue('complete', soundOn); if (!account.session) sessionStorage.removeItem('kamayo-orientation-step'); } catch (e) { setError(e instanceof Error ? e.message : 'Could not confirm completion. Try again.'); } finally { setBusy(false); }
    } else {
      setStep(s => s + 1); setSelected(null); setChecked(false); setHint(false); setServerCorrect(null);
      if (!account.session) try { sessionStorage.setItem('kamayo-orientation-step', String(step + 1)); } catch { /* Optional. */ }
    }
  };
  return <Modal onClose={onClose} title={finished ? (reviewing ? 'Fresh again.' : 'Your first connection starts here.') : (reviewing ? 'Quick review' : 'Welcome to FSL')}>{finished ? <div className="lesson-finish"><MayaReaction mood="complete" size="big" variant={reviewing ? 1 : 0}/><span className="label">{reviewing ? 'REVIEW DONE' : 'FIRST STEP, TAKEN'}</span><p>{reviewing ? (session.missed.length ? `You recalled ${questions.length - session.missed.length} of ${questions.length} on the first try. The one that slipped comes back tomorrow.` : `You recalled all ${questions.length} without the walkthrough. The next review will wait a little longer.`) : 'You’ve explored the foundations of learning FSL. Explore the next lessons with the available videos and context images.'}</p><div className="earned"><Zap/> {reviewing ? 'Practice day counted · no XP for reviews' : wasAlreadyDone ? 'Orientation revisited · no duplicate XP' : <><span className="xp-pop">+<CountUp to={20}/> XP</span> · Orientation complete</>}</div><button className="button green-button full" onClick={onClose}>Back to my journey <ArrowRight size={18}/></button></div> : <><div className="lesson-meta"><span>{reviewing ? `REVIEW · ${session.queue.length} LEFT` : `ORIENTATION · ${step + 1} OF ${questions.length}`}</span><span>{reviewing ? 'Answer first. Then we explain.' : 'No lives. Just learning.'}</span></div><div className="progress-track"><span style={{ width: `${(reviewing ? (questions.length + session.missed.length - session.queue.length + (checked ? 1 : 0)) / (questions.length + session.missed.length) : (step + (checked && correct ? 1 : 0)) / questions.length) * 100}%` }}/></div>{resumed && <p className="muted-small">Welcome back. We kept your place.</p>}<LessonMaterials concepts={['hello', 'friend']} mediaIds={['hello', 'hi', 'thank-you']}/>{(!reviewing || checked) && <div className="lesson-teach"><span className="lesson-illustration">{current === 0 ? <Hand size={42}/> : current === 1 ? <Video size={42}/> : <Leaf size={42}/>}</span><h3>{q.title}</h3><p>{q.text}</p></div>}<h3 className="question-title">{q.prompt}</h3><div className="answer-options">{q.options.map((option, i) => <button key={option} className={`${selected === i ? 'selected' : ''} ${checked && selected === i ? correct ? 'correct' : 'incorrect' : ''}`} disabled={checked || busy} aria-pressed={selected === i} onClick={() => { setSelected(i); playCue('select', soundOn); }}><span className="answer-letter">{String.fromCharCode(65 + i)}</span>{option}{checked && i === selected && correct && <Check size={19}/>}</button>)}</div><button className="text-button hint-button" onClick={() => setHint(!hint)} aria-expanded={hint}><CircleHelp size={15}/>{hint ? 'Hide hint' : 'A little hint'}</button>{hint && <p className="hint">{q.hint}</p>}{checked && <div className={`answer-feedback with-maya ${correct ? 'success' : 'retry'}`} role="status"><MayaReaction key={`${current}-${session.missed.length}-${correct}`} mood={correct ? 'correct' : 'retry'} variant={current}/><div><strong>{correct ? 'You’ve got it!' : 'Let’s look again.'}</strong><p>{q.explanation}</p></div></div>}<div aria-live="polite">{busy && <p className="muted-small">Connecting to your learning space…</p>}{error && <p className="account-error" role="alert">{error}</p>}</div><div className="lesson-actions"><span>Take your time. This is your pace.</span>{!checked ? <button className="button green-button" disabled={selected === null || busy || Boolean(account.session && !attempt)} onClick={checkAnswer}>Check answer <Check size={17}/></button> : correct ? <button className="button green-button" disabled={busy} onClick={next}>{reviewing ? (advanceReview(session, true).queue.length ? 'Next' : 'Finish review') : step === questions.length - 1 ? 'Finish orientation' : 'Continue'}<ArrowRight size={17}/></button> : reviewing ? <button className="button green-button" disabled={busy} onClick={() => nextReview(false)}>{session.missed.includes(current) ? 'Moving on' : 'Got it · ask me again later'}<ArrowRight size={17}/></button> : <button className="button green-button" onClick={() => { setChecked(false); setSelected(null); setServerCorrect(null); }}>Try again <RotateCcw size={17}/></button>}</div></>}</Modal>;
}
function FamilyExplorer() {
  const [relation, setRelation] = useState('You'); const [asList, setAsList] = useState(false);
  const groups = [['Grandparent', 'Grandparent'], ['Parent', 'Parent'], ['Sibling', 'You', 'Sibling']];
  return <section className="family-card"><div className="section-heading"><h2>A family, at a glance</h2><button className="text-button" onClick={() => setAsList(!asList)}>{asList ? 'Tree view' : 'List view'}</button></div><div className={asList ? 'family-list' : 'family-tree'}>{groups.map((group, g) => <div className="family-generation" key={g}>{group.map((r, i) => <button key={`${r}-${i}`} className={`relative ${relation === r ? 'selected' : ''}`} onClick={() => setRelation(r)}><span className="relative-icon"><Users size={25}/></span>{r}</button>)}</div>)}</div><div className="relation-detail"><strong>{relation}</strong><p>{relation === 'You' ? 'The starting point for exploring this sample family.' : `A ${relation.toLowerCase()} relationship in this sample family. FSL demonstrations will appear here after educator review.`}</p><span className="label">RELATIONSHIP REFERENCE · SIGN VIDEO UPCOMING</span></div></section>;
}
export function KamayoRoot() {
  return (
    <AccountProvider>
      <App />
    </AccountProvider>
  );
}
export default KamayoRoot;
