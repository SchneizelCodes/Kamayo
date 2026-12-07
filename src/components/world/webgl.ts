/**
 * True when this device can draw the 3D world well. Following the vault note "Making an animated
 * portfolio fast": WebGL starts only with hardware acceleration. A software renderer (SwiftShader,
 * llvmpipe, Microsoft Basic Render Driver) or a "major performance caveat" gets the 2D game instead.
 * Add ?webgl to the address to force the 3D world for testing.
 */
export function webglAvailable(): boolean {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('webgl')) return true;
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c.getContext('webgl', { failIfMajorPerformanceCaveat: true })) as WebGLRenderingContext | null;
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    return !/swiftshader|llvmpipe|software|basic render/.test(renderer);
  } catch { return false; }
}
