import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, MapPin } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { estacionSchema, type EstacionFormData } from '../schemas'
import type { Estacion } from '../types'

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface StationDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  station?: Estacion | null       // para modo edición
  onClose: () => void
  onSubmit: (data: EstacionFormData) => Promise<void>
  isSubmitting: boolean
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function StationDialog({
  open,
  mode,
  station,
  onClose,
  onSubmit,
  isSubmitting,
}: StationDialogProps) {
  const isEdit = mode === 'edit' && !!station

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EstacionFormData>({
    resolver: zodResolver(estacionSchema),
    defaultValues: isEdit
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
  })

  // Resetear el form cuando cambia la estación o el modo
  useEffect(() => {
    if (!open) return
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
    )
  }, [open, isEdit, station, reset])

  const submit = handleSubmit(async (data) => {
    await onSubmit(data)
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            {isEdit ? 'Editar estación' : 'Nueva estación meteorológica'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Modifica los datos de ${station.nombre}.`
              : 'Registra una nueva estación en la red de monitoreo de Chiapas.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5 py-1" noValidate>
          {/* Fila: Nombre + Código */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nombre de la estación" error={errors.nombre?.message} required>
              <Input
                {...register('nombre')}
                placeholder="Ej. Tuxtla Gutiérrez – Centro"
                disabled={isSubmitting}
              />
            </Field>
            <Field label="Código (clave)" error={errors.clave?.message} required>
              <Input
                {...register('clave')}
                placeholder="Ej. CHIS-001"
                className="font-mono uppercase"
                onInput={(e) => {
                  const target = e.currentTarget
                  const pos = target.selectionStart
                  target.value = target.value.toUpperCase()
                  target.setSelectionRange(pos, pos)
                }}
                disabled={isSubmitting}
              />
            </Field>
          </div>

          {/* Fila: Latitud + Longitud + Altitud */}
          <div className="rounded-md border border-blue-100 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-900/10 p-3 space-y-3">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-300 flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Coordenadas geográficas
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Latitud (°)" error={errors.lat?.message} required hint="-90 a 90">
                <Input
                  {...register('lat')}
                  type="number"
                  step="0.000001"
                  placeholder="16.7516"
                  disabled={isSubmitting}
                />
              </Field>
              <Field label="Longitud (°)" error={errors.lng?.message} required hint="-180 a 180">
                <Input
                  {...register('lng')}
                  type="number"
                  step="0.000001"
                  placeholder="-93.1156"
                  disabled={isSubmitting}
                />
              </Field>
              <Field label="Altitud (m)" error={errors.altitud_m?.message} required hint="0 a 9 000">
                <Input
                  {...register('altitud_m')}
                  type="number"
                  step="1"
                  placeholder="553"
                  disabled={isSubmitting}
                />
              </Field>
            </div>
          </div>

          {/* Fila: Municipio + Estado */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Municipio" error={errors.municipio?.message} required>
              <Input
                {...register('municipio')}
                placeholder="Ej. Tuxtla Gutiérrez"
                disabled={isSubmitting}
              />
            </Field>
            <Field label="Estado" error={errors.estado?.message} required>
              <Input
                {...register('estado')}
                placeholder="Chiapas"
                disabled={isSubmitting}
              />
            </Field>
          </div>

          {/* Operador */}
          <Field label="Operador / Institución" error={errors.operador?.message} required>
            <Input
              {...register('operador')}
              placeholder="Ej. CONAGUA, SMN, IMTA"
              disabled={isSubmitting}
            />
          </Field>

          {/* Descripción */}
          <Field label="Descripción" error={errors.descripcion?.message} hint="Opcional, máx. 500 caracteres">
            <textarea
              {...register('descripcion')}
              rows={2}
              placeholder="Notas adicionales sobre la estación…"
              disabled={isSubmitting}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            />
          </Field>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-2 min-w-[120px]">
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting
                ? isEdit ? 'Guardando…' : 'Creando…'
                : isEdit ? 'Guardar cambios' : 'Crear estación'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Helper Field ─────────────────────────────────────────────────────────────

function Field({
  label,
  error,
  hint,
  required,
  children,
}: {
  label: string
  error?: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-[11px] text-destructive font-medium">{error}</p>}
    </div>
  )
}
