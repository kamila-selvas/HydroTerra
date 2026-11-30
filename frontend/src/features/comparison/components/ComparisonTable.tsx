import { ArrowDown, ArrowUp, Table2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import { calcularDiferenciaPct, SCENARIO_COLORS } from '../lib/hydrology';
import type { EscenarioMetricas } from '../types';

interface ComparisonTableProps {
  resultados: EscenarioMetricas[];
  isLoading: boolean;
}

interface MetricRowDef {
  key: string;
  label: string;
  unit: string;
  decimals: number;
  getter: (r: EscenarioMetricas) => number;
}

const METRIC_ROWS: MetricRowDef[] = [
  { key: 'laminaEscurrida_mm', label: 'Lámina escurrida Q', unit: 'mm', decimals: 2, getter: (r) => r.laminaEscurrida_mm },
  { key: 'volumenEscurrido_m3', label: 'Volumen escurrido', unit: 'm³', decimals: 1, getter: (r) => r.volumenEscurrido_m3 },
  { key: 'volumenInfiltrado_m3', label: 'Volumen infiltrado', unit: 'm³', decimals: 1, getter: (r) => r.volumenInfiltrado_m3 },
  { key: 'caudalPico_m3s', label: 'Caudal pico Qp', unit: 'm³/s', decimals: 3, getter: (r) => r.caudalPico_m3s },
  { key: 'areaAcumulacion_ha', label: 'Área de acumulación', unit: 'ha', decimals: 2, getter: (r) => r.areaAcumulacion_ha },
  { key: 'rutasFlujo', label: 'Nº de rutas de flujo', unit: 'rutas', decimals: 0, getter: (r) => r.rutasFlujo },
];

export function ComparisonTable({ resultados, isLoading }: ComparisonTableProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Table2 className="h-4 w-4 text-hydro" />
              Tabla comparativa de escurrimiento
            </CardTitle>
            <CardDescription className="mt-0.5">
              Resaltado de valor mayor y menor por indicador, con variación porcentual respecto al
              escenario base.
            </CardDescription>
          </div>
          <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4">
            <LoadingSkeleton rows={6} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light bg-surface-subtle">
                  <th className="min-w-[200px] px-4 py-3 text-left text-xs font-bold text-ink-secondary">
                    Indicador hidrológico
                  </th>
                  {resultados.map((res, idx) => (
                    <th
                      key={res.escenario.id}
                      className="min-w-[160px] px-4 py-3 text-right font-bold text-ink-primary"
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: SCENARIO_COLORS[idx % SCENARIO_COLORS.length] }}
                        />
                        <span className="truncate">{res.escenario.nombre}</span>
                        {idx === 0 && (
                          <Badge variant="hydro" className="px-1.5 py-0 text-[10px]">
                            Base
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-normal text-ink-secondary">
                        P = {formatNumber(res.escenario.precipitacion_mm, 1)} mm ·{' '}
                        {formatNumber(res.escenario.duracion_h, 1)} h
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border-light">
                {METRIC_ROWS.map((row) => {
                  const values = resultados.map(row.getter);
                  const maxVal = Math.max(...values);
                  const minVal = Math.min(...values);
                  const allEqual = maxVal === minVal;
                  const baseVal = values[0];

                  return (
                    <tr key={row.key} className="transition-colors hover:bg-surface-subtle/50">
                      <td className="px-4 py-3 font-semibold text-ink-primary">
                        <span>{row.label}</span>
                        <span className="ml-1.5 text-xs font-normal text-ink-secondary">
                          ({row.unit})
                        </span>
                      </td>

                      {resultados.map((res, idx) => {
                        const val = values[idx];
                        const isMax = !allEqual && val === maxVal;
                        const isMin = !allEqual && val === minVal;
                        const diffPct = idx === 0 ? 0 : calcularDiferenciaPct(val, baseVal);

                        return (
                          <td
                            key={res.escenario.id}
                            className={cn(
                              'px-4 py-3 text-right align-top tabular-nums',
                              isMax && 'bg-status-warning-bg/70',
                              isMin && 'bg-status-success-bg/70',
                            )}
                          >
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="font-bold text-ink-primary">
                                {formatNumber(val, row.decimals)} {row.unit}
                              </span>
                              {isMax && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-bold text-status-warning">
                                  <ArrowUp className="h-2.5 w-2.5" />
                                  Mayor
                                </span>
                              )}
                              {isMin && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-bold text-status-success">
                                  <ArrowDown className="h-2.5 w-2.5" />
                                  Menor
                                </span>
                              )}
                            </div>

                            <p className="mt-0.5 text-[11px] text-ink-secondary">
                              {idx === 0
                                ? 'Referencia (Base)'
                                : diffPct === null
                                  ? 'N/A vs base (0)'
                                  : `${diffPct > 0 ? '+' : ''}${formatNumber(diffPct, 1)}% vs base`}
                            </p>
                          </td>
                        );
                      })}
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
