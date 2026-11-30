import { useEffect, useMemo, useRef, useState } from 'react';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { DemoModeBanner, ErrorState } from '@/shared/components/StateFeedback';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import { formatNumber } from '@/shared/utils/formatters';
import { SimulationConfigPanel } from '../components/SimulationConfigPanel';
import { SimulationHistoryTable } from '../components/SimulationHistoryTable';
import {
  HydrologyReadOnlyNotice,
  SimulationDisclaimerBanner,
} from '../components/SimulationNotice';
import { SimulationResultsPanel } from '../components/SimulationResultsPanel';
import { useActiveSimulationStore } from '../hooks/useActiveSimulationStore';
import { useRunSimulation, useSimulationsHistory } from '../hooks/useHydrology';
import { etiquetaMetodo } from '../lib/hydrology';
import type { SimulationFormValues } from '../schemas';
import type { SimulationParams, SimulationRecord, SimulationRequestPayload } from '../types';

export function SimulationPage() {
  const { role, isAdmin, isAnalyst, user } = useUserRole();
  const canSimulate = isAdmin || isAnalyst;

  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);
  const storedSimulationId = useActiveSimulationStore((s) => s.activeSimulationId);
  const setStoredSimulationId = useActiveSimulationStore((s) => s.setActiveSimulationId);

  const {
    data: parcels = [],
    isLoading: loadingParcels,
    isError: errorParcels,
    refetch: refetchParcels,
  } = useParcelsQuery();

  const {
    data: history = [],
    isLoading: loadingHistory,
    isError: errorHistory,
    refetch: refetchHistory,
  } = useSimulationsHistory();

  const runSimulation = useRunSimulation();

  const [selectedSimulation, setSelectedSimulation] = useState<SimulationRecord | null>(null);
  const [loadedConfig, setLoadedConfig] = useState<{
    parcelaId: string;
    params: SimulationParams;
    version: number;
  } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const lastPayloadRef = useRef<SimulationRequestPayload | null>(null);
  const hasAutoSelectedRef = useRef(false);

  const activeParcel = useMemo(
    () => parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null,
    [parcels, activeParcelId],
  );

  // Carga inicialmente la simulación activa compartida o la más reciente de la parcela activa
  useEffect(() => {
    if (hasAutoSelectedRef.current || history.length === 0) return;
    const byStored = storedSimulationId
      ? history.find((item) => item.id === storedSimulationId)
      : undefined;
    const match =
      byStored ??
      (activeParcel
        ? history.find((item) => item.parcelaId === activeParcel.id) ?? history[0]
        : history[0]);
    if (match) {
      hasAutoSelectedRef.current = true;
      setSelectedSimulation(match);
      setStoredSimulationId(match.id);
    }
  }, [history, activeParcel, storedSimulationId, setStoredSimulationId]);

  const executePayload = async (payload: SimulationRequestPayload) => {
    lastPayloadRef.current = payload;
    setRunError(null);
    try {
      const created = await runSimulation.mutateAsync(payload);
      setSelectedSimulation(created);
      setStoredSimulationId(created.id);
      addToast(
        `Simulación ${etiquetaMetodo(created.parametros.metodo)} completada: Q = ${formatNumber(created.laminaEscurrida_mm, 2)} mm · Qp = ${formatNumber(created.caudalPico_m3s, 3)} m³/s.`,
        'success',
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo completar la simulación hidrológica. Intenta nuevamente.';
      setRunError(message);
      addToast(message, 'error');
    }
  };

  const handleExecute = (values: SimulationFormValues) => {
    if (!canSimulate) {
      addToast('Solo el perfil Administrador o Analista hidrológico puede ejecutar simulaciones.', 'warning');
      return;
    }
    if (!activeParcel) {
      addToast('Selecciona una parcela activa en la barra superior antes de simular.', 'warning');
      return;
    }

    const payload: SimulationRequestPayload = {
      ...values,
      area_ha: activeParcel.areaHa,
      parcelaId: activeParcel.id,
      parcelaNombre: activeParcel.name,
      usuario: user?.fullName ?? 'Analista hidrológico',
    };

    void executePayload(payload);
  };

  const handleSelectHistory = (sim: SimulationRecord) => {
    setRunError(null);
    setSelectedSimulation(sim);
    setStoredSimulationId(sim.id);
    if (sim.parcelaId !== activeParcelId && parcels.some((p) => p.id === sim.parcelaId)) {
      setActiveParcelId(sim.parcelaId);
    }
    setLoadedConfig({
      parcelaId: sim.parcelaId,
      params: sim.parametros,
      version: Date.now(),
    });
    addToast(
      `Resultados recargados: ${sim.parcelaNombre} (${etiquetaMetodo(sim.parametros.metodo)} · P = ${formatNumber(sim.parametros.precipitacion_mm, 1)} mm).`,
      'info',
    );
  };

  const handleRetryRun = () => {
    if (lastPayloadRef.current) {
      void executePayload(lastPayloadRef.current);
    } else {
      setRunError(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Simulación Hidrológica
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Estimación de escurrimiento superficial, infiltración y caudal pico mediante SCS-CN y
            Método Racional sobre la parcela activa.
          </p>
        </div>

        <DemoModeBanner />
        <SimulationDisclaimerBanner />

        {!canSimulate && <HydrologyReadOnlyNotice role={role} />}

        {errorParcels && (
          <ErrorState
            title="No se pudo cargar la parcela activa"
            description="Ocurrió un error al consultar el catastro de parcelas. Intenta recargar."
            onRetry={() => void refetchParcels()}
          />
        )}

        {/* Layout principal: Configuración (izquierda) + Resultados (derecha) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 xl:col-span-4">
            <SimulationConfigPanel
              activeParcel={activeParcel}
              isLoadingParcel={loadingParcels}
              canSimulate={canSimulate}
              isRunning={runSimulation.isPending}
              loadedConfig={loadedConfig}
              onExecute={handleExecute}
            />
          </div>

          <div className="lg:col-span-7 xl:col-span-8">
            <SimulationResultsPanel
              result={selectedSimulation}
              isLoading={runSimulation.isPending || (loadingHistory && !selectedSimulation)}
              errorMessage={runError}
              onRetry={handleRetryRun}
            />
          </div>
        </div>

        {/* Historial de simulaciones con recarga al hacer clic */}
        <SimulationHistoryTable
          simulations={history}
          activeSimulationId={selectedSimulation?.id ?? null}
          activeParcelId={activeParcel?.id ?? null}
          isLoading={loadingHistory}
          isError={errorHistory}
          onRetry={() => void refetchHistory()}
          onSelectSimulation={handleSelectHistory}
        />
      </div>
    </div>
  );
}
