import { useAuthStore } from '@/shared/stores/useAuthStore';

export class ApiClientError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiClientError';
    this.status = status;
    this.detail = detail;
  }
}

export const ENV_CONFIG = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '',
  useMocks: (import.meta.env.VITE_USE_MOCKS as string | undefined) !== 'false',
};

/**
 * Cliente HTTP centralizado preparado para FastAPI.
 * Cuando VITE_USE_MOCKS=false, envía peticiones con credentials: 'include' (cookies HttpOnly)
 * y gestiona expiración de sesión (HTTP 401) sin persistir tokens reales en localStorage.
 */
export async function httpRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!ENV_CONFIG.apiBaseUrl) {
    throw new ApiClientError(
      503,
      'VITE_API_BASE_URL no está configurada. Activa VITE_USE_MOCKS=true para modo demostración.',
    );
  }

  const response = await fetch(`${ENV_CONFIG.apiBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401) {
    useAuthStore.getState().markSessionExpired();
    throw new ApiClientError(401, 'Tu sesión ha expirado. Inicia sesión nuevamente.');
  }

  if (!response.ok) {
    const text = await response.text();
    throw new ApiClientError(response.status, text || `Error HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
