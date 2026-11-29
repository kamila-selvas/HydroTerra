import { FileText, Download, Plus, CheckCircle2, Loader2, AlertCircle, Clock } from 'lucide-react'
import { useReportes, useGenerarReporte } from '../hooks/useReports'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { useRole } from '@/shared/hooks/useRole'
import { formatDateTime, formatNumber } from '@/shared/lib/utils'
import { useState } from 'react'
import type { EstadoReporte, FormatoReporte } from '../types'

const estadoIcon: Record<EstadoReporte, React.ReactNode> = {
  pendiente: <Clock className="h-4 w-4 text-gray-400" />,
  generando: <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />,
  listo: <CheckCircle2 className="h-4 w-4 text-green-600" />,
  error: <AlertCircle className="h-4 w-4 text-red-500" />,
}

const formatoBadge: Record<FormatoReporte, string> = {
  pdf: 'bg-red-100 text-red-700',
  excel: 'bg-green-100 text-green-700',
  csv: 'bg-gray-100 text-gray-600',
}

export function ReportesPage() {
  const { data: reportes, isLoading, isError, refetch } = useReportes()
  const { mutate: generar, isPending } = useGenerarReporte()
  const { canWrite } = useRole()
  const [showForm, setShowForm] = useState(false)

  const handleGenerar = () => {
    generar(
      {
        titulo: `Reporte ${new Date().toLocaleDateString('es-MX')}`,
        periodo_inicio: '01/01/2024',
        periodo_fin: '30/11/2024',
        estaciones: ['est-001', 'est-002'],
        escenarios: ['esc-001'],
        incluir_graficas: true,
        incluir_mapa: true,
        formato: 'pdf',
      },
      { onSuccess: () => setShowForm(false) },
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Generación de Reportes
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Exporta análisis en PDF, Excel o CSV · RF-10
          </p>
        </div>
        {canWrite && (
          <Button size="sm" className="gap-2" onClick={() => setShowForm((f) => !f)}>
            <Plus className="h-4 w-4" />
            Nuevo reporte
          </Button>
        )}
      </div>

      {/* Formulario rápido */}
      {showForm && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-base">Configurar reporte</CardTitle>
            <CardDescription>Los parámetros completos se habilitarán en el siguiente prompt.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md bg-muted/50 p-4 text-sm text-muted-foreground">
              Periodo: 01/01/2024 – 30/11/2024 · Estaciones: Cintalapa, Jiquipilas · Formato: PDF
            </div>
            <div className="flex gap-3">
              <Button onClick={handleGenerar} disabled={isPending} size="sm">
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generando…
                  </>
                ) : (
                  'Generar'
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de reportes */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4" /> Historial de reportes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : isError ? (
            <ErrorState retry={() => refetch()} />
          ) : !reportes?.length ? (
            <EmptyState
              title="Sin reportes generados"
              description="Genera tu primer reporte para exportar el análisis."
            />
          ) : (
            <div className="divide-y">
              {reportes.map((rep) => (
                <div key={rep.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors">
                  <div className="shrink-0">{estadoIcon[rep.estado]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{rep.titulo}</p>
                    <p className="text-xs text-muted-foreground">
                      {rep.periodo} · Generado {formatDateTime(rep.fechaGeneracion)}
                      {rep.tamano_kb ? ` · ${formatNumber(rep.tamano_kb, 0)} KB` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${formatoBadge[rep.formato]}`}
                  >
                    {rep.formato.toUpperCase()}
                  </span>
                  {rep.estado === 'listo' && rep.url && (
                    <a
                      href={rep.url}
                      className="shrink-0 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Descargar
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
