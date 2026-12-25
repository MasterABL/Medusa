/**
 * Detecção SSR-safe de WebGPU para efeitos visuais Shaders (Frente 7) com fallback CSS limpo.
 */

export async function detectWebGpuSupport(): Promise<{ supported: boolean; reason: string }> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { supported: false, reason: 'ssr' };
  }
  const nav = navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown | null> } };
  if (!nav.gpu?.requestAdapter) {
    return { supported: false, reason: 'no-webgpu-api' };
  }
  try {
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter) return { supported: false, reason: 'no-adapter' };
    return { supported: true, reason: 'ok' };
  } catch {
    return { supported: false, reason: 'adapter-error' };
  }
}
