import { ApiClientError, ENV_CONFIG, httpRequest } from '@/shared/services/apiClient';
import { mockDb } from '@/shared/services/mockDatabase';
import type { UserProfile } from '@/shared/types/domain.types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<UserProfile> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 150));
      const normalized = credentials.email.trim().toLowerCase();
      const found = mockDb.users.find((u) => u.email.toLowerCase() === normalized);
      if (!found || credentials.password.trim().length < 4) {
        throw new ApiClientError(
          401,
          'Credenciales inválidas en modo demostración. Usa un correo registrado (@example.com) y una contraseña de al menos 4 caracteres.',
        );
      }
      if (found.status !== 'active') {
        throw new ApiClientError(403, 'Esta cuenta se encuentra inactiva.');
      }
      return structuredClone(found);
    }

    // Contrato pendiente de confirmación con Backend Dev 1 (Swagger/OpenAPI)
    return httpRequest<UserProfile>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  async logout(): Promise<void> {
    if (ENV_CONFIG.useMocks) {
      return;
    }
    await httpRequest<void>('/api/v1/auth/logout', { method: 'POST' });
  },
};
