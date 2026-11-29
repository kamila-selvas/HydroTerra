import { AlertTriangle, FlaskConical, Inbox } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { ENV_CONFIG } from '@/shared/services/apiClient';

export function KpiCard({
  label,
  value,
  meta,
}: {
  label: string;
  value: string | number;
  meta: string;
}) {
  return (
    <div className="rounded-md border border-border-subtle bg-surface-card px-5 py-4">
      <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">{label}</div>
      <div className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-tight text-ink-primary">
        {value}
      </div>
      <div className="mt-1.5 text-[12.5px] text-ink-secondary">{meta}</div>
    </div>
  );
}

export function DemoModeBanner({ message }: { message?: string }) {
  if (!ENV_CONFIG.useMocks) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded border border-[#D97706] bg-status-warning-bg px-3.5 py-2.5 text-[13px] text-status-warning"
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        <strong>Modo demostración (datos locales simulados):</strong>{' '}
        {message ??
          'Los registros mostrados son ficticios y no están conectados todavía a FastAPI ni PostgreSQL/PostGIS.'}
      </span>
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Cargando información"
      className="space-y-3 rounded-md border border-border-subtle bg-surface-card p-5"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-4 animate-pulse rounded bg-slate-200"
          style={{ width: `${92 - i * 10}%` }}
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-border-subtle bg-surface-card px-6 py-10 text-center">
      <Inbox className="mb-2.5 h-8 w-8 text-ink-secondary" aria-hidden="true" />
      <h3 className="text-base font-bold text-ink-primary">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'No se pudo cargar la información',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-md border border-[#DC2626] bg-status-error-bg px-6 py-8 text-center"
    >
      <AlertTriangle className="mb-2.5 h-8 w-8 text-status-error" aria-hidden="true" />
      <h3 className="text-base font-bold text-status-error">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-primary">{description}</p>
      {onRetry && (
        <Button variant="primary" size="sm" className="mt-4" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
