import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Pencil } from 'lucide-react'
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
import { Select } from '@/shared/ui/select'
import { eventoLluviaSchema, type EventoLluviaFormData } from '../schemas'
import type { Estacion, EventoLluvia, ParcelaOption } from '../types'

interface EditEventoDialogProps {
  evento: EventoLluvia | null
  estaciones: Estacion[]
  parcelas: ParcelaOption[]
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (id: string, data: EventoLluviaFormData) => Promise<void>
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`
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
  })

  useEffect(() => {
    if (!evento) return
    reset({
      estacionId: evento.estacionId,
      parcelaId: evento.parcelaId ?? '',
      fechaInicio: toDatetimeLocalValue(evento.fechaInicio),
      fechaFin: toDatetimeLocalValue(evento.fechaFin),
      precipitacion_mm: evento.precipitacion_mm,
      intensidadMax_mmh: evento.intensidadMax_mmh,
      notas: evento.notas ?? '',
    })
  }, [evento, reset])

  const submit = handleSubmit(async (data) => {
    if (!evento) return
    await onSubmit(evento.id, data)
  })

  return (
    <Dialog open={!!evento} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-4 w-4 text-primary" />
            Editar evento de lluvia
          </DialogTitle>
          <DialogDescription>
            Actualiza los valores medidos o corregidos del evento seleccionado.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 py-1" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="edit-estacion" className="text-xs font-medium">
              Estación *
            </Label>
            <Select id="edit-estacion" {...register('estacionId')} disabled={isSubmitting}>
              {estaciones.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.clave} · {est.nombre}
                </option>
              ))}
            </Select>
            {errors.estacionId && (
              <p className="text-xs text-destructive">{errors.estacionId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-parcela" className="text-xs font-medium">
              Parcela (opcional)
            </Label>
            <Select id="edit-parcela" {...register('parcelaId')} disabled={isSubmitting}>
              <option value="">Sin parcela específica</option>
              {parcelas.map((par) => (
                <option key={par.id} value={par.id}>
                  {par.nombre}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-inicio" className="text-xs font-medium">
                Inicio *
              </Label>
              <Input
                id="edit-inicio"
                type="datetime-local"
                {...register('fechaInicio')}
                disabled={isSubmitting}
              />
              {errors.fechaInicio && (
                <p className="text-xs text-destructive">{errors.fechaInicio.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-fin" className="text-xs font-medium">
                Fin *
              </Label>
              <Input
                id="edit-fin"
                type="datetime-local"
                {...register('fechaFin')}
                disabled={isSubmitting}
              />
              {errors.fechaFin && (
                <p className="text-xs text-destructive">{errors.fechaFin.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-precip" className="text-xs font-medium">
                Precipitación (mm) *
              </Label>
              <Input
                id="edit-precip"
                type="number"
                step="0.1"
                {...register('precipitacion_mm')}
                disabled={isSubmitting}
              />
              {errors.precipitacion_mm && (
                <p className="text-xs text-destructive">{errors.precipitacion_mm.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-intensidad" className="text-xs font-medium">
                Intensidad máx. (mm/h) *
              </Label>
              <Input
                id="edit-intensidad"
                type="number"
                step="0.1"
                {...register('intensidadMax_mmh')}
                disabled={isSubmitting}
              />
              {errors.intensidadMax_mmh && (
                <p className="text-xs text-destructive">{errors.intensidadMax_mmh.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-notas" className="text-xs font-medium">
              Notas
            </Label>
            <textarea
              id="edit-notas"
              rows={2}
              {...register('notas')}
              disabled={isSubmitting}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-2">
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar cambios
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
