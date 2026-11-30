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
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/Card';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { useUserRole } from '@/shared/hooks/useUserRole';
import {
  formatDate,
  formatDateTime,
  formatNumber,
  RECHARTS_TOOLTIP_STYLE,
} from '@/shared/utils/formatters';
import { useStationHistory } from '../hooks/useStations';
import type { Estacion } from '../types';

interface StationDetailProps {
  station: Estacion;
  onEdit: (station: Estacion) => void;
  onDeactivate: (station: Estacion) => void;
}

export function StationDetail({ station, onEdit, onDeactivate }: StationDetailProps) {
  const { canWrite } = useUserRole();
  const { data: historial, isLoading: loadingHist } = useStationHistory(station.id);

  const totalPeriodo = historial?.reduce((acc, d) => acc + d.mm, 0).toFixed(1) ?? '—';

  return (
    <Card className="shrink-0">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate text-sm font-bold">{station.nombre}</CardTitle>
            <p className="mt-0.5 font-mono text-xs text-ink-secondary">{station.clave}</p>
          </div>
          <Badge variant={station.activa ? 'success' : 'neutral'} className="shrink-0 text-[11px]">
            {station.activa ? (
              <>
                <Wifi className="h-3 w-3" /> Activa
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" /> Inactiva
              </>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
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
                <span className="font-semibold text-ink-primary">
                  {station.ultimaPrecipitacion_mm !== undefined
                    ? `${station.ultimaPrecipitacion_mm.toFixed(1)} mm`
                    : '—'}
                </span>
                {' · '}
                <span className="text-ink-secondary">{formatDateTime(station.ultimaLectura)}</span>
              </InfoRow>
            </div>
          )}
          {station.descripcion && (
            <div className="col-span-2">
              <InfoRow icon={<Info className="h-3 w-3" />} label="Descripción">
                <span className="leading-snug text-ink-secondary">{station.descripcion}</span>
              </InfoRow>
            </div>
          )}
        </dl>

        <div>
          <p className="mb-2 text-xs font-semibold text-ink-secondary">
            Precipitación últimos 14 días · total {totalPeriodo} mm
          </p>
          {loadingHist ? (
            <LoadingSkeleton rows={2} />
          ) : !historial?.length ? (
            <div className="flex h-24 items-center justify-center text-xs text-ink-secondary">
              Sin datos recientes
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={96}>
              <AreaChart data={historial} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={`grad-${station.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0369A1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0369A1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="fecha" tick={{ fontSize: 9, fill: '#475569' }} interval={6} tickLine={false} />
                <YAxis
                  width={44}
                  domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax / 5) * 5)]}
                  tickFormatter={(v: number) => `${Number.isInteger(v) ? v : Number(v.toFixed(1))} mm`}
                  tick={{ fontSize: 9, fill: '#475569' }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ ...RECHARTS_TOOLTIP_STYLE, fontSize: 11, padding: '4px 8px' }}
                  formatter={(v) => [`${Number(v ?? 0).toFixed(1)} mm`, 'Precip.']}
                />
                <Area
                  type="monotone"
                  dataKey="mm"
                  stroke="#0369A1"
                  strokeWidth={1.75}
                  fill={`url(#grad-${station.id})`}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {canWrite && (
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs"
              onClick={() => onEdit(station)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </Button>
            {station.activa && (
              <Button
                variant="danger-outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={() => onDeactivate(station)}
              >
                <PowerOff className="h-3.5 w-3.5" />
                Desactivar
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="mb-0.5 flex items-center gap-1 text-ink-secondary">
        {icon}
        {label}
      </dt>
      <dd className="pl-4 text-ink-primary">{children}</dd>
    </div>
  );
}
