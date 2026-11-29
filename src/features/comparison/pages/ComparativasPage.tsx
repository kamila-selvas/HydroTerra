import { BarChart3, TrendingDown } from 'lucide-react'
import { useState } from 'react'
import { useEscenarios, useComparativa } from '../hooks/useComparison'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { formatNumber } from '@/shared/lib/utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

const COLORS = ['#1d4ed8', '#16a34a', '#d97706', '#dc2626', '#7c3aed']

export function ComparativasPage() {
  const { data: escenarios, isLoading: loadingEsc, isError: errorEsc, refetch } = useEscenarios()
  const [seleccionados, setSeleccionados] = useState<string[]>(['esc-001', 'esc-002'])

  const toggle = (id: string) =>
    setSeleccionados((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    )

  const { data: comparativa, isLoading: loadingComp } = useComparativa(seleccionados)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Comparativas de Escenarios
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Contraste de escurrimiento entre escenarios · RF-09
        </p>
      </div>

      {/* Selector de escenarios */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Escenarios disponibles</CardTitle>
          <CardDescription>Selecciona entre 2 y 5 escenarios para comparar</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingEsc ? (
            <div className="flex gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-56 rounded-lg" />
              ))}
            </div>
          ) : errorEsc ? (
            <ErrorState retry={() => refetch()} />
          ) : (
            <div className="flex flex-wrap gap-3">
              {escenarios?.map((esc, idx) => {
                const sel = seleccionados.includes(esc.id)
                return (
                  <button
                    key={esc.id}
                    onClick={() => toggle(esc.id)}
                    className={`
                      text-left rounded-lg border-2 p-3 w-56 transition-colors
                      ${sel ? 'border-primary-700 bg-primary-50 dark:bg-primary-900/10' : 'border-border hover:border-muted-foreground'}
                    `}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      />
                      <Badge variant={esc.fuente === 'medido' ? 'medido' : 'estimado'}>
                        {esc.fuente === 'medido' ? 'Medido' : 'Estimado por modelo'}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium leading-tight">{esc.nombre}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">CN {esc.parametros.cn} · {esc.parametros.area_ha} ha</p>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gráfica comparativa */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" /> Escurrimiento mensual (mm)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingComp ? (
            <Skeleton className="h-64 w-full" />
          ) : !comparativa?.length ? (
            <EmptyState
              title="Selecciona al menos un escenario"
              description="Activa los escenarios arriba para ver la comparativa."
              icon={<TrendingDown className="h-8 w-8 opacity-40" />}
            />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={comparativa} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
                <YAxis unit=" mm" tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v: number) => [`${formatNumber(v, 1)} mm`]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {escenarios
                  ?.filter((e) => seleccionados.includes(e.id))
                  .map((esc, idx) => (
                    <Bar
                      key={esc.id}
                      dataKey={`escenarios[${comparativa[0]?.escenarios.findIndex((s) => s.escenarioId === esc.id)}].escurrimiento_mm`}
                      name={esc.nombre}
                      fill={COLORS[idx % COLORS.length]}
                      radius={[3, 3, 0, 0]}
                    />
                  ))}
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Tabla resumen */}
      {comparativa && comparativa.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Tabla resumen anual</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Periodo</th>
                    {escenarios
                      ?.filter((e) => seleccionados.includes(e.id))
                      .map((esc) => (
                        <th key={esc.id} className="text-right px-4 py-3 font-medium text-muted-foreground">
                          {esc.nombre}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {comparativa.map((row) => (
                    <tr key={row.periodo} className="hover:bg-muted/30">
                      <td className="px-4 py-2.5 font-medium">{row.periodo}</td>
                      {row.escenarios.map((e) => (
                        <td key={e.escenarioId} className="px-4 py-2.5 text-right">
                          {formatNumber(e.escurrimiento_mm, 1)} mm
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
