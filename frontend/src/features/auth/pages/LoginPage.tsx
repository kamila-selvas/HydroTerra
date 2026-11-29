import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, FlaskConical } from 'lucide-react';
import { BrandLogo } from '@/shared/components/BrandLogo';
import { Button } from '@/shared/components/Button';
import { FormField, Input } from '@/shared/components/FormControls';
import { authService } from '@/features/auth/services/authService';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';
import { ROLE_DEFINITIONS, type UserRole } from '@/shared/types/domain.types';

const DEMO_ACCOUNTS: { role: UserRole; email: string }[] = [
  { role: 'admin', email: ROLE_DEFINITIONS.admin.demoEmail },
  { role: 'agricultural_technician', email: ROLE_DEFINITIONS.agricultural_technician.demoEmail },
  { role: 'hydrological_analyst', email: ROLE_DEFINITIONS.hydrological_analyst.demoEmail },
  { role: 'agricultural_producer', email: ROLE_DEFINITIONS.agricultural_producer.demoEmail },
  { role: 'consultation_user', email: ROLE_DEFINITIONS.consultation_user.demoEmail },
];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const addToast = useUiStore((s) => s.addToast);

  const [email, setEmail] = useState(ROLE_DEFINITIONS.agricultural_technician.demoEmail);
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Ingresa una contraseña válida (mínimo 4 caracteres).');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await authService.login({ email, password });
      setSession(user);
      addToast(`Sesión iniciada como ${ROLE_DEFINITIONS[user.role].label}.`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar sesión.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-bg px-4 py-8">
      <div className="w-full max-w-[460px] rounded-lg border border-border-subtle bg-surface-card p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-3 h-12 w-12" />
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Hydro<span className="text-brand-secondary">Terra</span>
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Plataforma de Análisis del Escurrimiento Superficial en Terrenos Agrícolas
          </p>
        </div>

        {sessionExpired && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded border border-[#DC2626] bg-status-error-bg px-3.5 py-2.5 text-[13px] font-medium text-status-error"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tu sesión anterior expiró. Inicia sesión nuevamente para continuar.</span>
          </div>
        )}

        {ENV_CONFIG.useMocks && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded border border-[#D97706] bg-status-warning-bg px-3.5 py-2.5 text-[13px] text-status-warning"
          >
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Modo demostración local:</strong> autenticación simulada en memoria. La
              seguridad definitiva será provista por FastAPI.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField label="Correo electrónico" htmlFor="login-email" required>
            <Input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@example.com"
              hasError={Boolean(error)}
            />
          </FormField>

          <FormField label="Contraseña" htmlFor="login-password" required>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              hasError={Boolean(error)}
            />
          </FormField>

          {error && (
            <div
              role="alert"
              className="rounded border border-[#DC2626] bg-status-error-bg px-3 py-2 text-[13px] font-semibold text-status-error"
            >
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Verificando acceso...' : 'Iniciar sesión'}
          </Button>
        </form>

        {ENV_CONFIG.useMocks && (
          <div className="mt-6 border-t border-border-light pt-4">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Cuentas de demostración (clic para autocompletar)
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('demo1234');
                    setError(null);
                  }}
                  className="rounded border border-border-interactive bg-surface-bg px-2.5 py-1 text-xs font-semibold text-ink-primary hover:border-brand-forest hover:bg-brand-tint"
                >
                  {ROLE_DEFINITIONS[acc.role].label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
