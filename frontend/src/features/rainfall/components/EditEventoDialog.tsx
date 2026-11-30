import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Modal } from '@/shared/components/Modal';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select, Textarea } from '@/shared/components/FormControls';
import { eventoLluviaSchema, type EventoLluviaFormData } from '../schemas';
import type { Estacion, EventoLluvia, ParcelaOption } from '../types';

interface EditEventoDialogProps {
  evento: EventoLluvia | null;
  estaciones: Estacion[];
  parcelas: ParcelaOption[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (id: string, data: EventoLluviaFormData) => Promise<void>;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function EditEventoDialog({
  evento,
  estaciones,
  parcelas,
  isSubmitting,
  onClose,
  onSubmit,
}: EditEventoDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventoLluviaFormData>({
    resolver: zodResolver(eventoLluviaSchema),
  });

  useEffect(() => {
    if (!evento) return;
    reset({
      estacionId: evento.estacionId,
      parcelaId: evento.parcelaId ?? '',
      fechaInicio: toDatetimeLocalValue(evento.fechaInicio),
      fechaFin: toDatetimeLocalValue(evento.fechaFin),
      precipitacion_mm: evento.precipitacion_mm,
      intensidadMax_mmh: evento.intensidadMax_mmh,
      notas: evento.notas ?? '',
    });
  }, [evento, reset]);

  const submit = handleSubmit(async (data) => {
    if (!evento) return;
    await onSubmit(evento.id, data);
  });

  return (
    <Modal
      open={!!evento}
      onOpenChange={(o) => !o && !isSubmitting && onClose()}
      title="Editar evento de lluvia"
      description="Actualiza los valores medidos o corregidos del evento seleccionado."
      maxWidthClass="max-w-lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="edit-evento-form"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Guardar cambios
          </Button>
        </>
      }
    >
      <form id="edit-evento-form" onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Estación" htmlFor="edit-estacion" error={errors.estacionId?.message} required>
          <Select id="edit-estacion" {...register('estacionId')} disabled={isSubmitting}>
            {estaciones.map((est) => (
              <option key={est.id} value={est.id}>
                {est.clave} · {est.nombre}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Parcela (opcional)" htmlFor="edit-parcela">
          <Select id="edit-parcela" {...register('parcelaId')} disabled={isSubmitting}>
            <option value="">Sin parcela específica</option>
            {parcelas.map((par) => (
              <option key={par.id} value={par.id}>
                {par.nombre}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Inicio" htmlFor="edit-inicio" error={errors.fechaInicio?.message} required>
            <Input
              id="edit-inicio"
              type="datetime-local"
              hasError={!!errors.fechaInicio}
              {...register('fechaInicio')}
              disabled={isSubmitting}
            />
          </FormField>
          <FormField label="Fin" htmlFor="edit-fin" error={errors.fechaFin?.message} required>
            <Input
              id="edit-fin"
              type="datetime-local"
              hasError={!!errors.fechaFin}
              {...register('fechaFin')}
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField
            label="Precipitación"
            htmlFor="edit-precip"
            error={errors.precipitacion_mm?.message}
            required
          >
            <Input
              id="edit-precip"
              type="number"
              step="0.1"
              unit="mm"
              hasError={!!errors.precipitacion_mm}
              {...register('precipitacion_mm')}
              disabled={isSubmitting}
            />
          </FormField>
          <FormField
            label="Intensidad máx."
            htmlFor="edit-intensidad"
            error={errors.intensidadMax_mmh?.message}
            required
          >
            <Input
              id="edit-intensidad"
              type="number"
              step="0.1"
              unit="mm/h"
              hasError={!!errors.intensidadMax_mmh}
              {...register('intensidadMax_mmh')}
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <FormField label="Notas" htmlFor="edit-notas" error={errors.notas?.message}>
          <Textarea id="edit-notas" rows={2} {...register('notas')} disabled={isSubmitting} />
        </FormField>
      </form>
    </Modal>
  );
}
