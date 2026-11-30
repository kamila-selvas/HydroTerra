import {
  MapPin,
  Wifi,
  WifiOff,
  Pencil,
  PowerOff,
  CalendarClock,
  Droplets,
  Mountain,
  User,
  Info,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { useRole } from '@/shared/hooks/useRole'
import { useStationHistory } from '../hooks/useStations'
import { formatDate, formatDateTime, formatNumber, RECHARTS_TOOLTIP_STYLE } from '@/shared/lib/utils'
import type { Estacion } from '../types'

interface StationDetailProps {
  station: Estacion
  onEdit: (station: Estacion) => void
  onDeactivate: (station: Estacion) => void
}

export function StationDetail({ station, onEdit, onDeactivate }: StationDetailProps) {
  const { canWrite } = useRole()
  const { data: historial, isLoading: loadingHist } = useStationHistory(station.id)

  const totalPeriodo =
    historial?.reduce((acc, d) => acc + d.mm, 0).toFixed(1) ?? '—'

  return (
    <Card className="shrink-0">
      {/* Cabecera */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold truncate">{station.nombre}</CardTitle>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">{station.clave}</p>
          </div>
          <Badge variant={station.activa ? 'medido' : 'outline'} className="shrink-0 text-[11px]">
            {station.activa ? (
              <><Wifi className="h-3 w-3 mr-1" />Activa</>
            ) : (
              <><WifiOff className="h-3 w-3 mr-1" />Inactiva</>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {/* Metadatos */}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <InfoRow icon={<MapPin className="h-3 w-3" />} label="Municipio">
            {station.municipio}
          </InfoRow>
          <InfoRow icon={<Mountain className="h-3 w-3" />} label="Altitud">
            {station.altitud_m} m.s.n.m.
          </InfoRow>
          <InfoRow icon={<MapPin className="h-3 w-3 text-transparent" />} label="Latitud">
            {formatNumber(station.coordenadas.lat, 4)}°
          </InfoRow>
          <InfoRow icon={<MapPin className="h-3 w-3 text-transparent" />} label="Longitud">
            {formatNumber(station.coordenadas.lng, 4)}°
          </InfoRow>
          <InfoRow icon={<User className="h-3 w-3" />} label="Operador">
            {station.operador}
          </InfoRow>
          <InfoRow icon={<CalendarClock className="h-3 w-3" />} label="Instalación">
            {formatDate(station.fechaInstalacion)}
          </InfoRow>
          {station.ultimaLectura && (
            <div className="col-span-2">
              <InfoRow icon={<Droplets className="h-3 w-3" />} label="Última lectura">
                <span className="font-medium">
                  {station.ultimaPrecipitacion_mm !== undefined
                    ? `${station.ultimaPrecipitacion_mm.toFixed(1)} mm`
                    : '—'}
                </span>
                {' · '}
                <span className="text-muted-foreground">
                  {formatDateTime(station.ultimaLectura)}
                </span>
              </InfoRow>
            </div>
          )}
          {station.descripcion && (
            <div className="col-span-2">
              <InfoRow icon={<Info className="h-3 w-3" />} label="Descripción">
                <span className="text-muted-foreground leading-snug">{station.descripcion}</span>
              </InfoRow>
            </div>
          )}
        </dl>

        {/* Mini gráfica – últimos 14 días */}
        <div>
          <p className="text-xs font-medium mb-2 text-muted-foreground">
            Precipitación últimos 14 días · total {totalPeriodo} mm
          </p>
          {loadingHist ? (
            <Skeleton className="h-24 w-full" />
          ) : !historial?.length ? (
            <div className="h-24 flex items-center justify-center text-xs text-muted-foreground">
              Sin datos recientes
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={96}>
              <AreaChart data={historial} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={`grad-${station.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="fecha"
                  tick={{ fontSize: 9 }}
                  interval={6}
                  tickLine={false}
                />
                <YAxis
                  width={44}
                  domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax / 5) * 5)]}
                  tickFormatter={(v: number) =>
                    `${Number.isInteger(v) ? v : Number(v.toFixed(1))} mm`
                  }
                  tick={{ fontSize: 9 }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ ...RECHARTS_TOOLTIP_STYLE, fontSize: 11, padding: '4px 8px' }}
                  formatter={(v: number) => [`${v.toFixed(1)} mm`, 'Precip.']}
                />
                <Area
                  type="monotone"
                  dataKey="mm"
                  stroke="#3b82f6"
                  strokeWidth={1.5}
                  fill={`url(#grad-${station.id})`}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Acciones */}
        {canWrite && (
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-1 text-xs"
              onClick={() => onEdit(station)}
            >
              <Pencil className="h-3 w-3" />
              Editar
            </Button>
            {station.activa && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1 gap-1 text-xs text-destructive hover:bg-destructive/10"
                onClick={() => onDeactivate(station)}
              >
                <PowerOff className="h-3 w-3" />
                Desactivar
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Helper de fila de metadata ───────────────────────────────────────────────

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-muted-foreground mb-0.5">
        {icon}
        {label}
      </dt>
      <dd className="pl-4 text-foreground">{children}</dd>
    </div>
  )
}
