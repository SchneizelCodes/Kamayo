/** True when this browser can draw the 3D world; otherwise Kamayo falls back to the 2D game. */
export function webglAvailable(): boolean {
  try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
