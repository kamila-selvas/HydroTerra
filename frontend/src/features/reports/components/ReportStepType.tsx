import {
  Mountain,
  TrendingUp,
  CloudRain,
  GitBranch,
  Droplets,
  ShieldAlert,
  FileStack,
  ArrowRight,
  Check,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { cn } from '@/shared/utils/cn';
import { REPORT_TYPES } from '../lib/reportCatalog';
import type { TipoReporte } from '../types';

const TYPE_ICONS: Record<TipoReporte, React.ReactNode> = {
  topografico: <Mountain className="h-5 w-5 text-brand-forest" />,
  pendientes: <TrendingUp className="h-5 w-5 text-hydro" />,
  precipitacion: <CloudRain className="h-5 w-5 text-hydro" />,
  flujo: <GitBranch className="h-5 w-5 text-brand-secondary" />,
  escurrimiento: <Droplets className="h-5 w-5 text-hydro" />,
  susceptibilidad: <ShieldAlert className="h-5 w-5 text-status-warning" />,
  completo: <FileStack className="h-5 w-5 text-brand-forest" />,
};

interface ReportStepTypeProps {
  selectedType: TipoReporte;
  onSelect: (tipo: TipoReporte) => void;
  onNext: () => void;
}

export function ReportStepType({ selectedType, onSelect, onNext }: ReportStepTypeProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Paso 1 · Selecciona el tipo de reporte técnico</CardTitle>
        <CardDescription>
          Elige un informe temático específico (RF-10.1 a RF-10.6) o el reporte integral completo.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {REPORT_TYPES.map((item) => {
            const active = selectedType === item.id;
            const isFull = item.id === 'completo';

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(item.id)}
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-md border-2 p-4 text-left transition-all',
                  isFull && 'md:col-span-2',
                  active
                    ? 'border-hydro bg-hydro-tint shadow-sm'
                    : 'border-border-subtle bg-surface-card hover:border-hydro/60',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded bg-surface-subtle p-2">
                      {TYPE_ICONS[item.id]}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-ink-primary">{item.nombre}</p>
                        <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">
                          {item.rf}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {item.descripcion}
                      </p>
                    </div>
                  </div>
                  {active && <Check className="mt-1 h-4 w-4 shrink-0 text-hydro" />}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-border-light pt-2">
                  {item.contieneDatosMedidos && (
                    <ProvenanceBadge
                      provenance="measured"
                      isDemo={ENV_CONFIG.useMocks}
                      className="px-2 py-0 text-[10px]"
                    />
                  )}
                  {item.contieneDatosEstimados && (
                    <ProvenanceBadge
                      provenance="estimated"
                      isDemo={ENV_CONFIG.useMocks}
                      className="px-2 py-0 text-[10px]"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-border-light pt-3">
          <Button variant="primary" onClick={onNext}>
            Continuar a parámetros
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
