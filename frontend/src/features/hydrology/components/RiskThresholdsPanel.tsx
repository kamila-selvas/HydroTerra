import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/Card';
import { FormField, Input } from '@/shared/components/FormControls';
import { riskThresholdsSchema, type RiskThresholdsFormValues } from '../schemas';
import type { RiskThresholds } from '../types';

interface RiskThresholdsPanelProps {
  resetKey: string;
  thresholds: RiskThresholds;
  defaultThresholds: RiskThresholds;
  unidad: string;
  onChangeThresholds: (next: RiskThresholds) => void;
  onReset: () => void;
}

export function RiskThresholdsPanel({
  resetKey,
  thresholds,
  defaultThresholds,
  unidad,
  onChangeThresholds,
  onReset,
}: RiskThresholdsPanelProps) {
  const {
    register,
    watch,
    reset,
    trigger,
    formState: { errors },
  } = useForm<RiskThresholdsFormValues>({
    resolver: zodResolver(riskThresholdsSchema),
    mode: 'onChange',
    defaultValues: thresholds,
  });

  // Sincroniza el formulario únicamente al cambiar de pestaña o pulsar Restablecer
  useEffect(() => {
    reset(thresholds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  // Reclasifica en vivo en cuanto los 4 umbrales cumplen validación Zod
  useEffect(() => {
    const subscription = watch((vals) => {
      const parsed = riskThresholdsSchema.safeParse({
        bajoMin: Number(vals.bajoMin),
        moderadoMin: Number(vals.moderadoMin),
        altoMin: Number(vals.altoMin),
        muyAltoMin: Number(vals.muyAltoMin),
      });
      if (parsed.success) {
        const next = parsed.data;
        if (
          next.bajoMin !== thresholds.bajoMin ||
          next.moderadoMin !== thresholds.moderadoMin ||
          next.altoMin !== thresholds.altoMin ||
          next.muyAltoMin !== thresholds.muyAltoMin
        ) {
          onChangeThresholds(next);
        }
      } else {
        void trigger();
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, thresholds, onChangeThresholds, trigger]);

  const isDefault =
    thresholds.bajoMin === defaultThresholds.bajoMin &&
    thresholds.moderadoMin === defaultThresholds.moderadoMin &&
    thresholds.altoMin === defaultThresholds.altoMin &&
    thresholds.muyAltoMin === defaultThresholds.muyAltoMin;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm">
              <SlidersHorizontal className="h-4 w-4 text-hydro" aria-hidden="true" />
              Umbrales de reclasificación
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              Ajusta los cortes ({unidad}) para reclasificar el mapa y las estadísticas en vivo.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isDefault}
            onClick={onReset}
            className="shrink-0 px-2 text-xs"
            title="Restablecer umbrales predeterminados"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restablecer
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <FormField
            label="Bajo (≥)"
            htmlFor="thr-bajo"
            error={errors.bajoMin?.message}
          >
            <Input
              id="thr-bajo"
              type="number"
              step="0.5"
              min="0.1"
              unit={unidad}
              hasError={Boolean(errors.bajoMin)}
              {...register('bajoMin', { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="Moderado (≥)"
            htmlFor="thr-moderado"
            error={errors.moderadoMin?.message}
          >
            <Input
              id="thr-moderado"
              type="number"
              step="0.5"
              min="0.2"
              unit={unidad}
              hasError={Boolean(errors.moderadoMin)}
              {...register('moderadoMin', { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="Alto (≥)"
            htmlFor="thr-alto"
            error={errors.altoMin?.message}
          >
            <Input
              id="thr-alto"
              type="number"
              step="0.5"
              min="0.3"
              unit={unidad}
              hasError={Boolean(errors.altoMin)}
              {...register('altoMin', { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="Muy alto (≥)"
            htmlFor="thr-muy-alto"
            error={errors.muyAltoMin?.message}
          >
            <Input
              id="thr-muy-alto"
              type="number"
              step="0.5"
              min="0.4"
              unit={unidad}
              hasError={Boolean(errors.muyAltoMin)}
              {...register('muyAltoMin', { valueAsNumber: true })}
            />
          </FormField>
        </div>
      </CardContent>
    </Card>
  );
}
