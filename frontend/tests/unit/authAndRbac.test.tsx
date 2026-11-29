import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ForbiddenPage } from '@/features/auth/pages/ForbiddenPage';
import { ProtectedRoute, RoleRoute } from '@/features/auth/components/RouteGuards';
import { AgronomyFormPanel } from '@/features/parcels/components/AgronomyFormPanel';
import { mockDb, resetMockDatabase } from '@/shared/services/mockDatabase';
import { useAuthStore } from '@/shared/stores/useAuthStore';

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Autenticación, RBAC y formularios agronómicos (RF-11, RF-03)', () => {
  beforeEach(() => {
    resetMockDatabase();
    useAuthStore.getState().clearSession();
  });

  it('inicia sesión con cuenta demo válida y guarda sesión solo en memoria', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Panel cargado</div>} />
      </Routes>,
      ['/login'],
    );

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Panel cargado')).toBeInTheDocument();
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe('laura.ramos@example.com');
    expect(window.localStorage?.length ?? 0).toBe(0);
  });

  it('muestra aviso cuando la sesión ha expirado', () => {
    useAuthStore.getState().markSessionExpired();
    renderWithProviders(<LoginPage />, ['/login']);
    expect(screen.getByText(/Tu sesión anterior expiró/i)).toBeInTheDocument();
  });

  it('bloquea rutas administrativas al Técnico agrícola redirigiendo a /403', () => {
    const techUser = mockDb.users.find((u) => u.role === 'agricultural_technician')!;
    useAuthStore.getState().setSession(techUser);

    renderWithProviders(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/admin/users" element={<div>Panel Admin</div>} />
          </Route>
          <Route path="/403" element={<ForbiddenPage />} />
        </Route>
      </Routes>,
      ['/admin/users'],
    );

    expect(screen.getByText(/Error 403/i)).toBeInTheDocument();
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument();
  });

  it('respeta modo solo lectura en AgronomyFormPanel cuando canEdit es false', () => {
    renderWithProviders(<AgronomyFormPanel parcel={mockDb.parcels[0]} canEdit={false} />);
    expect(screen.getByLabelText(/Tipo de suelo/i)).toBeDisabled();
    expect(screen.getByText(/Modo solo lectura/i)).toBeInTheDocument();
  });
});
