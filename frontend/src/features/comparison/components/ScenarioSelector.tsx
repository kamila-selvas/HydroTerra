import { Check, CloudRain, Clock, Gauge, Layers } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import { SCENARIO_COLORS } from '../lib/hydrology';
import type { EscenarioLluvia } from '../types';

interface ScenarioSelectorProps {
  escenarios: EscenarioLluvia[];
  selectedIds: string[];
  isLoading: boolean;
  onToggle: (escenario: EscenarioLluvia) => void;
}

export function ScenarioSelector({
  escenarios,
  selectedIds,
  isLoading,
  onToggle,
}: ScenarioSelectorProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-hydro" />
              Escenarios de lluvia a comparar
            </CardTitle>
            <CardDescription className="mt-0.5">
              Selecciona entre 2 y 4 escenarios. El primero seleccionado se utiliza como escenario
              base para el cálculo de diferencias %.
            </CardDescription>
          </div>
          <span className="text-xs font-semibold text-ink-secondary">
            {selectedIds.length} / 4 seleccionados
          </span>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {escenarios.map((esc) => {
              const selIdx = selectedIds.indexOf(esc.id);
              const isSelected = selIdx !== -1;
              const isBase = selIdx === 0;
              const color = isSelected
                ? SCENARIO_COLORS[selIdx % SCENARIO_COLORS.length]
                : undefined;
              const disabledMax = !isSelected && selectedIds.length >= 4;

              return (
                <button
                  key={esc.id}
                  type="button"
                  disabled={disabledMax}
                  aria-pressed={isSelected}
                  onClick={() => onToggle(esc)}
                  className={cn(
                    'flex flex-col justify-between gap-2.5 rounded-md border-2 p-3.5 text-left transition-all',
                    isSelected
                      ? 'border-hydro bg-hydro-tint shadow-sm'
                      : 'border-border-subtle bg-surface-card hover:border-hydro/60',
                    disabledMax && 'cursor-not-allowed opacity-50 hover:border-border-subtle',
                  )}
                >
                  <div className="w-full space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border"
                          style={{
                            backgroundColor: color ?? 'transparent',
                            borderColor: color ?? '#64748B',
                          }}
                        />
                        {isBase && (
                          <Badge variant="hydro" className="px-1.5 py-0 text-[10px]">
                            Base
                          </Badge>
                        )}
                      </div>
                      <ProvenanceBadge
                        provenance="estimated"
                        isDemo={ENV_CONFIG.useMocks}
                        className="shrink-0 px-1.5 py-0 text-[10px]"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-1">
                      <p className="text-sm font-bold leading-tight text-ink-primary">
                        {esc.nombre}
                      </p>
                      {isSelected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-hydro" />}
                    </div>

                    <p className="line-clamp-2 text-[11px] text-ink-secondary">{esc.descripcion}</p>
                  </div>

                  <div className="grid w-full grid-cols-3 gap-1 border-t border-border-light pt-2 text-[11px]">
                    <div className="flex items-center gap-1 font-bold text-hydro">
                      <CloudRain className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatNumber(esc.precipitacion_mm, 0)} mm</span>
                    </div>
                    <div className="flex items-center gap-1 text-ink-secondary">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatNumber(esc.duracion_h, 1)} h</span>
                    </div>
                    <div className="flex items-center gap-1 text-ink-secondary">
                      <Gauge className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatNumber(esc.intensidad_mmh, 1)} mm/h</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
