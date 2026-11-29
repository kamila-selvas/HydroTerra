import { ClipboardList, Plus } from 'lucide-react'
import { useEventos } from '../hooks/useRainfall'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { useRole } from '@/shared/hooks/useRole'
import { formatDateTime, formatNumber } from '@/shared/lib/utils'

export function RegistroPage() {
  const { data: eventos, isLoading, isError, refetch } = useEventos()
  const { canWrite } = useRole()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Registro de Lluvia
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Eventos de precipitación por estación · RF-04
          </p>
        </div>
        {canWrite && (
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Registrar evento
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="h-4 w-4" /> Eventos de Lluvia
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : isError ? (
            <ErrorState retry={() => refetch()} />
          ) : !eventos?.length ? (
            <EmptyState
              title="Sin eventos registrados"
              description="Registra manualmente o importa eventos de lluvia."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estación</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Inicio</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fin</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Duración (h)</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Precip. (mm)</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Int. máx (mm/h)</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fuente</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {eventos.map((evt) => (
                    <tr key={evt.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{evt.estacionNombre}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDateTime(evt.fechaInicio)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDateTime(evt.fechaFin)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(evt.duracion_h, 1)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatNumber(evt.precipitacion_mm)} mm</td>
                      <td className="px-4 py-3 text-right">{formatNumber(evt.intensidadMax_mmh)} mm/h</td>
                      <td className="px-4 py-3">
                        <Badge variant={evt.fuente === 'medido' ? 'medido' : 'estimado'}>
                          {evt.fuente === 'medido' ? 'Medido' : 'Estimado por modelo'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
