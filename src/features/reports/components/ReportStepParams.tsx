import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { formatNumber } from '@/shared/lib/utils'
import { reportParamsSchema, type ReportParamsFormData } from '../schemas'
import { getReportTypeMeta } from '../lib/reportCatalog'
import type { TipoReporte } from '../types'
import type { EscenarioLluvia, ParcelaComparison } from '@/features/comparison/types'

interface ReportStepParamsProps {
  tipo: TipoReporte
  defaultValues: ReportParamsFormData
  parcelas: ParcelaComparison[]
  escenarios: EscenarioLluvia[]
  isLoadingCatalogs: boolean
  onBack: () => void
  onSubmit: (data: ReportParamsFormData) => void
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
  const meta = getReportTypeMeta(tipo)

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
  })

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  const selectedEscenarios = watch('escenariosIds') ?? []

  const toggleEscenario = (id: string) => {
    const next = selectedEscenarios.includes(id)
      ? selectedEscenarios.filter((x) => x !== id)
      : [...selectedEscenarios, id]
    setValue('escenariosIds', next, { shouldValidate: true })
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          Paso 2 · Parámetros del reporte ({meta.nombre})
        </CardTitle>
        <CardDescription>
          Define la parcela, periodo, escenarios hidrológicos y secciones que incluirá el documento.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isLoadingCatalogs ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Título */}
            <div className="space-y-1.5">
              <Label htmlFor="rep-titulo" className="text-xs font-medium">
                Título del reporte <span className="text-destructive">*</span>
              </Label>
              <Input
                id="rep-titulo"
                placeholder="Ej. Reporte Técnico Integral · Parcela Norte"
                {...register('titulo')}
              />
              {errors.titulo && (
                <p className="text-xs text-destructive font-medium">{errors.titulo.message}</p>
              )}
            </div>

            {/* Parcela + Fechas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="rep-parcela" className="text-xs font-medium">
                  Parcela <span className="text-destructive">*</span>
                </Label>
                <Select id="rep-parcela" {...register('parcelaId')}>
                  {parcelas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({formatNumber(p.area_ha, 1)} ha)
                    </option>
                  ))}
                </Select>
                {errors.parcelaId && (
                  <p className="text-xs text-destructive font-medium">{errors.parcelaId.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rep-inicio" className="text-xs font-medium">
                  Fecha inicio <span className="text-destructive">*</span>
                </Label>
                <Input id="rep-inicio" type="date" {...register('fechaInicio')} />
                {errors.fechaInicio && (
                  <p className="text-xs text-destructive font-medium">
                    {errors.fechaInicio.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rep-fin" className="text-xs font-medium">
                  Fecha fin <span className="text-destructive">*</span>
                </Label>
                <Input id="rep-fin" type="date" {...register('fechaFin')} />
                {errors.fechaFin && (
                  <p className="text-xs text-destructive font-medium">{errors.fechaFin.message}</p>
                )}
              </div>
            </div>

            {/* Escenarios */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">
                Escenarios de lluvia a incluir <span className="text-destructive">*</span>
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {escenarios.map((esc) => {
                  const checked = selectedEscenarios.includes(esc.id)
                  return (
                    <label
                      key={esc.id}
                      className="flex items-start gap-2.5 rounded-md border p-3 cursor-pointer hover:bg-muted/30 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEscenario(esc.id)}
                        className="mt-0.5 h-4 w-4 accent-primary"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-foreground">{esc.nombre}</p>
                        <p className="text-muted-foreground">
                          {formatNumber(esc.precipitacion_mm, 0)} mm ·{' '}
                          {formatNumber(esc.duracion_h, 1)} h ·{' '}
                          {formatNumber(esc.intensidad_mmh, 1)} mm/h
                        </p>
                      </div>
                    </label>
                  )
                })}
              </div>
              {errors.escenariosIds && (
                <p className="text-xs text-destructive font-medium">
                  {errors.escenariosIds.message}
                </p>
              )}
            </div>

            {/* Secciones a incluir */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">
                Secciones a incluir <span className="text-destructive">*</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <label className="flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium cursor-pointer hover:bg-muted/30">
                  <input type="checkbox" {...register('incluirMapas')} className="h-4 w-4 accent-primary" />
                  Mapas temáticos
                </label>
                <label className="flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium cursor-pointer hover:bg-muted/30">
                  <input type="checkbox" {...register('incluirGraficas')} className="h-4 w-4 accent-primary" />
                  Gráficas
                </label>
                <label className="flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium cursor-pointer hover:bg-muted/30">
                  <input type="checkbox" {...register('incluirEstadisticas')} className="h-4 w-4 accent-primary" />
                  Estadísticas
                </label>
                <label className="flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium cursor-pointer hover:bg-muted/30">
                  <input type="checkbox" {...register('incluirTablas')} className="h-4 w-4 accent-primary" />
                  Tablas de datos
                </label>
              </div>
              {errors.incluirTablas && (
                <p className="text-xs text-destructive font-medium">
                  {errors.incluirTablas.message}
                </p>
              )}
            </div>

            {/* Observaciones */}
            <div className="space-y-1.5">
              <Label htmlFor="rep-obs" className="text-xs font-medium">
                Observaciones técnicas (opcional)
              </Label>
              <textarea
                id="rep-obs"
                rows={3}
                placeholder="Notas de campo, supuestos metodológicos o recomendaciones para el productor…"
                {...register('observaciones')}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              />
              {errors.observaciones && (
                <p className="text-xs text-destructive font-medium">
                  {errors.observaciones.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <Button type="button" variant="outline" onClick={onBack} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Anterior
              </Button>
              <Button type="submit" className="gap-2">
                Ver vista previa A4
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
