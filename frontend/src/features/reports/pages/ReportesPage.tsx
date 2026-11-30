import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, FileSpreadsheet, FileText, Loader2, Printer } from 'lucide-react';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { parcelToComparison } from '@/features/comparison/services/comparisonService';
import { useEscenariosPorTipo } from '@/features/comparison/hooks/useComparison';
import { useUiStore } from '@/shared/stores/useUiStore';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { Button } from '@/shared/components/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import {
  DemoModeBanner,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { useReportes, useReportPreview, useGenerarReporte } from '../hooks/useReports';
import { getReportPreviewData } from '../services/reportsService';
import { getDefaultReportDateRange, getReportTypeMeta } from '../lib/reportCatalog';
import {
  exportReportToExcel,
  exportReportToPdf,
  exportSummaryPdfFromData,
} from '../lib/reportExporters';
import { ReportStepper } from '../components/ReportStepper';
import { ReportStepType } from '../components/ReportStepType';
import { ReportStepParams } from '../components/ReportStepParams';
import { ReportPreviewDocument } from '../components/ReportPreviewDocument';
import { RecentReportsSidebar } from '../components/RecentReportsSidebar';
import type { ConfigReporte, Reporte, TipoReporte } from '../types';
import type { ReportParamsFormData } from '../schemas';

export function ReportesPage() {
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);
  const { roleLabel } = useUserRole();
  const previewRef = useRef<HTMLDivElement>(null);

  const { data: rawParcels = [], isLoading: loadingParcelas } = useParcelsQuery();
  const parcelas = useMemo(() => rawParcels.map(parcelToComparison), [rawParcels]);
  const { data: escenarios = [], isLoading: loadingEscenarios } =
    useEscenariosPorTipo('intensidad');

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedType, setSelectedType] = useState<TipoReporte>('completo');

  const defaultRange = useMemo(() => getDefaultReportDateRange(), []);
  const initialParcelId = activeParcelId || parcelas[0]?.id || 'parc-001';
  const initialParcelName =
    parcelas.find((p) => p.id === initialParcelId)?.nombre ?? 'Rancho San Rafael — Lote El Porvenir';

  const [params, setParams] = useState<ReportParamsFormData>(() => ({
    parcelaId: initialParcelId,
    fechaInicio: defaultRange.fechaInicio,
    fechaFin: defaultRange.fechaFin,
    escenariosIds: ['int-baja', 'int-media', 'int-alta'],
    incluirMapas: true,
    incluirGraficas: true,
    incluirEstadisticas: true,
    incluirTablas: true,
    titulo: `Reporte Completo · ${initialParcelName}`,
    observaciones: '',
  }));

  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'excel' | null>(null);
  const [redownloadingId, setRedownloadingId] = useState<string | null>(null);

  const {
    data: reportesRecientes = [],
    isLoading: loadingReportes,
    isError: errorReportes,
    refetch: refetchReportes,
  } = useReportes();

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
  );

  const generarReporteMutation = useGenerarReporte();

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
  );

  const handleSelectType = (tipo: TipoReporte) => {
    setSelectedType(tipo);
    const meta = getReportTypeMeta(tipo);
    const parcela = parcelas.find((p) => p.id === params.parcelaId) ?? parcelas[0];
    setParams((prev) => ({
      ...prev,
      parcelaId: parcela?.id ?? prev.parcelaId,
      titulo: `${meta.nombre}${parcela ? ` · ${parcela.nombre}` : ''}`,
    }));
  };

  const handleSubmitParams = (data: ReportParamsFormData) => {
    setParams(data);
    if (data.parcelaId !== activeParcelId) {
      setActiveParcelId(data.parcelaId);
    }
    setStep(3);
  };

  const handleDownloadPdf = async () => {
    if (!previewRef.current || !previewData) return;
    setExportingFormat('pdf');
    try {
      const configPdf: ConfigReporte = { ...activeConfig, formato: 'pdf' };
      const sizeKb = await exportReportToPdf(previewRef.current, configPdf);
      await generarReporteMutation.mutateAsync({ config: configPdf, tamanoKb: sizeKb });
      addToast(`Reporte PDF descargado (${sizeKb} KB).`, 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Error al generar el reporte PDF.',
        'error',
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDownloadExcel = async () => {
    if (!previewData) return;
    setExportingFormat('excel');
    try {
      const configExcel: ConfigReporte = { ...activeConfig, formato: 'excel' };
      const sizeKb = exportReportToExcel(configExcel, previewData);
      await generarReporteMutation.mutateAsync({ config: configExcel, tamanoKb: sizeKb });
      addToast(`Reporte Excel descargado (${sizeKb} KB) con hojas por sección.`, 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Error al generar el archivo Excel.',
        'error',
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const handleRedownload = async (reporte: Reporte) => {
    setRedownloadingId(reporte.id);
    try {
      const data = await getReportPreviewData({
        parcelaId: reporte.configSnapshot.parcelaId,
        fechaInicio: reporte.configSnapshot.fechaInicio,
        fechaFin: reporte.configSnapshot.fechaFin,
        escenariosIds: reporte.configSnapshot.escenariosIds,
      });
      if (reporte.formato === 'excel') {
        exportReportToExcel(reporte.configSnapshot, data);
      } else {
        exportSummaryPdfFromData(reporte.configSnapshot, data);
      }
      addToast(`Reporte "${reporte.titulo}" (${reporte.formato.toUpperCase()}) descargado.`, 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'No se pudo re-descargar el reporte.',
        'error',
      );
    } finally {
      setRedownloadingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Constructor de Reportes Técnicos
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Genera y descarga informes topográficos, climáticos e hidrológicos en PDF o Excel · RF-10
          </p>
        </div>

        <DemoModeBanner />

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <div className="min-w-0 space-y-5 xl:col-span-8">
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
                <Card>
                  <CardHeader className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Printer className="h-4 w-4 text-hydro" />
                          Paso 3 · Vista previa del documento A4
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-xs">
                          Revisa la portada, índice, secciones y aviso RF-10.7 antes de exportar.
                        </CardDescription>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setStep(2)}
                          disabled={exportingFormat !== null}
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Parámetros
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleDownloadExcel()}
                          disabled={loadingPreview || !previewData || exportingFormat !== null}
                        >
                          {exportingFormat === 'excel' ? (
                            <Loader2 className="h-4 w-4 animate-spin text-brand-secondary" />
                          ) : (
                            <FileSpreadsheet className="h-4 w-4 text-brand-secondary" />
                          )}
                          {exportingFormat === 'excel' ? 'Generando Excel…' : 'Descargar Excel'}
                        </Button>

                        <Button
                          variant="hydro"
                          size="sm"
                          onClick={() => void handleDownloadPdf()}
                          disabled={loadingPreview || !previewData || exportingFormat !== null}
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

                {loadingPreview ? (
                  <Card>
                    <CardContent className="p-6">
                      <LoadingSkeleton rows={8} />
                    </CardContent>
                  </Card>
                ) : errorPreview || !previewData ? (
                  <ErrorState
                    title="No se pudo generar la vista previa"
                    description="Ocurrió un error al recopilar los datos del reporte."
                    onRetry={() => void refetchPreview()}
                  />
                ) : (
                  <ReportPreviewDocument
                    ref={previewRef}
                    config={activeConfig}
                    data={previewData}
                    authorRole={roleLabel}
                  />
                )}
              </div>
            )}
          </div>

          <div className="xl:col-span-4">
            <RecentReportsSidebar
              reportes={reportesRecientes}
              isLoading={loadingReportes}
              isError={errorReportes}
              downloadingId={redownloadingId}
              onRetry={() => void refetchReportes()}
              onRedownload={(r) => void handleRedownload(r)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
