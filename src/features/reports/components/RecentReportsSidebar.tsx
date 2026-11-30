import { Download, FileSpreadsheet, FileText, History, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { formatDateTime, formatNumber } from '@/shared/lib/utils'
import { getReportTypeMeta } from '../lib/reportCatalog'
import type { Reporte } from '../types'

interface RecentReportsSidebarProps {
  reportes: Reporte[]
  isLoading: boolean
  isError: boolean
  downloadingId: string | null
  onRetry: () => void
  onRedownload: (reporte: Reporte) => void
}

export function RecentReportsSidebar({
  reportes,
  isLoading,
  isError,
  downloadingId,
  onRetry,
  onRedownload,
}: RecentReportsSidebarProps) {
  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          Reportes generados recientemente
        </CardTitle>
        <CardDescription className="text-xs">
          Disponibles para re-descarga inmediata por cualquier rol.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-md" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Error al cargar reportes"
            message="No se pudo obtener el historial reciente."
            retry={onRetry}
            className="py-8 px-4"
          />
        ) : reportes.length === 0 ? (
          <EmptyState
            title="Sin reportes recientes"
            description="Los reportes que generes aparecerán aquí para re-descarga."
            className="py-8 px-4"
          />
        ) : (
          <ul className="divide-y">
            {reportes.map((rep) => {
              const meta = getReportTypeMeta(rep.tipo)
              const isBusy = downloadingId === rep.id
              const isPdf = rep.formato === 'pdf'

              return (
                <li
                  key={rep.id}
                  className="p-3.5 hover:bg-muted/30 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground leading-snug line-clamp-2">
                        {rep.titulo}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                        {meta.nombre} · {rep.parcelaNombre}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isPdf
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                      }`}
                    >
                      {isPdf ? (
                        <FileText className="h-3 w-3" />
                      ) : (
                        <FileSpreadsheet className="h-3 w-3" />
                      )}
                      {rep.formato.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {formatDateTime(rep.fechaGeneracion)} · {formatNumber(rep.tamano_kb, 0)} KB
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onRedownload(rep)}
                      className="h-7 px-2.5 text-[11px] gap-1"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3 text-primary" />
                      )}
                      Descargar
                    </Button>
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
