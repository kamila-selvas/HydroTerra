import { ClipboardList, CloudRain } from 'lucide-react';
import {
  useStations,
  useParcelas,
  useEventos,
  useCrearEvento,
} from '../hooks/useStations';
import { EventoLluviaForm } from '../components/EventoLluviaForm';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { ReadOnlyNotice } from '@/shared/components/ReadOnlyNotice';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import type { EventoLluviaFormData } from '../schemas';

export function RegistroPage() {
  const { role, canWrite } = useUserRole();
  const addToast = useUiStore((s) => s.addToast);

  const { data: estaciones = [], isLoading: loadingEst } = useStations();
  const { data: parcelas = [], isLoading: loadingPar } = useParcelas();
  const {
    data: eventos = [],
    isLoading: loadingEvt,
    isError: errorEvt,
    refetch: refetchEvt,
  } = useEventos({ limit: 10 });
  const crearEvento = useCrearEvento();

  const handleSave = async (
    data: EventoLluviaFormData,
    registerAnother: boolean,
  ): Promise<boolean> => {
    try {
      const creado = await crearEvento.mutateAsync(data);
      addToast(
        `Evento guardado: ${creado.estacionNombre} · ${formatNumber(creado.precipitacion_mm, 1)} mm (${formatNumber(creado.duracion_h, 2)} h)${
          registerAnother ? '. Listo para capturar otro.' : '.'
        }`,
        'success',
      );
      return true;
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'No se pudo guardar el evento de lluvia.',
        'error',
      );
      return false;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1120px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Registro de Lluvia
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Captura manual de eventos de precipitación medida · RF-04
          </p>
        </div>

        <DemoModeBanner />

        {!canWrite && <ReadOnlyNotice role={role} actionLabel="registrar eventos de lluvia" />}

        <Card className={!canWrite ? 'pointer-events-none select-none opacity-65' : undefined}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <CloudRain className="h-4 w-4 text-hydro" />
              Nuevo evento de precipitación
            </CardTitle>
            <CardDescription>
              Registra los datos medidos en pluviómetro o estación meteorológica. Los campos con{' '}
              <span className="text-status-error">*</span> son obligatorios.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EventoLluviaForm
              estaciones={estaciones}
              parcelas={parcelas}
              isLoadingCatalogs={loadingEst || loadingPar}
              disabled={!canWrite}
              isSubmitting={crearEvento.isPending}
              onSave={handleSave}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardList className="h-4 w-4 text-hydro" />
              Últimos 10 eventos registrados
            </CardTitle>
            <CardDescription>
              Historial reciente actualizado automáticamente al guardar un nuevo evento.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {loadingEvt ? (
              <div className="p-4">
                <LoadingSkeleton rows={5} />
              </div>
            ) : errorEvt ? (
              <div className="p-4">
                <ErrorState
                  description="No se pudieron cargar los eventos recientes."
                  onRetry={() => void refetchEvt()}
                />
              </div>
            ) : !eventos.length ? (
              <div className="p-4">
                <EmptyState
                  title="Sin eventos registrados"
                  description="Registra manualmente el primer evento de lluvia usando el formulario superior."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-light bg-surface-subtle text-xs font-bold text-ink-secondary">
                      <th className="px-4 py-3 text-left">Estación</th>
                      <th className="px-4 py-3 text-left">Inicio</th>
                      <th className="px-4 py-3 text-left">Fin</th>
                      <th className="px-4 py-3 text-right">Duración</th>
                      <th className="px-4 py-3 text-right">Precip.</th>
                      <th className="px-4 py-3 text-right">Int. máx.</th>
                      <th className="px-4 py-3 text-left">Procedencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light">
                    {eventos.slice(0, 10).map((evt) => (
                      <tr key={evt.id} className="transition-colors hover:bg-surface-subtle/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold leading-tight text-ink-primary">
                            {evt.estacionNombre}
                          </p>
                          {evt.parcelaNombre && (
                            <p className="mt-0.5 text-xs text-ink-secondary">{evt.parcelaNombre}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                          {formatDateTime(evt.fechaInicio)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                          {formatDateTime(evt.fechaFin)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-primary">
                          {formatNumber(evt.duracion_h, 2)} h
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-hydro">
                          {formatNumber(evt.precipitacion_mm, 1)} mm
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-primary">
                          {formatNumber(evt.intensidadMax_mmh, 1)} mm/h
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <ProvenanceBadge provenance={evt.fuente} isDemo={ENV_CONFIG.useMocks} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
