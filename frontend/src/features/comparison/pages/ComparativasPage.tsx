import { useEffect, useMemo, useState } from 'react';
import { BarChart3, History, MapPinned, SlidersHorizontal } from 'lucide-react';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { useUiStore } from '@/shared/stores/useUiStore';
import { Card, CardContent } from '@/shared/components/Card';
import { Select } from '@/shared/components/FormControls';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/Tabs';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import { parcelToComparison } from '../services/comparisonService';
import {
  useEscenariosPorTipo,
  useComparativaData,
  useSimulacionesHistorial,
} from '../hooks/useComparison';
import { ComparisonNotice } from '../components/ComparisonNotice';
import { ScenarioSelector } from '../components/ScenarioSelector';
import { ComparisonTable } from '../components/ComparisonTable';
import { ComparisonCharts } from '../components/ComparisonCharts';
import { FlowPathChangesPanel } from '../components/FlowPathChangesPanel';
import { SimulationHistoryTab } from '../components/SimulationHistoryTab';
import type { EscenarioLluvia, SimulacionHistorial, TipoComparacion } from '../types';

const TIPO_OPTIONS: { value: TipoComparacion; label: string }[] = [
  { value: 'intensidad', label: 'Por intensidad (baja/media/alta)' },
  { value: 'fechas', label: 'Por fechas' },
  { value: 'periodos', label: 'Por periodos agrícolas' },
];

export function ComparativasPage() {
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);

  const [activeTab, setActiveTab] = useState<'comparativa' | 'historial'>('comparativa');
  const [tipoComparacion, setTipoComparacion] = useState<TipoComparacion>('intensidad');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customScenarios, setCustomScenarios] = useState<EscenarioLluvia[]>([]);

  const {
    data: rawParcels = [],
    isLoading: loadingParcelas,
    isError: errorParcelas,
    refetch: refetchParcelas,
  } = useParcelsQuery();

  const parcelas = useMemo(() => rawParcels.map(parcelToComparison), [rawParcels]);
  const effectiveParcelId = activeParcelId || parcelas[0]?.id || 'parc-001';

  const {
    data: catalogEscenarios = [],
    isLoading: loadingEscenarios,
    isError: errorEscenarios,
    refetch: refetchEscenarios,
  } = useEscenariosPorTipo(tipoComparacion);

  const {
    data: simulaciones = [],
    isLoading: loadingHistorial,
    isError: errorHistorial,
    refetch: refetchHistorial,
  } = useSimulacionesHistorial();

  const escenariosDisponibles = useMemo(() => {
    const map = new Map<string, EscenarioLluvia>();
    catalogEscenarios.forEach((e) => map.set(e.id, e));
    customScenarios.forEach((e) => {
      if (!map.has(e.id)) map.set(e.id, e);
    });
    return Array.from(map.values());
  }, [catalogEscenarios, customScenarios]);

  useEffect(() => {
    if (catalogEscenarios.length === 0) return;
    setSelectedIds((prev) => {
      const validCustom = prev.filter((id) => customScenarios.some((c) => c.id === id));
      const defaults = catalogEscenarios.slice(0, 3).map((e) => e.id);
      return [...defaults, ...validCustom].slice(0, 4);
    });
  }, [catalogEscenarios, customScenarios]);

  const selectedEscenarios = useMemo(
    () =>
      selectedIds
        .map((id) => escenariosDisponibles.find((e) => e.id === id))
        .filter((e): e is EscenarioLluvia => Boolean(e)),
    [selectedIds, escenariosDisponibles],
  );

  const {
    data: comparativa,
    isLoading: loadingComparativa,
    isError: errorComparativa,
    refetch: refetchComparativa,
  } = useComparativaData(effectiveParcelId, selectedEscenarios);

  const parcelaActual = useMemo(
    () => parcelas.find((p) => p.id === effectiveParcelId) ?? parcelas[0],
    [parcelas, effectiveParcelId],
  );

  const handleToggleScenario = (esc: EscenarioLluvia) => {
    setSelectedIds((prev) => {
      if (prev.includes(esc.id)) {
        if (prev.length <= 2) {
          addToast('Selecciona al menos 2 escenarios para comparar.', 'info');
        }
        return prev.filter((id) => id !== esc.id);
      }
      if (prev.length >= 4) {
        addToast('Máximo 4 escenarios en simultáneo. Deselecciona uno primero.', 'warning');
        return prev;
      }
      return [...prev, esc.id];
    });
  };

  const handleAddFromHistory = (sim: SimulacionHistorial) => {
    if (selectedIds.includes(sim.escenarioId)) return;

    if (selectedIds.length >= 4) {
      addToast('Límite de 4 escenarios alcanzado. Deselecciona uno para agregar otro.', 'warning');
      return;
    }

    const nuevoEsc: EscenarioLluvia = {
      id: sim.escenarioId,
      nombre: sim.escenarioNombre,
      descripcion: `Agregado desde historial (${sim.metodo} · ${sim.usuario})`,
      tipo: tipoComparacion,
      etiqueta: `${sim.precipitacion_mm} mm`,
      precipitacion_mm: sim.precipitacion_mm,
      duracion_h: sim.duracion_h,
      intensidad_mmh: sim.intensidad_mmh,
      metodo: sim.metodo,
      fuente: 'estimado',
    };

    setCustomScenarios((prev) =>
      prev.some((c) => c.id === nuevoEsc.id) ? prev : [...prev, nuevoEsc],
    );
    setSelectedIds((prev) => (prev.includes(nuevoEsc.id) ? prev : [...prev, nuevoEsc.id]));

    if (sim.parcelaId !== effectiveParcelId && parcelas.some((p) => p.id === sim.parcelaId)) {
      setActiveParcelId(sim.parcelaId);
    }

    setActiveTab('comparativa');
    addToast(
      `Simulación "${sim.escenarioNombre}" (${formatNumber(sim.precipitacion_mm, 1)} mm) agregada a la comparación.`,
      'success',
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Comparativas de Escurrimiento
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Contraste hidrológico (SCS-CN / Racional) entre escenarios de lluvia · RF-09
          </p>
        </div>

        <DemoModeBanner />
        <ComparisonNotice />

        <Card>
          <CardContent className="space-y-4 p-4">
            {errorParcelas ? (
              <ErrorState
                title="No se pudieron cargar las parcelas"
                description="Intenta recargar el listado de parcelas."
                onRetry={() => void refetchParcelas()}
              />
            ) : (
              <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
                <div className="space-y-1.5 lg:col-span-5">
                  <label
                    htmlFor="comp-parcela"
                    className="flex items-center gap-1.5 text-sm font-semibold text-ink-primary"
                  >
                    <MapPinned className="h-3.5 w-3.5 text-hydro" />
                    Parcela activa
                  </label>
                  {loadingParcelas ? (
                    <LoadingSkeleton rows={1} />
                  ) : (
                    <Select
                      id="comp-parcela"
                      value={effectiveParcelId}
                      onChange={(e) => setActiveParcelId(e.target.value)}
                    >
                      {parcelas.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre} · {p.municipio} ({formatNumber(p.area_ha, 1)} ha · CN {p.cn})
                        </option>
                      ))}
                    </Select>
                  )}
                </div>

                <div className="space-y-1.5 lg:col-span-7">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-hydro" />
                    Tipo de comparación
                  </span>
                  <div
                    role="group"
                    aria-label="Tipo de comparación"
                    className="grid grid-cols-1 gap-0.5 rounded border border-border-interactive bg-surface-subtle p-0.5 sm:grid-cols-3"
                  >
                    {TIPO_OPTIONS.map((opt) => {
                      const active = tipoComparacion === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTipoComparacion(opt.value)}
                          className={cn(
                            'rounded px-2.5 py-2 text-xs font-semibold transition-colors',
                            active
                              ? 'bg-brand-secondary text-white shadow-sm'
                              : 'text-ink-secondary hover:text-ink-primary',
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {parcelaActual && !loadingParcelas && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border-light pt-2.5 text-xs text-ink-secondary">
                <span>
                  Área:{' '}
                  <strong className="text-ink-primary">
                    {formatNumber(parcelaActual.area_ha, 1)} ha
                  </strong>
                </span>
                <span>
                  Curve Number (CN): <strong className="text-ink-primary">{parcelaActual.cn}</strong>
                </span>
                <span>
                  Pendiente media:{' '}
                  <strong className="text-ink-primary">
                    {formatNumber(parcelaActual.pendiente_pct, 1)} %
                  </strong>
                </span>
                <span>
                  Suelo: <strong className="text-ink-primary">{parcelaActual.suelo}</strong>
                </span>
                <span>
                  Cobertura: <strong className="text-ink-primary">{parcelaActual.cobertura}</strong>
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'comparativa' | 'historial')}
        >
          <TabsList>
            <TabsTrigger value="comparativa" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Comparativa de escenarios
            </TabsTrigger>
            <TabsTrigger value="historial" className="gap-2">
              <History className="h-4 w-4" />
              Historial de simulaciones
            </TabsTrigger>
          </TabsList>

          <TabsContent value="comparativa" className="space-y-5">
            {errorEscenarios ? (
              <ErrorState
                title="Error al cargar escenarios"
                description="No se pudieron obtener los escenarios de lluvia."
                onRetry={() => void refetchEscenarios()}
              />
            ) : (
              <ScenarioSelector
                escenarios={escenariosDisponibles}
                selectedIds={selectedIds}
                isLoading={loadingEscenarios}
                onToggle={handleToggleScenario}
              />
            )}

            {selectedEscenarios.length < 2 ? (
              <EmptyState
                title="Selecciona al menos 2 escenarios"
                description="Activa entre 2 y 4 tarjetas de escenario en el panel superior para generar la tabla comparativa y las gráficas hidrológicas."
              />
            ) : errorComparativa ? (
              <ErrorState
                title="Error al calcular la comparativa"
                description="No se pudieron evaluar los escenarios seleccionados."
                onRetry={() => void refetchComparativa()}
              />
            ) : (
              <>
                <ComparisonTable
                  resultados={comparativa?.resultados ?? []}
                  isLoading={loadingComparativa || !comparativa}
                />
                <ComparisonCharts
                  resultados={comparativa?.resultados ?? []}
                  isLoading={loadingComparativa || !comparativa}
                />
                <FlowPathChangesPanel
                  cambios={comparativa?.cambiosRutas ?? []}
                  isLoading={loadingComparativa || !comparativa}
                />
              </>
            )}
          </TabsContent>

          <TabsContent value="historial">
            <SimulationHistoryTab
              simulaciones={simulaciones}
              isLoading={loadingHistorial}
              isError={errorHistorial}
              selectedScenarioIds={selectedIds}
              onRetry={() => void refetchHistorial()}
              onAddToComparison={handleAddFromHistory}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
