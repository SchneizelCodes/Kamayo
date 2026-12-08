// Kamayo demo mode (2026-12-07). On by default so public demos never collect emails or passwords:
// sign-in and account creation are switched off, and everyone learns as a guest whose progress
// stays in their own browser. Set NEXT_PUBLIC_KAMAYO_DEMO=off to turn accounts back on.
export const DEMO_MODE = (process.env.NEXT_PUBLIC_KAMAYO_DEMO ?? 'on').trim().toLowerCase() !== 'off';

/** Every key Kamayo keeps in this browser. Reset clears them so the next visitor starts fresh. */
export const DEMO_STORAGE_KEYS = ['kamayo-preview-v1', 'kamayo-guest', 'kamayo-sound-v1', 'kamayo-motion-v1', 'kamayo-music-v1', 'kamayo-game-v1', 'kamayo-track-v1'] as const;

export function resetDemoData(storage: Pick<Storage, 'removeItem'> | null = safeLocal(), session: Pick<Storage, 'removeItem'> | null = safeSession()): void {
  for (const key of DEMO_STORAGE_KEYS) {
    try { storage?.removeItem(key); } catch { /* Storage may be blocked. */ }
  }
  for (const key of ['kamayo-orientation-step', 'kamayo-intro-seen']) {
    try { session?.removeItem(key); } catch { /* Optional. */ }
  }
}

function safeLocal(): Storage | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
function safeSession(): Storage | null { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; } }

export const MOTION_STORAGE_KEY = 'kamayo-motion-v1';
export function readReducedMotion(): boolean {
  try {
    const saved = localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved) return saved === 'reduce';
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch { return false; }
}
export function writeReducedMotion(reduce: boolean): void {
  try { localStorage.setItem(MOTION_STORAGE_KEY, reduce ? 'reduce' : 'full'); } catch { /* Optional. */ }
}
