import { useMemo, useState } from 'react';
import { History, RotateCw } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/Card';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import { etiquetaMetodo } from '../lib/hydrology';
import type { SimulationRecord } from '../types';
import { EstimatedModelBadge } from './SimulationNotice';

interface SimulationHistoryTableProps {
  simulations: SimulationRecord[];
  activeSimulationId: string | null;
  activeParcelId: string | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelectSimulation: (simulation: SimulationRecord) => void;
}

export function SimulationHistoryTable({
  simulations,
  activeSimulationId,
  activeParcelId,
  isLoading,
  isError,
  onRetry,
  onSelectSimulation,
}: SimulationHistoryTableProps) {
  const [filterScope, setFilterScope] = useState<'all' | 'activeParcel'>('all');

  const visibleSimulations = useMemo(() => {
    if (filterScope === 'activeParcel' && activeParcelId) {
      return simulations.filter((sim) => sim.parcelaId === activeParcelId);
    }
    return simulations;
  }, [simulations, filterScope, activeParcelId]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 text-hydro" aria-hidden="true" />
              Historial de simulaciones
            </CardTitle>
            <CardDescription className="mt-0.5">
              Haz clic en cualquier fila para recargar sus parámetros y visualizar sus resultados
              hidrológicos.
            </CardDescription>
          </div>

          <div
            role="group"
            aria-label="Filtrar historial de simulaciones"
            className="inline-flex rounded border border-border-interactive bg-surface-subtle p-0.5"
          >
            <button
              type="button"
              aria-pressed={filterScope === 'all'}
              onClick={() => setFilterScope('all')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                filterScope === 'all'
                  ? 'bg-brand-secondary text-white'
                  : 'text-ink-secondary hover:text-ink-primary',
              )}
            >
              Todas ({simulations.length})
            </button>
            <button
              type="button"
              aria-pressed={filterScope === 'activeParcel'}
              disabled={!activeParcelId}
              onClick={() => setFilterScope('activeParcel')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50',
                filterScope === 'activeParcel'
                  ? 'bg-brand-secondary text-white'
                  : 'text-ink-secondary hover:text-ink-primary',
              )}
            >
              Parcela activa
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4">
            <LoadingSkeleton rows={5} />
          </div>
        ) : isError ? (
          <div className="p-4">
            <ErrorState
              title="No se pudo cargar el historial de simulaciones"
              description="Ocurrió un problema al consultar las simulaciones previas."
              onRetry={onRetry}
            />
          </div>
        ) : visibleSimulations.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sin simulaciones en esta vista"
              description={
                filterScope === 'activeParcel'
                  ? 'Aún no hay simulaciones guardadas para la parcela activa. Cambia el filtro a «Todas» o ejecuta una nueva simulación.'
                  : 'Todavía no se han registrado simulaciones hidrológicas.'
              }
              action={
                filterScope === 'activeParcel' ? (
                  <Button variant="outline" size="sm" onClick={() => setFilterScope('all')}>
                    Ver todas las parcelas
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border-light bg-surface-subtle text-xs font-bold text-ink-secondary">
                  <th className="px-4 py-3 text-left">Fecha</th>
                  <th className="px-4 py-3 text-left">Parcela</th>
                  <th className="px-4 py-3 text-left">Método</th>
                  <th className="px-4 py-3 text-left">Parámetros</th>
                  <th className="px-4 py-3 text-right">Q (mm)</th>
                  <th className="px-4 py-3 text-right">Volumen (m³)</th>
                  <th className="px-4 py-3 text-right">Qp (m³/s)</th>
                  <th className="px-4 py-3 text-left">Procedencia</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light">
                {visibleSimulations.map((sim) => {
                  const isSelected = sim.id === activeSimulationId;
                  return (
                    <tr
                      key={sim.id}
                      onClick={() => onSelectSimulation(sim)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSimulation(sim);
                        }
                      }}
                      tabIndex={0}
                      aria-selected={isSelected}
                      className={cn(
                        'cursor-pointer transition-colors focus-visible:bg-hydro-tint/70',
                        isSelected
                          ? 'bg-hydro-tint/70 hover:bg-hydro-tint'
                          : 'hover:bg-surface-subtle/70',
                      )}
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                        <div className="font-semibold text-ink-primary">
                          {formatDateTime(sim.fecha)}
                        </div>
                        <div className="mt-0.5 text-[11px]">{sim.usuario}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold leading-tight text-ink-primary">
                          {sim.parcelaNombre}
                        </div>
                        <div className="mt-0.5 text-xs text-ink-secondary">
                          {formatNumber(sim.parametros.area_ha, 2)} ha
                          {sim.parcelaMunicipio ? ` · ${sim.parcelaMunicipio}` : ''}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant={sim.parametros.metodo === 'SCS-CN' ? 'hydro' : 'neutral'}>
                          {etiquetaMetodo(sim.parametros.metodo)}
                        </Badge>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-ink-secondary">
                        <div>
                          P={formatNumber(sim.parametros.precipitacion_mm, 1)} mm · I=
                          {formatNumber(sim.parametros.intensidad_mmh, 1)} mm/h · D=
                          {formatNumber(sim.parametros.duracion_h, 1)} h
                        </div>
                        <div className="mt-0.5">
                          CN={sim.parametros.cn} · C=
                          {formatNumber(sim.parametros.coeficienteC, 2)}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-hydro">
                        {formatNumber(sim.laminaEscurrida_mm, 2)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-primary">
                        {formatNumber(sim.volumenEscurrido_m3, 1)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-primary">
                        {formatNumber(sim.caudalPico_m3s, 3)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <EstimatedModelBadge />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant={isSelected ? 'hydro' : 'outline'}
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSimulation(sim);
                          }}
                        >
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                          {isSelected ? 'Activa' : 'Cargar'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
