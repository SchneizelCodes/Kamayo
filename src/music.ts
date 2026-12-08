// Background music (2026-12-07, playlist 2026-12-08). The tracks come from Joshua's Studio music
// library, the same beds used in the Nox and Stickman Tales videos (scripts/build-music-playlist.py).
// Music only starts after a tap, because browsers block sound until the visitor interacts, and it
// ducks during lessons so the learner can focus on the sign video.
import playlist from './musicPlaylist.json';
export type Track = { id: string; title: string; mood: string; seconds: number; source: string; file: string };
export const TRACKS = playlist as Track[];
export const MUSIC_STORAGE_KEY = 'kamayo-music-v1';
export const TRACK_STORAGE_KEY = 'kamayo-track-v1';
export type PlayMode = 'one' | 'mood' | 'all';
let current = TRACKS[0];
let mode: PlayMode = 'one';
const listeners = new Set<(t: Track) => void>();
export function readTrack(): { track: Track; mode: PlayMode } {
  try { const v = JSON.parse(localStorage.getItem(TRACK_STORAGE_KEY) || '{}'); const t = TRACKS.find(x => x.id === v.id); if (t) current = t; if (['one', 'mood', 'all'].includes(v.mode)) mode = v.mode; } catch { /* Optional. */ }
  return { track: current, mode };
}
export function onTrackChange(fn: (t: Track) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
/** Pick a track (and how the playlist continues after it). Call from a tap so playback is allowed. */
export function playTrack(id: string, enabled: boolean, playMode: PlayMode = mode): void {
  const t = TRACKS.find(x => x.id === id); if (!t) return;
  current = t; mode = playMode;
  try { localStorage.setItem(TRACK_STORAGE_KEY, JSON.stringify({ id, mode })); } catch { /* Optional. */ }
  listeners.forEach(f => f(t));
  if (audio) { audio.pause(); audio.src = t.file; audio.loop = mode === 'one'; audio.volume = 0; }
  startMusic(enabled);
}
export function nextTrack(enabled: boolean): void {
  const pool = mode === 'mood' ? TRACKS.filter(t => t.mood === current.mood) : TRACKS;
  const i = pool.findIndex(t => t.id === current.id);
  playTrack(pool[(i + 1) % pool.length].id, enabled, mode === 'one' ? 'all' : mode);
}
export const currentTrack = () => current;
if (typeof window !== 'undefined') readTrack();
const FULL = 0.22;
const DUCKED = 0.08;

let audio: HTMLAudioElement | null = null;
let ducked = false;
let fadeFrame = 0;

export function parseMusicSetting(raw: string | null, fallback: boolean): boolean {
  return raw === null ? fallback : raw === 'on';
}
export function readMusicSetting(fallback = false): boolean {
  try { return parseMusicSetting(localStorage.getItem(MUSIC_STORAGE_KEY), fallback); } catch { return fallback; }
}
export function writeMusicSetting(on: boolean): void {
  try { localStorage.setItem(MUSIC_STORAGE_KEY, on ? 'on' : 'off'); } catch { /* Optional. */ }
}

function target() { return ducked ? DUCKED : FULL; }
function fadeTo(to: number, ms = 600, then?: () => void) {
  if (!audio) return;
  cancelAnimationFrame(fadeFrame);
  const a = audio; const from = a.volume; const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) fadeFrame = requestAnimationFrame(step); else then?.();
  };
  fadeFrame = requestAnimationFrame(step);
}

/** Start (or keep) the music. Call from a tap or click handler. */
export function startMusic(enabled: boolean): void {
  if (!enabled || typeof Audio === 'undefined') return;
  try {
    if (!audio) { audio = new Audio(current.file); audio.loop = mode === 'one'; audio.preload = 'auto'; audio.volume = 0; audio.addEventListener('ended', () => nextTrack(true)); }
    if (audio.paused) void audio.play().then(() => fadeTo(target(), 1200)).catch(() => { /* Blocked until a tap. */ });
    else fadeTo(target());
  } catch { /* Music is optional. */ }
}
export function stopMusic(): void {
  if (!audio || audio.paused) return;
  const a = audio;
  fadeTo(0, 500, () => a.pause());
}
/** Lower the music while a lesson or sign video is open. */
export function duckMusic(on: boolean): void {
  ducked = on;
  if (audio && !audio.paused) fadeTo(target());
}
