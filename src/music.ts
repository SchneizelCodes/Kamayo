// Background music (2026-12-07). One quiet looping track from Joshua's Studio library
// ("Pages Together", Gemini music generated on his account). It only starts after a tap,
// because browsers block sound until the visitor interacts, and it ducks during lessons
// so the learner can focus on the sign video.
export const MUSIC_STORAGE_KEY = 'kamayo-music-v1';
const SRC = '/sfx/music-path.mp3';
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
    if (!audio) { audio = new Audio(SRC); audio.loop = true; audio.preload = 'auto'; audio.volume = 0; }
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
