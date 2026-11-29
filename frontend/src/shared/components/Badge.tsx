import { AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { DataProvenance } from '@/shared/types/domain.types';
import { cn } from '@/shared/utils/cn';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'error' | 'hydro';

const variantStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-subtle text-[#334155] border-border-interactive',
  success: 'bg-status-success-bg text-status-success border-[#16A34A]',
  warning: 'bg-status-warning-bg text-status-warning border-[#D97706]',
  error: 'bg-status-error-bg text-status-error border-[#DC2626]',
  hydro: 'bg-hydro-tint text-hydro border-hydro',
};

export function Badge({
  children,
  variant = 'neutral',
  className,
  title,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 text-xs font-bold leading-5',
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProvenanceBadge({
  provenance,
  isDemo = true,
  className,
}: {
  provenance: DataProvenance;
  isDemo?: boolean;
  className?: string;
}) {
  const suffix = isDemo ? ' (demo)' : '';
  if (provenance === 'measured') {
    return (
      <Badge
        variant="success"
        className={className}
        title="Dato medido en campo o levantamiento directo"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Medido{suffix}
      </Badge>
    );
  }
  if (provenance === 'estimated') {
    return (
      <Badge variant="warning" className={className} title="Resultado o valor estimado">
        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Estimado{suffix}
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" className={className} title="Procedencia desconocida o sin metadato">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Procedencia desconocida
    </Badge>
  );
}
