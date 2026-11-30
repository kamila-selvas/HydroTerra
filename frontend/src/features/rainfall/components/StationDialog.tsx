import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, MapPin } from 'lucide-react';
import { Modal } from '@/shared/components/Modal';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Textarea } from '@/shared/components/FormControls';
import { estacionSchema, type EstacionFormData } from '../schemas';
import type { Estacion } from '../types';

interface StationDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  station?: Estacion | null;
  onClose: () => void;
  onSubmit: (data: EstacionFormData) => Promise<void>;
  isSubmitting: boolean;
}

export function StationDialog({
  open,
  mode,
  station,
  onClose,
  onSubmit,
  isSubmitting,
}: StationDialogProps) {
  const isEdit = mode === 'edit' && !!station;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EstacionFormData>({
    resolver: zodResolver(estacionSchema),
  });

  useEffect(() => {
    if (!open) return;
    reset(
      isEdit
        ? {
            nombre: station.nombre,
            clave: station.clave,
            lat: station.coordenadas.lat,
            lng: station.coordenadas.lng,
            altitud_m: station.altitud_m,
            municipio: station.municipio,
            estado: station.estado,
            operador: station.operador,
            descripcion: station.descripcion ?? '',
          }
        : {
            nombre: '',
            clave: '',
            lat: 16.75,
            lng: -92.63,
            altitud_m: 0,
            municipio: '',
            estado: 'Chiapas',
            operador: 'CONAGUA',
            descripcion: '',
          },
    );
  }, [open, isEdit, station, reset]);

  const submit = handleSubmit(async (data) => {
    await onSubmit(data);
  });

  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && !isSubmitting && onClose()}
      title={isEdit ? 'Editar estación' : 'Nueva estación meteorológica'}
      description={
        isEdit
          ? `Modifica los datos de ${station.nombre}.`
          : 'Registra una nueva estación en la red de monitoreo de Chiapas.'
      }
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="station-form"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isSubmitting
              ? isEdit
                ? 'Guardando…'
                : 'Creando…'
              : isEdit
                ? 'Guardar cambios'
                : 'Crear estación'}
          </Button>
        </>
      }
    >
      <form id="station-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Nombre de la estación"
            htmlFor="est-nombre"
            error={errors.nombre?.message}
            required
          >
            <Input
              id="est-nombre"
              {...register('nombre')}
              hasError={!!errors.nombre}
              placeholder="Ej. Tuxtla Gutiérrez – Centro"
              disabled={isSubmitting}
            />
          </FormField>
          <FormField
            label="Código (clave)"
            htmlFor="est-clave"
            error={errors.clave?.message}
            required
          >
            <Input
              id="est-clave"
              {...register('clave')}
              hasError={!!errors.clave}
              placeholder="Ej. CHIS-001"
              className="font-mono uppercase"
              onInput={(e) => {
                const target = e.currentTarget;
                const pos = target.selectionStart;
                target.value = target.value.toUpperCase();
                target.setSelectionRange(pos, pos);
              }}
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <div className="space-y-3 rounded-md border border-hydro/30 bg-hydro-tint p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-hydro">
            <MapPin className="h-3.5 w-3.5" /> Coordenadas geográficas (WGS84)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField
              label="Latitud (°)"
              htmlFor="est-lat"
              error={errors.lat?.message}
              hint="-90 a 90"
              required
            >
              <Input
                id="est-lat"
                {...register('lat')}
                type="number"
                step="0.000001"
                hasError={!!errors.lat}
                placeholder="16.7516"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField
              label="Longitud (°)"
              htmlFor="est-lng"
              error={errors.lng?.message}
              hint="-180 a 180"
              required
            >
              <Input
                id="est-lng"
                {...register('lng')}
                type="number"
                step="0.000001"
                hasError={!!errors.lng}
                placeholder="-93.1156"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField
              label="Elevación"
              htmlFor="est-alt"
              error={errors.altitud_m?.message}
              hint="0 a 9 000"
              required
            >
              <Input
                id="est-alt"
                {...register('altitud_m')}
                type="number"
                step="1"
                unit="m"
                hasError={!!errors.altitud_m}
                placeholder="553"
                disabled={isSubmitting}
              />
            </FormField>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Municipio"
            htmlFor="est-mun"
            error={errors.municipio?.message}
            required
          >
            <Input
              id="est-mun"
              {...register('municipio')}
              hasError={!!errors.municipio}
              placeholder="Ej. Tuxtla Gutiérrez"
              disabled={isSubmitting}
            />
          </FormField>
          <FormField label="Estado" htmlFor="est-estado" error={errors.estado?.message} required>
            <Input
              id="est-estado"
              {...register('estado')}
              hasError={!!errors.estado}
              placeholder="Chiapas"
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <FormField
          label="Operador / Institución"
          htmlFor="est-op"
          error={errors.operador?.message}
          required
        >
          <Input
            id="est-op"
            {...register('operador')}
            hasError={!!errors.operador}
            placeholder="Ej. CONAGUA, SMN, IMTA"
            disabled={isSubmitting}
          />
        </FormField>

        <FormField
          label="Descripción"
          htmlFor="est-desc"
          error={errors.descripcion?.message}
          hint="Opcional, máx. 500 caracteres"
        >
          <Textarea
            id="est-desc"
            {...register('descripcion')}
            rows={2}
            hasError={!!errors.descripcion}
            placeholder="Notas adicionales sobre la estación…"
            disabled={isSubmitting}
          />
        </FormField>
      </form>
    </Modal>
  );
}
