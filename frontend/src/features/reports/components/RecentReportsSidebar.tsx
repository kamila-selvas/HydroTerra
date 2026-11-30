import { Download, FileSpreadsheet, FileText, History, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import { getReportTypeMeta } from '../lib/reportCatalog';
import type { Reporte } from '../types';

interface RecentReportsSidebarProps {
  reportes: Reporte[];
  isLoading: boolean;
  isError: boolean;
  downloadingId: string | null;
  onRetry: () => void;
  onRedownload: (reporte: Reporte) => void;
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
        <CardTitle className="flex items-center gap-2 text-sm font-bold">
          <History className="h-4 w-4 text-hydro" />
          Reportes generados recientemente
        </CardTitle>
        <CardDescription className="text-xs">
          Disponibles para re-descarga inmediata por cualquier rol.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        ) : isError ? (
          <div className="p-4">
            <ErrorState
              title="Error al cargar reportes"
              description="No se pudo obtener el historial reciente."
              onRetry={onRetry}
            />
          </div>
        ) : reportes.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sin reportes recientes"
              description="Los reportes que generes aparecerán aquí para re-descarga."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border-light">
            {reportes.map((rep) => {
              const meta = getReportTypeMeta(rep.tipo);
              const isBusy = downloadingId === rep.id;
              const isPdf = rep.formato === 'pdf';

              return (
                <li
                  key={rep.id}
                  className="space-y-2 p-3.5 transition-colors hover:bg-surface-subtle/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs font-bold leading-snug text-ink-primary">
                        {rep.titulo}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-secondary">
                        {meta.nombre} · {rep.parcelaNombre}
                      </p>
                    </div>
                    <Badge
                      variant={isPdf ? 'error' : 'success'}
                      className="shrink-0 px-2 py-0 text-[10px]"
                    >
                      {isPdf ? (
                        <FileText className="h-3 w-3" />
                      ) : (
                        <FileSpreadsheet className="h-3 w-3" />
                      )}
                      {rep.formato.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-ink-secondary">
                    <span>
                      {formatDateTime(rep.fechaGeneracion)} · {formatNumber(rep.tamano_kb, 0)} KB
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onRedownload(rep)}
                      className="min-h-[28px] px-2.5 py-1 text-[11px]"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3 text-hydro" />
                      )}
                      Descargar
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
