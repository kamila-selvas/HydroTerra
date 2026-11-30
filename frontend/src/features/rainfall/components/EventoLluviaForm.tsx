import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CloudRain, Loader2, Plus, Save } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select, Textarea } from '@/shared/components/FormControls';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { eventoLluviaSchema, type EventoLluviaFormData } from '../schemas';
import type { Estacion, ParcelaOption } from '../types';

interface EventoLluviaFormProps {
  estaciones: Estacion[];
  parcelas: ParcelaOption[];
  isLoadingCatalogs: boolean;
  disabled?: boolean;
  isSubmitting: boolean;
  onSave: (data: EventoLluviaFormData, registerAnother: boolean) => Promise<boolean>;
}

export function EventoLluviaForm({
  estaciones,
  parcelas,
  isLoadingCatalogs,
  disabled = false,
  isSubmitting,
  onSave,
}: EventoLluviaFormProps) {
  const [submitMode, setSubmitMode] = useState<'single' | 'another'>('single');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<EventoLluviaFormData>({
    resolver: zodResolver(eventoLluviaSchema),
    defaultValues: {
      estacionId: '',
      parcelaId: '',
      fechaInicio: '',
      fechaFin: '',
      precipitacion_mm: undefined,
      intensidadMax_mmh: undefined,
      notas: '',
    },
  });

  const fechaInicio = watch('fechaInicio');
  const fechaFin = watch('fechaFin');

  const duracionCalculada = useMemo(() => {
    if (!fechaInicio || !fechaFin) return { label: '—', valid: true };
    const start = new Date(fechaInicio).getTime();
    const end = new Date(fechaFin).getTime();
    if (Number.isNaN(start) || Number.isNaN(end)) return { label: '—', valid: true };
    const diffMs = end - start;
    if (diffMs <= 0) return { label: 'Fin debe ser mayor a inicio', valid: false };
    return { label: `${(diffMs / 3600000).toFixed(2)}`, valid: true };
  }, [fechaInicio, fechaFin]);

  const processSubmit = (registerAnother: boolean) =>
    handleSubmit(async (data) => {
      setSubmitMode(registerAnother ? 'another' : 'single');
      const ok = await onSave(data, registerAnother);
      if (!ok) return;

      reset({
        estacionId: registerAnother ? data.estacionId : '',
        parcelaId: registerAnother ? (data.parcelaId ?? '') : '',
        fechaInicio: '',
        fechaFin: '',
        precipitacion_mm: undefined,
        intensidadMax_mmh: undefined,
        notas: '',
      });
    });

  if (isLoadingCatalogs) {
    return <LoadingSkeleton rows={4} />;
  }

  const isLocked = disabled || isSubmitting;

  return (
    <form onSubmit={processSubmit(false)} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField
          label="Estación meteorológica"
          htmlFor="estacionId"
          error={errors.estacionId?.message}
          required
        >
          <Select
            id="estacionId"
            {...register('estacionId')}
            hasError={!!errors.estacionId}
            disabled={isLocked}
          >
            <option value="">Selecciona una estación…</option>
            {estaciones.map((est) => (
              <option key={est.id} value={est.id}>
                {est.clave} · {est.nombre} {!est.activa ? '(Inactiva)' : ''}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Parcela asociada"
          htmlFor="parcelaId"
          error={errors.parcelaId?.message}
          hint="Opcional"
        >
          <Select id="parcelaId" {...register('parcelaId')} disabled={isLocked}>
            <option value="">Sin parcela específica</option>
            {parcelas.map((par) => (
              <option key={par.id} value={par.id}>
                {par.nombre} ({par.municipio})
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <FormField
          label="Fecha y hora de inicio"
          htmlFor="fechaInicio"
          error={errors.fechaInicio?.message}
          required
        >
          <Input
            id="fechaInicio"
            type="datetime-local"
            hasError={!!errors.fechaInicio}
            {...register('fechaInicio')}
            disabled={isLocked}
          />
        </FormField>

        <FormField
          label="Fecha y hora de fin"
          htmlFor="fechaFin"
          error={errors.fechaFin?.message}
          required
        >
          <Input
            id="fechaFin"
            type="datetime-local"
            hasError={!!errors.fechaFin}
            {...register('fechaFin')}
            disabled={isLocked}
          />
        </FormField>

        <FormField
          label="Duración calculada"
          htmlFor="duracionCalculada"
          hint="Calculada automáticamente"
        >
          <Input
            id="duracionCalculada"
            value={duracionCalculada.label}
            unit="h"
            readOnly
            tabIndex={-1}
            hasError={!duracionCalculada.valid}
            className="cursor-default bg-surface-subtle font-semibold"
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField
          label="Precipitación acumulada"
          htmlFor="precipitacion_mm"
          error={errors.precipitacion_mm?.message}
          hint="Rango permitido: 0 a 1 000 mm"
          required
        >
          <Input
            id="precipitacion_mm"
            type="number"
            step="0.1"
            min="0"
            max="1000"
            unit="mm"
            placeholder="Ej. 42.5"
            hasError={!!errors.precipitacion_mm}
            {...register('precipitacion_mm')}
            disabled={isLocked}
          />
        </FormField>

        <FormField
          label="Intensidad máxima"
          htmlFor="intensidadMax_mmh"
          error={errors.intensidadMax_mmh?.message}
          hint="Rango permitido: 0 a 500 mm/h"
          required
        >
          <Input
            id="intensidadMax_mmh"
            type="number"
            step="0.1"
            min="0"
            max="500"
            unit="mm/h"
            placeholder="Ej. 18.2"
            hasError={!!errors.intensidadMax_mmh}
            {...register('intensidadMax_mmh')}
            disabled={isLocked}
          />
        </FormField>
      </div>

      <FormField
        label="Notas / Observaciones"
        htmlFor="notas"
        error={errors.notas?.message}
        hint="Opcional, máx. 500 caracteres"
      >
        <Textarea
          id="notas"
          rows={2}
          placeholder="Condiciones observadas en campo, escurrimiento visible, granizo, etc."
          hasError={!!errors.notas}
          disabled={isLocked}
          {...register('notas')}
        />
      </FormField>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-light pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={isLocked}
          onClick={processSubmit(true)}
        >
          {isSubmitting && submitMode === 'another' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Guardar y registrar otro
        </Button>

        <Button type="submit" variant="primary" disabled={isLocked}>
          {isSubmitting && submitMode === 'single' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <CloudRain className="hidden h-4 w-4 sm:inline" />
          Guardar evento
        </Button>
      </div>
    </form>
  );
}
