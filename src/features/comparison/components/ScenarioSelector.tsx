import { Check, CloudRain, Clock, Gauge, Layers } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn, formatNumber } from '@/shared/lib/utils'
import type { EscenarioLluvia } from '../types'

export const SCENARIO_COLORS = ['#1d4ed8', '#0d9488', '#d97706', '#dc2626']

interface ScenarioSelectorProps {
  escenarios: EscenarioLluvia[]
  selectedIds: string[]
  isLoading: boolean
  onToggle: (escenario: EscenarioLluvia) => void
}

export function ScenarioSelector({
  escenarios,
  selectedIds,
  isLoading,
  onToggle,
}: ScenarioSelectorProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              Escenarios de lluvia a comparar
            </CardTitle>
            <CardDescription className="mt-0.5">
              Selecciona entre 2 y 4 escenarios. El primero seleccionado se utiliza como escenario
              base para el cálculo de diferencias %.
            </CardDescription>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {selectedIds.length} / 4 seleccionados
          </span>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {escenarios.map((esc) => {
              const selIdx = selectedIds.indexOf(esc.id)
              const isSelected = selIdx !== -1
              const isBase = selIdx === 0
              const color = isSelected
                ? SCENARIO_COLORS[selIdx % SCENARIO_COLORS.length]
                : undefined
              const disabledMax = !isSelected && selectedIds.length >= 4

              return (
                <button
                  key={esc.id}
                  type="button"
                  disabled={disabledMax}
                  aria-pressed={isSelected}
                  onClick={() => onToggle(esc)}
                  className={cn(
                    'text-left rounded-lg border-2 p-3.5 transition-all flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'border-primary bg-primary-50/70 dark:bg-primary-900/20 shadow-sm'
                      : 'border-border bg-card hover:border-primary/50',
                    disabledMax && 'opacity-50 cursor-not-allowed hover:border-border',
                  )}
                >
                  <div className="space-y-1.5 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0 border"
                          style={{
                            backgroundColor: color ?? 'transparent',
                            borderColor: color ?? 'hsl(var(--muted-foreground))',
                          }}
                        />
                        {isBase && (
                          <Badge variant="default" className="text-[10px] px-1.5 py-0">
                            Base
                          </Badge>
                        )}
                      </div>
                      <Badge variant="estimado" className="text-[10px] px-1.5 py-0 shrink-0">
                        Estimado por modelo
                      </Badge>
                    </div>

                    <div className="flex items-start justify-between gap-1">
                      <p className="text-sm font-semibold leading-tight text-foreground">
                        {esc.nombre}
                      </p>
                      {isSelected && (
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      )}
                    </div>

                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      {esc.descripcion}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-1 pt-2 border-t text-[11px] w-full">
                    <div className="flex items-center gap-1 text-primary-700 dark:text-blue-400 font-semibold">
                      <CloudRain className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatNumber(esc.precipitacion_mm, 0)} mm</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatNumber(esc.duracion_h, 1)} h</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Gauge className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatNumber(esc.intensidad_mmh, 1)} mm/h</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
