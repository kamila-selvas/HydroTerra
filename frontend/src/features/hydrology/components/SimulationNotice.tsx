import { HelpCircle, Info, Lock } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { ROLE_DEFINITIONS, type UserRole } from '@/shared/types/domain.types';

export function EstimatedModelBadge({ className }: { className?: string }) {
  return (
    <Badge
      variant="warning"
      className={className}
      title="Valor calculado mediante modelo hidrológico (no corresponde a aforo directo en campo)"
    >
      <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Estimado por modelo{ENV_CONFIG.useMocks ? ' (demo)' : ''}
    </Badge>
  );
}

export function SimulationDisclaimerBanner() {
  return (
    <div
      role="note"
      className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-[#D97706] bg-status-warning-bg px-4 py-3 text-xs text-status-warning sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          Los resultados son estimaciones; su precisión depende del DEM, la lluvia, el suelo y la
          cobertura.
        </p>
      </div>
      <EstimatedModelBadge className="shrink-0" />
    </div>
  );
}

export function HydrologyReadOnlyNotice({ role }: { role: UserRole }) {
  const roleLabel = ROLE_DEFINITIONS[role]?.label ?? role;
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-md border border-[#D97706] bg-status-warning-bg px-4 py-3 text-sm text-status-warning"
    >
      <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-bold">Modo solo lectura ({roleLabel})</p>
        <p className="mt-0.5 text-xs leading-relaxed">
          Puedes consultar los resultados y recargar ejecuciones del historial, pero solo los
          perfiles <strong>Administrador</strong> o <strong>Analista hidrológico</strong> pueden
          ejecutar nuevas simulaciones.
        </p>
      </div>
    </div>
  );
}
