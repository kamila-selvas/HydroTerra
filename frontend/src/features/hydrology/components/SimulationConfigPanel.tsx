import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Lock, MapPinned, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { Parcel } from '@/shared/types/domain.types';
import { Button } from '@/shared/components/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/Card';
import { FormField, Input } from '@/shared/components/FormControls';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import { sugerirParametrosParcela } from '../lib/hydrology';
import { simulationFormSchema, type SimulationFormValues } from '../schemas';
import type { MetodoSimulacion, SimulationParams } from '../types';

interface SimulationConfigPanelProps {
  activeParcel: Parcel | null;
  isLoadingParcel: boolean;
  canSimulate: boolean;
  isRunning: boolean;
  loadedConfig: { parcelaId: string; params: SimulationParams; version: number } | null;
  onExecute: (values: SimulationFormValues) => void;
}

const METHOD_OPTIONS: {
  value: MetodoSimulacion;
  label: string;
  formulaHint: string;
}[] = [
  {
    value: 'SCS-CN',
    label: 'SCS-CN',
    formulaHint: 'Número de curva (S, Ia y lámina Q)',
  },
  {
    value: 'Racional',
    label: 'Método Racional',
    formulaHint: 'Coeficiente C y caudal pico Qp',
  },
];

export function SimulationConfigPanel({
  activeParcel,
  isLoadingParcel,
  canSimulate,
  isRunning,
  loadedConfig,
  onExecute,
}: SimulationConfigPanelProps) {
  const suggested = activeParcel
    ? sugerirParametrosParcela(activeParcel)
    : { cn: 75, coeficienteC: 0.4 };

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SimulationFormValues>({
    resolver: zodResolver(simulationFormSchema),
    mode: 'onBlur',
    defaultValues: {
      metodo: 'SCS-CN',
      precipitacion_mm: 75,
      intensidad_mmh: 25,
      duracion_h: 3,
      cn: suggested.cn,
      coeficienteC: suggested.coeficienteC,
      area_ha: activeParcel?.areaHa ?? 0,
    },
  });

  // Recarga parámetros exactos cuando el usuario hace clic en una fila del historial
  const loadedParcelRef = useRef<string | null>(null);
  useEffect(() => {
    if (!loadedConfig) return;
    loadedParcelRef.current = loadedConfig.parcelaId;
    const { params } = loadedConfig;
    reset({
      metodo: params.metodo,
      precipitacion_mm: params.precipitacion_mm,
      intensidad_mmh: params.intensidad_mmh,
      duracion_h: params.duracion_h,
      cn: params.cn,
      coeficienteC: params.coeficienteC,
      area_ha: params.area_ha,
    });
  }, [loadedConfig, reset]);

  // Sincroniza área y parámetros sugeridos cuando el usuario cambia la parcela activa en el header
  const activeParcelId = activeParcel?.id;
  const activeParcelAreaHa = activeParcel?.areaHa;
  useEffect(() => {
    if (!activeParcel || !activeParcelId || activeParcelAreaHa === undefined) return;
    setValue('area_ha', activeParcelAreaHa, { shouldValidate: true });
    if (loadedParcelRef.current === activeParcelId) {
      loadedParcelRef.current = null;
      return;
    }
    const nextSuggested = sugerirParametrosParcela(activeParcel);
    setValue('cn', nextSuggested.cn, { shouldValidate: true });
    setValue('coeficienteC', nextSuggested.coeficienteC, { shouldValidate: true });
    // Solo reaccionar a cambios de parcela activa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeParcelId, activeParcelAreaHa]);

  const metodoActual = watch('metodo');
  const precipitacion = watch('precipitacion_mm');
  const duracion = watch('duracion_h');
  const intensidadMedia =
    Number.isFinite(precipitacion) && Number.isFinite(duracion) && duracion > 0
      ? precipitacion / duracion
      : null;

  const isDisabled = !canSimulate || isRunning || !activeParcel;

  const handleResetToParcel = () => {
    if (!activeParcel) return;
    const base = sugerirParametrosParcela(activeParcel);
    reset({
      metodo: 'SCS-CN',
      precipitacion_mm: 75,
      intensidad_mmh: 25,
      duracion_h: 3,
      cn: base.cn,
      coeficienteC: base.coeficienteC,
      area_ha: activeParcel.areaHa,
    });
  };

  return (
    <Card className="h-fit">
      <CardHeader className="border-b border-border-light pb-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="h-4 w-4 text-hydro" aria-hidden="true" />
              Configuración de simulación
            </CardTitle>
            <CardDescription className="mt-1">
              Define el método hidrológico y los parámetros del evento de diseño.
            </CardDescription>
          </div>
          {canSimulate && activeParcel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetToParcel}
              disabled={isRunning}
              title="Restablecer parámetros sugeridos de la parcela activa"
              className="shrink-0 px-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Sugeridos
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Resumen de la parcela activa controlada desde el selector global del header */}
        {isLoadingParcel ? (
          <LoadingSkeleton rows={2} />
        ) : activeParcel ? (
          <div className="rounded-md border border-border-light bg-surface-subtle/75 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-hydro">
              <MapPinned className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Parcela activa (selector global)
            </div>
            <p className="mt-1 text-sm font-bold text-ink-primary">{activeParcel.name}</p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {activeParcel.municipality} · {activeParcel.agronomy.soilType} (
              {activeParcel.agronomy.texture}) · {activeParcel.agronomy.vegetativeCoverPercent}%
              cobertura
            </p>
          </div>
        ) : (
          <div className="rounded-md border border-[#D97706] bg-status-warning-bg p-3 text-xs text-status-warning">
            No hay una parcela activa seleccionada en la barra superior.
          </div>
        )}

        <form onSubmit={handleSubmit(onExecute)} noValidate className="space-y-4">
          {/* Método hidrológico */}
          <FormField
            label="Método hidrológico"
            required
            error={errors.metodo?.message}
            hint={
              metodoActual === 'SCS-CN'
                ? 'Calcula retención S, abstracción Ia = 0.2·S y lámina Q por SCS-CN.'
                : 'Estima escurrimiento Q = C·P y caudal pico Qp = (C·I·A)/360.'
            }
          >
            <div
              role="radiogroup"
              aria-label="Método hidrológico"
              className="grid grid-cols-2 gap-1.5 rounded-md border border-border-interactive bg-surface-subtle p-1"
            >
              {METHOD_OPTIONS.map((opt) => {
                const selected = metodoActual === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={isDisabled}
                    onClick={() => setValue('metodo', opt.value, { shouldValidate: true })}
                    className={cn(
                      'rounded px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-65',
                      selected
                        ? 'bg-brand-secondary text-white shadow-sm'
                        : 'text-ink-primary hover:bg-surface-card',
                    )}
                  >
                    <div className="text-xs font-bold leading-tight">{opt.label}</div>
                    <div
                      className={cn(
                        'mt-0.5 text-[11px] leading-tight',
                        selected ? 'text-white/90' : 'text-ink-secondary',
                      )}
                    >
                      {opt.formulaHint}
                    </div>
                  </button>
                );
              })}
            </div>
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              label="Precipitación (P)"
              htmlFor="sim-precipitacion"
              required
              error={errors.precipitacion_mm?.message}
              hint="Lámina total del evento"
            >
              <Input
                id="sim-precipitacion"
                type="number"
                step="0.5"
                min="0.1"
                max="1000"
                unit="mm"
                disabled={isDisabled}
                hasError={Boolean(errors.precipitacion_mm)}
                {...register('precipitacion_mm', { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              label="Duración"
              htmlFor="sim-duracion"
              required
              error={errors.duracion_h?.message}
              hint="Duración de la tormenta"
            >
              <Input
                id="sim-duracion"
                type="number"
                step="0.25"
                min="0.25"
                max="72"
                unit="h"
                disabled={isDisabled}
                hasError={Boolean(errors.duracion_h)}
                {...register('duracion_h', { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            label="Intensidad de diseño (I)"
            htmlFor="sim-intensidad"
            required
            error={errors.intensidad_mmh?.message}
            hint={
              intensidadMedia !== null
                ? `Intensidad media del evento (P/D): ${formatNumber(intensidadMedia, 1)} mm/h`
                : 'Intensidad máxima o media para el cálculo de caudal pico Qp.'
            }
          >
            <Input
              id="sim-intensidad"
              type="number"
              step="0.5"
              min="0.1"
              max="500"
              unit="mm/h"
              disabled={isDisabled}
              hasError={Boolean(errors.intensidad_mmh)}
              {...register('intensidad_mmh', { valueAsNumber: true })}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              label="Número de curva (CN)"
              htmlFor="sim-cn"
              required
              error={errors.cn?.message}
              hint="Rango válido: 30 – 100"
            >
              <Input
                id="sim-cn"
                type="number"
                step="1"
                min="30"
                max="100"
                disabled={isDisabled}
                hasError={Boolean(errors.cn)}
                {...register('cn', { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              label="Coef. escorrentía (C)"
              htmlFor="sim-coef-c"
              required
              error={errors.coeficienteC?.message}
              hint="Rango válido: 0.01 – 1.00"
            >
              <Input
                id="sim-coef-c"
                type="number"
                step="0.01"
                min="0.01"
                max="1"
                disabled={isDisabled}
                hasError={Boolean(errors.coeficienteC)}
                {...register('coeficienteC', { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            label="Área de la parcela (A)"
            htmlFor="sim-area"
            required
            error={errors.area_ha?.message}
            hint="Sincronizada automáticamente con la parcela activa del encabezado."
          >
            <Input
              id="sim-area"
              type="number"
              step="0.01"
              unit="ha"
              readOnly
              disabled
              hasError={Boolean(errors.area_ha)}
              {...register('area_ha', { valueAsNumber: true })}
            />
          </FormField>

          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isDisabled}
              className="w-full"
            >
              {isRunning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Ejecutando simulación...
                </>
              ) : !canSimulate ? (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Solo analista o administrador
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Ejecutar simulación
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
