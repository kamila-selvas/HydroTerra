import { Info } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'

export function ComparisonNotice() {
  return (
    <div
      role="note"
      className="flex items-start sm:items-center justify-between gap-3 flex-wrap rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/30 dark:text-amber-200"
    >
      <div className="flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <p className="leading-relaxed">
          Los resultados son estimaciones; su precisión depende del DEM, la lluvia, el suelo y la
          cobertura.
        </p>
      </div>
      <Badge variant="estimado" className="shrink-0">
        Estimado por modelo
      </Badge>
    </div>
  )
}
