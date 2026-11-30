import {
  Mountain,
  TrendingUp,
  CloudRain,
  GitBranch,
  Droplets,
  ShieldAlert,
  FileStack,
  ArrowRight,
  Check,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import { REPORT_TYPES } from '../lib/reportCatalog'
import type { TipoReporte } from '../types'

const TYPE_ICONS: Record<TipoReporte, React.ReactNode> = {
  topografico: <Mountain className="h-5 w-5 text-primary" />,
  pendientes: <TrendingUp className="h-5 w-5 text-indigo-600" />,
  precipitacion: <CloudRain className="h-5 w-5 text-blue-600" />,
  flujo: <GitBranch className="h-5 w-5 text-teal-600" />,
  escurrimiento: <Droplets className="h-5 w-5 text-cyan-600" />,
  susceptibilidad: <ShieldAlert className="h-5 w-5 text-amber-600" />,
  completo: <FileStack className="h-5 w-5 text-primary" />,
}

interface ReportStepTypeProps {
  selectedType: TipoReporte
  onSelect: (tipo: TipoReporte) => void
  onNext: () => void
}

export function ReportStepType({ selectedType, onSelect, onNext }: ReportStepTypeProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Paso 1 · Selecciona el tipo de reporte técnico</CardTitle>
        <CardDescription>
          Elige un informe temático específico (RF-10.1 a RF-10.6) o el reporte integral completo.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {REPORT_TYPES.map((item) => {
            const active = selectedType === item.id
            const isFull = item.id === 'completo'

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(item.id)}
                className={cn(
                  'text-left rounded-lg border-2 p-4 transition-all flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isFull && 'md:col-span-2',
                  active
                    ? 'border-primary bg-primary-50/70 dark:bg-primary-900/20 shadow-sm'
                    : 'border-border bg-card hover:border-primary/50',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="rounded-md bg-muted p-2 shrink-0">
                      {TYPE_ICONS[item.id]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground">{item.nombre}</p>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                          {item.rf}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {item.descripcion}
                      </p>
                    </div>
                  </div>
                  {active && <Check className="h-4 w-4 text-primary shrink-0 mt-1" />}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t">
                  {item.contieneDatosMedidos && (
                    <Badge variant="medido" className="text-[10px] px-2 py-0">
                      Medido
                    </Badge>
                  )}
                  {item.contieneDatosEstimados && (
                    <Badge variant="estimado" className="text-[10px] px-2 py-0">
                      Estimado por modelo
                    </Badge>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex justify-end pt-2 border-t">
          <Button type="button" onClick={onNext} className="gap-2">
            Continuar a parámetros
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
