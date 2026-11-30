import { GitBranch, PlusCircle, MinusCircle, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import type { CambioRutaFlujo } from '../types';

interface FlowPathChangesPanelProps {
  cambios: CambioRutaFlujo[];
  isLoading: boolean;
}

const ESTADO_CONFIG: Record<
  CambioRutaFlujo['estado'],
  { label: string; icon: React.ReactNode; variant: 'warning' | 'success' | 'hydro' }
> = {
  aparece: {
    label: 'Aparece',
    icon: <PlusCircle className="h-4 w-4 text-status-warning" />,
    variant: 'warning',
  },
  desaparece: {
    label: 'Desaparece',
    icon: <MinusCircle className="h-4 w-4 text-status-success" />,
    variant: 'success',
  },
  intensifica: {
    label: 'Se intensifica',
    icon: <TrendingUp className="h-4 w-4 text-hydro" />,
    variant: 'hydro',
  },
};

export function FlowPathChangesPanel({ cambios, isLoading }: FlowPathChangesPanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitBranch className="h-4 w-4 text-hydro" />
              Cambios en rutas de escurrimiento
            </CardTitle>
            <CardDescription className="mt-0.5">
              Rutas de flujo superficial que aparecen, desaparecen o cambian de intensidad entre
              escenarios.
            </CardDescription>
          </div>
          <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <LoadingSkeleton rows={4} />
        ) : cambios.length === 0 ? (
          <EmptyState
            title="Sin cambios detectados en la red de flujo"
            description="Selecciona al menos dos escenarios con láminas diferentes para analizar cambios en las rutas."
          />
        ) : (
          <ul className="divide-y divide-border-light rounded-md border border-border-subtle">
            {cambios.map((c) => {
              const cfg = ESTADO_CONFIG[c.estado];
              return (
                <li key={c.id} className="flex items-start gap-3 p-3.5 hover:bg-surface-subtle/50">
                  <div className="mt-0.5 shrink-0">{cfg.icon}</div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink-primary">{c.nombre}</p>
                      <Badge variant={cfg.variant} className="text-[11px]">
                        {cfg.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Sector: <span className="font-semibold text-ink-primary">{c.sector}</span> ·
                      Longitud estimada: <span className="font-semibold">{c.longitud_m} m</span> ·{' '}
                      {c.escenarioBase} → {c.escenarioComparado}
                    </p>
                    <p className="text-xs leading-relaxed text-ink-secondary">{c.detalle}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
