import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/shared/hooks/useAppStore'
import { useRole } from '@/shared/hooks/useRole'
import {
  useParcelasComparison,
  useEscenariosPorTipo,
} from '@/features/comparison/hooks/useComparison'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import { ErrorState } from '@/shared/ui/error-state'
import { useReportes, useReportPreview, useGenerarReporte } from '../hooks/useReports'
import { getReportPreviewData } from '../services/reportsService'
import {
  getDefaultReportDateRange,
  getReportTypeMeta,
} from '../lib/reportCatalog'
import {
  exportReportToExcel,
  exportReportToPdf,
  exportSummaryPdfFromData,
} from '../lib/reportExporters'
import { ReportStepper } from '../components/ReportStepper'
import { ReportStepType } from '../components/ReportStepType'
import { ReportStepParams } from '../components/ReportStepParams'
import { ReportPreviewDocument } from '../components/ReportPreviewDocument'
import { RecentReportsSidebar } from '../components/RecentReportsSidebar'
import type { ConfigReporte, Reporte, TipoReporte } from '../types'
import type { ReportParamsFormData } from '../schemas'

export function ReportesPage() {
  const { activeParcel, setActiveParcel } = useAppStore()
  const { role } = useRole()
  const previewRef = useRef<HTMLDivElement>(null)

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [selectedType, setSelectedType] = useState<TipoReporte>('completo')

  const defaultRange = useMemo(() => getDefaultReportDateRange(), [])
  const [params, setParams] = useState<ReportParamsFormData>(() => ({
    parcelaId: activeParcel || 'par-001',
    fechaInicio: defaultRange.fechaInicio,
    fechaFin: defaultRange.fechaFin,
    escenariosIds: ['int-baja', 'int-media', 'int-alta'],
    incluirMapas: true,
    incluirGraficas: true,
    incluirEstadisticas: true,
    incluirTablas: true,
    titulo: 'Reporte Completo · Parcela Norte – Maíz',
    observaciones: '',
  }))

  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'excel' | null>(null)
  const [redownloadingId, setRedownloadingId] = useState<string | null>(null)

  const { data: parcelas = [], isLoading: loadingParcelas } = useParcelasComparison()
  const { data: escenarios = [], isLoading: loadingEscenarios } =
    useEscenariosPorTipo('intensidad')

  const {
    data: reportesRecientes = [],
    isLoading: loadingReportes,
    isError: errorReportes,
    refetch: refetchReportes,
  } = useReportes()

  const {
    data: previewData,
    isLoading: loadingPreview,
    isError: errorPreview,
    refetch: refetchPreview,
  } = useReportPreview(
    {
      parcelaId: params.parcelaId,
      fechaInicio: params.fechaInicio,
      fechaFin: params.fechaFin,
      escenariosIds: params.escenariosIds,
    },
    step === 3,
  )

  const generarReporteMutation = useGenerarReporte()

  const activeConfig: ConfigReporte = useMemo(
    () => ({
      tipo: selectedType,
      titulo: params.titulo,
      parcelaId: params.parcelaId,
      fechaInicio: params.fechaInicio,
      fechaFin: params.fechaFin,
      escenariosIds: params.escenariosIds,
      secciones: {
        incluirMapas: params.incluirMapas,
        incluirGraficas: params.incluirGraficas,
        incluirEstadisticas: params.incluirEstadisticas,
        incluirTablas: params.incluirTablas,
      },
      observaciones: params.observaciones,
      formato: 'pdf',
    }),
    [selectedType, params],
  )

  const handleSelectType = (tipo: TipoReporte) => {
    setSelectedType(tipo)
    const meta = getReportTypeMeta(tipo)
    const parcela = parcelas.find((p) => p.id === params.parcelaId)
    setParams((prev) => ({
      ...prev,
      titulo: `${meta.nombre}${parcela ? ` · ${parcela.nombre}` : ''}`,
    }))
  }

  const handleSubmitParams = (data: ReportParamsFormData) => {
    setParams(data)
    if (data.parcelaId !== activeParcel) {
      setActiveParcel(data.parcelaId)
    }
    setStep(3)
  }

  const handleDownloadPdf = async () => {
    if (!previewRef.current || !previewData) return
    setExportingFormat('pdf')
    try {
      const configPdf: ConfigReporte = { ...activeConfig, formato: 'pdf' }
      const sizeKb = await exportReportToPdf(previewRef.current, configPdf)
      await generarReporteMutation.mutateAsync({ config: configPdf, tamanoKb: sizeKb })
      toast.success('Reporte PDF descargado', {
        description: `${configPdf.titulo} (${sizeKb} KB) registrado en reportes recientes.`,
      })
    } catch (err) {
      toast.error('Error al generar el PDF', {
        description:
          err instanceof Error ? err.message : 'Intenta nuevamente en unos segundos.',
      })
    } finally {
      setExportingFormat(null)
    }
  }

  const handleDownloadExcel = async () => {
    if (!previewData) return
    setExportingFormat('excel')
    try {
      const configExcel: ConfigReporte = { ...activeConfig, formato: 'excel' }
      const sizeKb = exportReportToExcel(configExcel, previewData)
      await generarReporteMutation.mutateAsync({ config: configExcel, tamanoKb: sizeKb })
      toast.success('Reporte Excel descargado', {
        description: `${configExcel.titulo} (${sizeKb} KB) exportado con hojas por sección.`,
      })
    } catch (err) {
      toast.error('Error al generar el archivo Excel', {
        description:
          err instanceof Error ? err.message : 'Intenta nuevamente en unos segundos.',
      })
    } finally {
      setExportingFormat(null)
    }
  }

  const handleRedownload = async (reporte: Reporte) => {
    setRedownloadingId(reporte.id)
    try {
      const data = await getReportPreviewData({
        parcelaId: reporte.configSnapshot.parcelaId,
        fechaInicio: reporte.configSnapshot.fechaInicio,
        fechaFin: reporte.configSnapshot.fechaFin,
        escenariosIds: reporte.configSnapshot.escenariosIds,
      })
      if (reporte.formato === 'excel') {
        exportReportToExcel(reporte.configSnapshot, data)
      } else {
        exportSummaryPdfFromData(reporte.configSnapshot, data)
      }
      toast.success('Reporte re-descargado', {
        description: `${reporte.titulo} (${reporte.formato.toUpperCase()})`,
      })
    } catch (err) {
      toast.error('No se pudo re-descargar el reporte', {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setRedownloadingId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Constructor de Reportes Técnicos
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Genera y descarga informes topográficos, climáticos e hidrológicos en PDF o Excel · RF-10
        </p>
      </div>

      {/* Layout principal + panel lateral */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Columna principal: Stepper + pasos */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          <ReportStepper currentStep={step} onStepClick={(s) => setStep(s)} />

          {step === 1 && (
            <ReportStepType
              selectedType={selectedType}
              onSelect={handleSelectType}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <ReportStepParams
              tipo={selectedType}
              defaultValues={params}
              parcelas={parcelas}
              escenarios={escenarios}
              isLoadingCatalogs={loadingParcelas || loadingEscenarios}
              onBack={() => setStep(1)}
              onSubmit={handleSubmitParams}
            />
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* Barra de acciones de descarga (RF-10.8) */}
              <Card>
                <CardHeader className="py-3.5 px-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Printer className="h-4 w-4 text-primary" />
                        Paso 3 · Vista previa del documento A4
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Revisa la portada, índice, secciones y aviso RF-10.7 antes de exportar.
                      </CardDescription>
                    </div>

                    <div className="flex items-center flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setStep(2)}
                        disabled={exportingFormat !== null}
                        className="gap-1.5"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Parámetros
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadExcel}
                        disabled={loadingPreview || !previewData || exportingFormat !== null}
                        className="gap-1.5"
                      >
                        {exportingFormat === 'excel' ? (
                          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                        ) : (
                          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                        )}
                        {exportingFormat === 'excel' ? 'Generando Excel…' : 'Descargar Excel'}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        onClick={handleDownloadPdf}
                        disabled={loadingPreview || !previewData || exportingFormat !== null}
                        className="gap-1.5"
                      >
                        {exportingFormat === 'pdf' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                        {exportingFormat === 'pdf' ? 'Generando PDF…' : 'Descargar PDF'}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              {/* Documento A4 en vivo */}
              {loadingPreview ? (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-56 w-full" />
                  </CardContent>
                </Card>
              ) : errorPreview || !previewData ? (
                <Card>
                  <CardContent className="pt-6">
                    <ErrorState
                      title="No se pudo generar la vista previa"
                      message="Ocurrió un error al recopilar los datos del reporte."
                      retry={() => refetchPreview()}
                    />
                  </CardContent>
                </Card>
              ) : (
                <ReportPreviewDocument
                  ref={previewRef}
                  config={activeConfig}
                  data={previewData}
                  authorRole={role}
                />
              )}
            </div>
          )}
        </div>

        {/* Panel lateral: Reportes generados recientemente */}
        <div className="xl:col-span-4">
          <RecentReportsSidebar
            reportes={reportesRecientes}
            isLoading={loadingReportes}
            isError={errorReportes}
            downloadingId={redownloadingId}
            onRetry={() => refetchReportes()}
            onRedownload={handleRedownload}
          />
        </div>
      </div>
    </div>
  )
}
