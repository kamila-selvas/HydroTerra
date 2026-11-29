import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { ROLE_DEFINITIONS } from '@/shared/types/domain.types';

export function ForbiddenPage() {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const attemptedPath = (location.state as { attemptedPath?: string } | null)?.attemptedPath;

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-surface-bg px-4 py-10">
      <div className="w-full max-w-lg rounded-md border border-border-subtle bg-surface-card p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-md border border-[#DC2626] bg-status-error-bg text-status-error">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="font-mono text-xs font-bold uppercase tracking-wider text-status-error">
          Error 403 — Acceso denegado
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-ink-primary">Permisos insuficientes</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Tu perfil actual (
          <strong className="text-ink-primary">
            {user ? ROLE_DEFINITIONS[user.role].label : 'Sin sesión'}
          </strong>
          ) no tiene autorización para acceder a{' '}
          {attemptedPath ? <code className="font-mono">{attemptedPath}</code> : 'esta sección'}.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/dashboard">
            <Button variant="primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver al panel principal
            </Button>
          </Link>
          <Link to="/parcels">
            <Button variant="outline">Abrir explorador 2D</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
