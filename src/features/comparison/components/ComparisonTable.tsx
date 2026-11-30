import { ArrowDown, ArrowUp, Table2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn, formatNumber } from '@/shared/lib/utils'
import { calcularDiferenciaPct } from '../lib/hydrology'
import { SCENARIO_COLORS } from './ScenarioSelector'
import type { EscenarioMetricas } from '../types'

interface ComparisonTableProps {
  resultados: EscenarioMetricas[]
  isLoading: boolean
}

interface MetricRowDef {
  key: string
  label: string
  unit: string
  decimals: number
  getter: (r: EscenarioMetricas) => number
}

const METRIC_ROWS: MetricRowDef[] = [
  {
    key: 'laminaEscurrida_mm',
    label: 'Lámina escurrida Q',
    unit: 'mm',
    decimals: 2,
    getter: (r) => r.laminaEscurrida_mm,
  },
  {
    key: 'volumenEscurrido_m3',
    label: 'Volumen escurrido',
    unit: 'm³',
    decimals: 1,
    getter: (r) => r.volumenEscurrido_m3,
  },
  {
    key: 'volumenInfiltrado_m3',
    label: 'Volumen infiltrado',
    unit: 'm³',
    decimals: 1,
    getter: (r) => r.volumenInfiltrado_m3,
  },
  {
    key: 'caudalPico_m3s',
    label: 'Caudal pico Qp',
    unit: 'm³/s',
    decimals: 3,
    getter: (r) => r.caudalPico_m3s,
  },
  {
    key: 'areaAcumulacion_ha',
    label: 'Área de acumulación',
    unit: 'ha',
    decimals: 2,
    getter: (r) => r.areaAcumulacion_ha,
  },
  {
    key: 'rutasFlujo',
    label: 'Nº de rutas de flujo',
    unit: 'rutas',
    decimals: 0,
    getter: (r) => r.rutasFlujo,
  },
]

export function ComparisonTable({ resultados, isLoading }: ComparisonTableProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Table2 className="h-4 w-4 text-primary" />
              Tabla comparativa de escurrimiento
            </CardTitle>
            <CardDescription className="mt-0.5">
              Resaltado de valor mayor y menor por indicador, con variación porcentual respecto al
              escenario base.
            </CardDescription>
          </div>
          <Badge variant="estimado">Estimado por modelo</Badge>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground min-w-[200px]">
                    Indicador hidrológico
                  </th>
                  {resultados.map((res, idx) => (
                    <th
                      key={res.escenario.id}
                      className="px-4 py-3 text-right font-medium text-foreground min-w-[160px]"
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: SCENARIO_COLORS[idx % SCENARIO_COLORS.length],
                          }}
                        />
                        <span className="truncate">{res.escenario.nombre}</span>
                        {idx === 0 && (
                          <Badge variant="default" className="text-[10px] px-1.5 py-0">
                            Base
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] font-normal text-muted-foreground mt-0.5">
                        P = {formatNumber(res.escenario.precipitacion_mm, 1)} mm ·{' '}
                        {formatNumber(res.escenario.duracion_h, 1)} h
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y">
                {METRIC_ROWS.map((row) => {
                  const values = resultados.map(row.getter)
                  const maxVal = Math.max(...values)
                  const minVal = Math.min(...values)
                  const allEqual = maxVal === minVal
                  const baseVal = values[0]

                  return (
                    <tr key={row.key} className="hover:bg-muted/25 transition-colors">
                      <td className="px-4 py-3 font-medium">
                        <span>{row.label}</span>
                        <span className="text-xs text-muted-foreground ml-1.5">({row.unit})</span>
                      </td>

                      {resultados.map((res, idx) => {
                        const val = values[idx]
                        const isMax = !allEqual && val === maxVal
                        const isMin = !allEqual && val === minVal
                        const diffPct = idx === 0 ? 0 : calcularDiferenciaPct(val, baseVal)

                        return (
                          <td
                            key={res.escenario.id}
                            className={cn(
                              'px-4 py-3 text-right align-top tabular-nums',
                              isMax && 'bg-amber-50/70 dark:bg-amber-950/25',
                              isMin && 'bg-emerald-50/70 dark:bg-emerald-950/20',
                            )}
                          >
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="font-semibold">
                                {formatNumber(val, row.decimals)} {row.unit}
                              </span>
                              {isMax && (
                                <span
                                  title="Valor mayor"
                                  className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
                                >
                                  <ArrowUp className="h-2.5 w-2.5" />
                                  Mayor
                                </span>
                              )}
                              {isMin && (
                                <span
                                  title="Valor menor"
                                  className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                                >
                                  <ArrowDown className="h-2.5 w-2.5" />
                                  Menor
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {idx === 0
                                ? 'Referencia (Base)'
                                : diffPct === null
                                  ? 'N/A vs base (0)'
                                  : `${diffPct > 0 ? '+' : ''}${formatNumber(diffPct, 1)}% vs base`}
                            </p>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
