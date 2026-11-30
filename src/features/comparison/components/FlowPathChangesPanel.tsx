import { GitBranch, PlusCircle, MinusCircle, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import type { CambioRutaFlujo } from '../types'

interface FlowPathChangesPanelProps {
  cambios: CambioRutaFlujo[]
  isLoading: boolean
}

const ESTADO_CONFIG: Record<
  CambioRutaFlujo['estado'],
  { label: string; icon: React.ReactNode; chipClass: string }
> = {
  aparece: {
    label: 'Aparece',
    icon: <PlusCircle className="h-4 w-4 text-amber-600" />,
    chipClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
  },
  desaparece: {
    label: 'Desaparece',
    icon: <MinusCircle className="h-4 w-4 text-emerald-600" />,
    chipClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200',
  },
  intensifica: {
    label: 'Se intensifica',
    icon: <TrendingUp className="h-4 w-4 text-blue-600" />,
    chipClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
  },
}

export function FlowPathChangesPanel({ cambios, isLoading }: FlowPathChangesPanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              Cambios en rutas de escurrimiento
            </CardTitle>
            <CardDescription className="mt-0.5">
              Rutas de flujo superficial que aparecen, desaparecen o cambian de intensidad entre
              escenarios.
            </CardDescription>
          </div>
          <Badge variant="estimado">Estimado por modelo</Badge>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-md" />
            ))}
          </div>
        ) : cambios.length === 0 ? (
          <EmptyState
            title="Sin cambios detectados en la red de flujo"
            description="Selecciona al menos dos escenarios con láminas diferentes para analizar cambios en las rutas."
            className="py-8"
          />
        ) : (
          <ul className="divide-y rounded-md border">
            {cambios.map((c) => {
              const cfg = ESTADO_CONFIG[c.estado]
              return (
                <li key={c.id} className="p-3.5 flex items-start gap-3 hover:bg-muted/20">
                  <div className="mt-0.5 shrink-0">{cfg.icon}</div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <p className="text-sm font-semibold text-foreground">{c.nombre}</p>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${cfg.chipClass}`}
                      >
                        {cfg.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Sector: <span className="font-medium text-foreground">{c.sector}</span> ·
                      Longitud estimada: <span className="font-medium">{c.longitud_m} m</span> ·{' '}
                      {c.escenarioBase} → {c.escenarioComparado}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{c.detalle}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
