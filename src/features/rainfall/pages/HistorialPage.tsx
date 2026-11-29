import { History, Filter } from 'lucide-react'
import { useState } from 'react'
import { useRegistros } from '../hooks/useRainfall'
import { useEstaciones } from '../hooks/useRainfall'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Select } from '@/shared/ui/select'
import { formatDate, formatNumber } from '@/shared/lib/utils'

export function HistorialPage() {
  const [estacionId, setEstacionId] = useState('')
  const { data: estaciones } = useEstaciones()
  const {
    data: registros,
    isLoading,
    isError,
    refetch,
  } = useRegistros(estacionId ? { estacionId } : undefined)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Historial de Eventos
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Registros diarios históricos de precipitación · RF-04
        </p>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select
            value={estacionId}
            onChange={(e) => setEstacionId(e.target.value)}
            className="w-56"
          >
            <option value="">Todas las estaciones</option>
            {estaciones?.map((e) => (
              <option key={e.id} value={e.id}>{e.nombre}</option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {/* Tabla historial */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" /> Registros diarios
            {registros && (
              <span className="ml-auto text-xs font-normal text-muted-foreground">
                {registros.length} registros
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : isError ? (
            <ErrorState retry={() => refetch()} />
          ) : !registros?.length ? (
            <EmptyState
              title="Sin registros en el periodo"
              description="Ajusta los filtros o importa datos históricos."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fecha</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estación</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Precip. (mm)</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">T. máx (°C)</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">T. mín (°C)</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Humedad (%)</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fuente</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {registros.slice(0, 100).map((reg) => (
                    <tr key={reg.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-2.5">{formatDate(reg.fecha)}</td>
                      <td className="px-4 py-2.5 text-muted-foreground text-xs">{reg.estacionId}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-primary-700">
                        {formatNumber(reg.precipitacion_mm, 1)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {reg.temperatura_max_c ? formatNumber(reg.temperatura_max_c, 1) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {reg.temperatura_min_c ? formatNumber(reg.temperatura_min_c, 1) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {reg.humedad_pct ? formatNumber(reg.humedad_pct, 0) + ' %' : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={reg.fuente === 'medido' ? 'medido' : 'estimado'}>
                          {reg.fuente === 'medido' ? 'Medido' : 'Estimado por modelo'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {registros.length > 100 && (
                <p className="px-4 py-3 text-xs text-muted-foreground border-t">
                  Mostrando 100 de {registros.length} registros.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
