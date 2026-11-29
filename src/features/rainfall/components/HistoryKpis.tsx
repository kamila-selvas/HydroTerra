import { CloudRain, Hash, Gauge, Clock } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import { formatNumber } from '@/shared/lib/utils'
import type { RainfallHistoryKpis } from '../types'

interface HistoryKpisProps {
  kpis?: RainfallHistoryKpis
  isLoading: boolean
}

export function HistoryKpis({ kpis, isLoading }: HistoryKpisProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    )
  }

  const cards = [
    {
      label: 'Precipitación total',
      value: `${formatNumber(kpis?.precipitacionTotal_mm ?? 0, 1)} mm`,
      icon: <CloudRain className="h-5 w-5 text-primary" />,
      valueClass: 'text-primary-700 dark:text-blue-400',
    },
    {
      label: 'Nº de eventos',
      value: (kpis?.totalEventos ?? 0).toLocaleString('es-MX'),
      icon: <Hash className="h-5 w-5 text-teal-600" />,
      valueClass: 'text-foreground',
    },
    {
      label: 'Intensidad máxima',
      value: `${formatNumber(kpis?.intensidadMax_mmh ?? 0, 1)} mm/h`,
      icon: <Gauge className="h-5 w-5 text-amber-600" />,
      valueClass: 'text-amber-700 dark:text-amber-400',
    },
    {
      label: 'Duración promedio',
      value: `${formatNumber(kpis?.duracionPromedio_h ?? 0, 2)} h`,
      icon: <Clock className="h-5 w-5 text-indigo-600" />,
      valueClass: 'text-foreground',
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-md bg-muted p-2.5 shrink-0">{item.icon}</div>
            <div className="min-w-0">
              <p className={`text-xl font-bold truncate tabular-nums ${item.valueClass}`}>
                {item.value}
              </p>
              <p className="text-xs text-muted-foreground leading-tight mt-0.5">{item.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
