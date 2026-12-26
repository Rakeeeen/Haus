import type { DeviceFacts } from '@/domain/performance';

/** The graphics renderer's name, from a WebGL context made only to be asked and then let go. */
function graphicsName(): string | null {
  // No WebGL at all in this environment (a test): nothing can be said about it.
  if (typeof window.WebGLRenderingContext === 'undefined') return null;
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return 'none';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : null;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return null;
  }
}

/** What this browser says about the device it is on. None of it leaves the device. */
export function readDeviceFacts(): DeviceFacts {
  const { hardwareConcurrency, deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  return { graphics: graphicsName(), cores: hardwareConcurrency || null, memoryGb: deviceMemory ?? null };
}
