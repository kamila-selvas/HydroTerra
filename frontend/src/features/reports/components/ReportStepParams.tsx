import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select, Textarea } from '@/shared/components/FormControls';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { formatNumber } from '@/shared/utils/formatters';
import { reportParamsSchema, type ReportParamsFormData } from '../schemas';
import { getReportTypeMeta } from '../lib/reportCatalog';
import type { TipoReporte } from '../types';
import type { EscenarioLluvia, ParcelaComparison } from '@/features/comparison/types';

interface ReportStepParamsProps {
  tipo: TipoReporte;
  defaultValues: ReportParamsFormData;
  parcelas: ParcelaComparison[];
  escenarios: EscenarioLluvia[];
  isLoadingCatalogs: boolean;
  onBack: () => void;
  onSubmit: (data: ReportParamsFormData) => void;
}

export function ReportStepParams({
  tipo,
  defaultValues,
  parcelas,
  escenarios,
  isLoadingCatalogs,
  onBack,
  onSubmit,
}: ReportStepParamsProps) {
  const meta = getReportTypeMeta(tipo);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ReportParamsFormData>({
    resolver: zodResolver(reportParamsSchema),
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const selectedEscenarios = watch('escenariosIds') ?? [];

  const toggleEscenario = (id: string) => {
    const next = selectedEscenarios.includes(id)
      ? selectedEscenarios.filter((x) => x !== id)
      : [...selectedEscenarios, id];
    setValue('escenariosIds', next, { shouldValidate: true });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <SlidersHorizontal className="h-4 w-4 text-hydro" />
          Paso 2 · Parámetros del reporte ({meta.nombre})
        </CardTitle>
        <CardDescription>
          Define la parcela, periodo, escenarios hidrológicos y secciones que incluirá el documento.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isLoadingCatalogs ? (
          <LoadingSkeleton rows={5} />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <FormField
              label="Título del reporte"
              htmlFor="rep-titulo"
              error={errors.titulo?.message}
              required
            >
              <Input
                id="rep-titulo"
                hasError={!!errors.titulo}
                placeholder="Ej. Reporte Técnico Integral · Rancho San Rafael"
                {...register('titulo')}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField
                label="Parcela"
                htmlFor="rep-parcela"
                error={errors.parcelaId?.message}
                required
              >
                <Select id="rep-parcela" hasError={!!errors.parcelaId} {...register('parcelaId')}>
                  {parcelas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({formatNumber(p.area_ha, 1)} ha)
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label="Fecha inicio"
                htmlFor="rep-inicio"
                error={errors.fechaInicio?.message}
                required
              >
                <Input
                  id="rep-inicio"
                  type="date"
                  hasError={!!errors.fechaInicio}
                  {...register('fechaInicio')}
                />
              </FormField>

              <FormField
                label="Fecha fin"
                htmlFor="rep-fin"
                error={errors.fechaFin?.message}
                required
              >
                <Input
                  id="rep-fin"
                  type="date"
                  hasError={!!errors.fechaFin}
                  {...register('fechaFin')}
                />
              </FormField>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-ink-primary">
                Escenarios de lluvia a incluir <span className="text-status-error">*</span>
              </span>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {escenarios.map((esc) => {
                  const checked = selectedEscenarios.includes(esc.id);
                  return (
                    <label
                      key={esc.id}
                      className="flex cursor-pointer items-start gap-2.5 rounded border border-border-subtle p-3 transition-colors hover:bg-surface-subtle/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEscenario(esc.id)}
                        className="mt-0.5 h-4 w-4 accent-brand-secondary"
                      />
                      <div className="text-xs">
                        <p className="font-bold text-ink-primary">{esc.nombre}</p>
                        <p className="text-ink-secondary">
                          {formatNumber(esc.precipitacion_mm, 0)} mm ·{' '}
                          {formatNumber(esc.duracion_h, 1)} h ·{' '}
                          {formatNumber(esc.intensidad_mmh, 1)} mm/h
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
              {errors.escenariosIds && (
                <p role="alert" className="text-xs font-semibold text-status-error">
                  {errors.escenariosIds.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-ink-primary">
                Secciones a incluir <span className="text-status-error">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="flex cursor-pointer items-center gap-2 rounded border border-border-subtle px-3 py-2.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle/60">
                  <input type="checkbox" {...register('incluirMapas')} className="h-4 w-4 accent-brand-secondary" />
                  Mapas temáticos
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded border border-border-subtle px-3 py-2.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle/60">
                  <input type="checkbox" {...register('incluirGraficas')} className="h-4 w-4 accent-brand-secondary" />
                  Gráficas
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded border border-border-subtle px-3 py-2.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle/60">
                  <input type="checkbox" {...register('incluirEstadisticas')} className="h-4 w-4 accent-brand-secondary" />
                  Estadísticas
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded border border-border-subtle px-3 py-2.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle/60">
                  <input type="checkbox" {...register('incluirTablas')} className="h-4 w-4 accent-brand-secondary" />
                  Tablas de datos
                </label>
              </div>
              {errors.incluirTablas && (
                <p role="alert" className="text-xs font-semibold text-status-error">
                  {errors.incluirTablas.message}
                </p>
              )}
            </div>

            <FormField
              label="Observaciones técnicas (opcional)"
              htmlFor="rep-obs"
              error={errors.observaciones?.message}
            >
              <Textarea
                id="rep-obs"
                rows={3}
                hasError={!!errors.observaciones}
                placeholder="Notas de campo, supuestos metodológicos o recomendaciones para el productor…"
                {...register('observaciones')}
              />
            </FormField>

            <div className="flex items-center justify-between border-t border-border-light pt-3">
              <Button variant="outline" onClick={onBack}>
                <ArrowLeft className="h-4 w-4" />
                Anterior
              </Button>
              <Button type="submit" variant="primary">
                Ver vista previa A4
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
