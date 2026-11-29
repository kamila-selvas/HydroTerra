import { ClipboardList, CloudRain, Lock } from 'lucide-react'
import { toast } from 'sonner'
import {
  useStations,
  useParcelas,
  useEventos,
  useCrearEvento,
} from '../hooks/useStations'
import { EventoLluviaForm } from '../components/EventoLluviaForm'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { useRole } from '@/shared/hooks/useRole'
import { formatDateTime, formatNumber } from '@/shared/lib/utils'
import type { EventoLluviaFormData } from '../schemas'

export function RegistroPage() {
  const { role, canWrite } = useRole()
  const { data: estaciones = [], isLoading: loadingEst } = useStations()
  const { data: parcelas = [], isLoading: loadingPar } = useParcelas()
  const {
    data: eventos = [],
    isLoading: loadingEvt,
    isError: errorEvt,
    refetch: refetchEvt,
  } = useEventos({ limit: 10 })
  const crearEvento = useCrearEvento()

  const handleSave = async (
    data: EventoLluviaFormData,
    registerAnother: boolean,
  ): Promise<boolean> => {
    try {
      const creado = await crearEvento.mutateAsync(data)
      toast.success('Evento de lluvia registrado', {
        description: `${creado.estacionNombre} · ${formatNumber(creado.precipitacion_mm, 1)} mm (${formatNumber(creado.duracion_h, 2)} h)${
          registerAnother ? ' — Listo para capturar otro evento.' : ''
        }`,
      })
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar el evento'
      toast.error('Error al registrar evento', { description: msg })
      return false
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Encabezado */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Registro de Lluvia
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Captura manual de eventos de precipitación medida · RF-04
        </p>
      </div>

      {/* Aviso de solo lectura */}
      {!canWrite && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200"
        >
          <Lock className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Modo solo lectura (rol: {role})</p>
            <p className="text-xs mt-0.5 opacity-90">
              Tu perfil actual no tiene permisos para registrar eventos de lluvia. Solo los roles{' '}
              <span className="font-medium">técnico</span> o{' '}
              <span className="font-medium">administrador</span> pueden capturar o modificar datos.
            </p>
          </div>
        </div>
      )}

      {/* Formulario de captura */}
      <Card className={!canWrite ? 'opacity-65 pointer-events-none select-none' : undefined}>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <CloudRain className="h-4 w-4 text-primary" />
            Nuevo evento de precipitación
          </CardTitle>
          <CardDescription>
            Registra los datos medidos en pluviómetro o estación meteorológica. Todos los campos con{' '}
            <span className="text-destructive">*</span> son obligatorios.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EventoLluviaForm
            estaciones={estaciones}
            parcelas={parcelas}
            isLoadingCatalogs={loadingEst || loadingPar}
            disabled={!canWrite}
            isSubmitting={crearEvento.isPending}
            onSave={handleSave}
          />
        </CardContent>
      </Card>

      {/* Tabla: Últimos 10 eventos registrados */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            Últimos 10 eventos registrados
          </CardTitle>
          <CardDescription>
            Historial reciente actualizado automáticamente al guardar un nuevo evento.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loadingEvt ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : errorEvt ? (
            <ErrorState retry={() => refetchEvt()} />
          ) : !eventos.length ? (
            <EmptyState
              title="Sin eventos registrados"
              description="Registra manualmente el primer evento de lluvia usando el formulario superior."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estación</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Inicio</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fin</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Duración</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Precip.</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Int. máx.</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Origen</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {eventos.slice(0, 10).map((evt) => (
                    <tr key={evt.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium leading-tight">{evt.estacionNombre}</p>
                        {evt.parcelaNombre && (
                          <p className="text-xs text-muted-foreground mt-0.5">{evt.parcelaNombre}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {formatDateTime(evt.fechaInicio)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {formatDateTime(evt.fechaFin)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatNumber(evt.duracion_h, 2)} h
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap text-primary-700 dark:text-blue-400">
                        {formatNumber(evt.precipitacion_mm, 1)} mm
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatNumber(evt.intensidadMax_mmh, 1)} mm/h
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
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
