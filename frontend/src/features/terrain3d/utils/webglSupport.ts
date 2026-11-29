/**
 * Detecta soporte real de contexto WebGL en el navegador sin lanzar excepciones.
 * También permite simular ausencia de WebGL en pruebas mediante
 * `window.__HYDROTERRA_FORCE_NO_WEBGL__ = true`.
 */
declare global {
  interface Window {
    __HYDROTERRA_FORCE_NO_WEBGL__?: boolean;
  }
}

export interface WebGlSupportStatus {
  supported: boolean;
  reason?: string;
}

export function detectWebGlSupport(): WebGlSupportStatus {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, reason: 'Entorno sin DOM disponible.' };
  }

  if (window.__HYDROTERRA_FORCE_NO_WEBGL__) {
    return {
      supported: false,
      reason: 'Contexto WebGL deshabilitado por configuración de prueba o hardware.',
    };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');

    if (!gl) {
      return {
        supported: false,
        reason: 'El navegador o adaptador gráfico no ofrece contexto WebGL activo.',
      };
    }

    // Liberar el contexto de prueba inmediatamente para no consumir cupos WebGL
    const loseExt = (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context');
    loseExt?.loseContext();

    return { supported: true };
  } catch {
    return {
      supported: false,
      reason: 'No fue posible inicializar un contexto WebGL en este navegador.',
    };
  }
}
