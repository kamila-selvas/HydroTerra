import { MapPin, Wifi, WifiOff, Plus } from 'lucide-react'
import { useEstaciones } from '../hooks/useRainfall'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { useRole } from '@/shared/hooks/useRole'
import { formatDate } from '@/shared/lib/utils'

export function EstacionesPage() {
  const { data: estaciones, isLoading, isError, refetch } = useEstaciones()
  const { canWrite } = useRole()

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Estaciones Meteorológicas
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Red de estaciones en Chiapas · RF-04
          </p>
        </div>
        {canWrite && (
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Nueva estación
          </Button>
        )}
      </div>

      {/* KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : estaciones ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total estaciones"
            value={estaciones.length}
            icon={<MapPin className="h-5 w-5 text-primary-700" />}
          />
          <StatCard
            label="Activas"
            value={estaciones.filter((e) => e.activa).length}
            icon={<Wifi className="h-5 w-5 text-green-600" />}
            valueClass="text-green-700"
          />
          <StatCard
            label="Inactivas"
            value={estaciones.filter((e) => !e.activa).length}
            icon={<WifiOff className="h-5 w-5 text-gray-400" />}
            valueClass="text-gray-500"
          />
          <StatCard
            label="Operadores"
            value={new Set(estaciones.map((e) => e.operador)).size}
            icon={<MapPin className="h-5 w-5 text-blue-500" />}
          />
        </div>
      ) : null}

      {/* Tabla */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Listado de Estaciones</CardTitle>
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
          ) : !estaciones?.length ? (
            <EmptyState
              title="Sin estaciones registradas"
              description="Agrega una estación meteorológica para comenzar."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Clave</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nombre</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Municipio</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Altitud</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Operador</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Instalación</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {estaciones.map((est) => (
                    <tr key={est.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{est.clave}</td>
                      <td className="px-4 py-3 font-medium">{est.nombre}</td>
                      <td className="px-4 py-3 text-muted-foreground">{est.municipio}</td>
                      <td className="px-4 py-3">{est.altitud_m} m</td>
                      <td className="px-4 py-3">{est.operador}</td>
                      <td className="px-4 py-3">{formatDate(est.fechaInstalacion)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={est.activa ? 'medido' : 'outline'}>
                          {est.activa ? 'Activa' : 'Inactiva'}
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

      {/* Mapa placeholder */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Mapa de Estaciones (Chiapas)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72 rounded-md bg-blue-50 dark:bg-blue-900/20 border-2 border-dashed border-blue-200 flex items-center justify-center">
            <div className="text-center text-blue-400">
              <MapPin className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">Mapa MapLibre GL</p>
              <p className="text-xs opacity-70">Se renderizará en el siguiente prompt</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  valueClass = 'text-primary-700',
}: {
  label: string
  value: number
  icon: React.ReactNode
  valueClass?: string
}) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="rounded-md bg-muted p-2">{icon}</div>
        <div>
          <p className={`text-2xl font-bold ${valueClass}`}>{value}</p>
          <p className="text-xs text-muted-foreground leading-tight">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}
