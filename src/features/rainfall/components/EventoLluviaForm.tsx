import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CloudRain, Clock, Loader2, Plus, Save } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { eventoLluviaSchema, type EventoLluviaFormData } from '../schemas'
import type { Estacion, ParcelaOption } from '../types'

interface EventoLluviaFormProps {
  estaciones: Estacion[]
  parcelas: ParcelaOption[]
  isLoadingCatalogs: boolean
  disabled?: boolean
  isSubmitting: boolean
  onSave: (data: EventoLluviaFormData, registerAnother: boolean) => Promise<boolean>
}

export function EventoLluviaForm({
  estaciones,
  parcelas,
  isLoadingCatalogs,
  disabled = false,
  isSubmitting,
  onSave,
}: EventoLluviaFormProps) {
  const [submitMode, setSubmitMode] = useState<'single' | 'another'>('single')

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
  })

  const fechaInicio = watch('fechaInicio')
  const fechaFin = watch('fechaFin')

  const duracionCalculada = useMemo(() => {
    if (!fechaInicio || !fechaFin) return { label: '— h', valid: true }
    const start = new Date(fechaInicio).getTime()
    const end = new Date(fechaFin).getTime()
    if (Number.isNaN(start) || Number.isNaN(end)) return { label: '— h', valid: true }
    const diffMs = end - start
    if (diffMs <= 0) return { label: 'Fin debe ser mayor a inicio', valid: false }
    const horas = diffMs / (1000 * 60 * 60)
    return { label: `${horas.toFixed(2)} h`, valid: true }
  }, [fechaInicio, fechaFin])

  const processSubmit = (registerAnother: boolean) =>
    handleSubmit(async (data) => {
      setSubmitMode(registerAnother ? 'another' : 'single')
      const ok = await onSave(data, registerAnother)
      if (!ok) return

      if (registerAnother) {
        reset({
          estacionId: data.estacionId,
          parcelaId: data.parcelaId ?? '',
          fechaInicio: '',
          fechaFin: '',
          precipitacion_mm: undefined,
          intensidadMax_mmh: undefined,
          notas: '',
        })
      } else {
        reset({
          estacionId: '',
          parcelaId: '',
          fechaInicio: '',
          fechaFin: '',
          precipitacion_mm: undefined,
          intensidadMax_mmh: undefined,
          notas: '',
        })
      }
    })

  if (isLoadingCatalogs) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }

  const isLocked = disabled || isSubmitting

  return (
    <form onSubmit={processSubmit(false)} className="space-y-5" noValidate>
      {/* Estación y Parcela */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          label="Estación meteorológica"
          htmlFor="estacionId"
          error={errors.estacionId?.message}
          required
        >
          <Select id="estacionId" {...register('estacionId')} disabled={isLocked}>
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

      {/* Fechas y Duración automática */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormField
          label="Fecha y hora de inicio"
          htmlFor="fechaInicio"
          error={errors.fechaInicio?.message}
          required
        >
          <Input
            id="fechaInicio"
            type="datetime-local"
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
            {...register('fechaFin')}
            disabled={isLocked}
          />
        </FormField>

        <div className="space-y-1.5">
          <Label htmlFor="duracionCalculada" className="text-xs font-medium flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            Duración calculada (h)
          </Label>
          <Input
            id="duracionCalculada"
            value={duracionCalculada.label}
            readOnly
            tabIndex={-1}
            className={`bg-muted/50 font-medium cursor-default ${
              duracionCalculada.valid ? 'text-foreground' : 'text-destructive'
            }`}
          />
          <p className="text-[11px] text-muted-foreground">Calculada automáticamente</p>
        </div>
      </div>

      {/* Variables hidrometeorológicas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          label="Precipitación acumulada (mm)"
          htmlFor="precipitacion_mm"
          error={errors.precipitacion_mm?.message}
          hint="Rango permitido: 0 a 1 000 mm"
          required
        >
          <div className="relative">
            <Input
              id="precipitacion_mm"
              type="number"
              step="0.1"
              min="0"
              max="1000"
              placeholder="Ej. 42.5"
              className="pr-12"
              {...register('precipitacion_mm')}
              disabled={isLocked}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground pointer-events-none">
              mm
            </span>
          </div>
        </FormField>

        <FormField
          label="Intensidad máxima (mm/h)"
          htmlFor="intensidadMax_mmh"
          error={errors.intensidadMax_mmh?.message}
          hint="Rango permitido: 0 a 500 mm/h"
          required
        >
          <div className="relative">
            <Input
              id="intensidadMax_mmh"
              type="number"
              step="0.1"
              min="0"
              max="500"
              placeholder="Ej. 18.2"
              className="pr-14"
              {...register('intensidadMax_mmh')}
              disabled={isLocked}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground pointer-events-none">
              mm/h
            </span>
          </div>
        </FormField>
      </div>

      {/* Notas */}
      <FormField
        label="Notas / Observaciones"
        htmlFor="notas"
        error={errors.notas?.message}
        hint="Opcional, máx. 500 caracteres"
      >
        <textarea
          id="notas"
          rows={2}
          placeholder="Condiciones observadas en campo, escurrimiento visible, granizo, etc."
          disabled={isLocked}
          {...register('notas')}
          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
        />
      </FormField>

      {/* Acciones */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t">
        <Button
          type="button"
          variant="outline"
          disabled={isLocked}
          onClick={processSubmit(true)}
          className="gap-2"
        >
          {isSubmitting && submitMode === 'another' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Guardar y registrar otro
        </Button>

        <Button type="submit" disabled={isLocked} className="gap-2">
          {isSubmitting && submitMode === 'single' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <CloudRain className="h-4 w-4 hidden sm:inline" />
          Guardar evento
        </Button>
      </div>
    </form>
  )
}

function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-medium">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive font-medium">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}
