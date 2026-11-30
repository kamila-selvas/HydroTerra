import { useEffect, useMemo, useState } from 'react'
import { BarChart3, History, MapPinned, SlidersHorizontal, TrendingDown } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/shared/hooks/useAppStore'
import { Card, CardContent } from '@/shared/ui/card'
import { Select } from '@/shared/ui/select'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { cn, formatNumber } from '@/shared/lib/utils'
import {
  useParcelasComparison,
  useEscenariosPorTipo,
  useComparativaData,
  useSimulacionesHistorial,
} from '../hooks/useComparison'
import { ComparisonNotice } from '../components/ComparisonNotice'
import { ScenarioSelector } from '../components/ScenarioSelector'
import { ComparisonTable } from '../components/ComparisonTable'
import { ComparisonCharts } from '../components/ComparisonCharts'
import { FlowPathChangesPanel } from '../components/FlowPathChangesPanel'
import { SimulationHistoryTab } from '../components/SimulationHistoryTab'
import type { EscenarioLluvia, SimulacionHistorial, TipoComparacion } from '../types'

const TIPO_OPTIONS: { value: TipoComparacion; label: string }[] = [
  { value: 'intensidad', label: 'Por intensidad (baja/media/alta)' },
  { value: 'fechas', label: 'Por fechas' },
  { value: 'periodos', label: 'Por periodos agrícolas' },
]

export function ComparativasPage() {
  const { activeParcel, setActiveParcel } = useAppStore()
  const [activeTab, setActiveTab] = useState<'comparativa' | 'historial'>('comparativa')
  const [tipoComparacion, setTipoComparacion] = useState<TipoComparacion>('intensidad')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [customScenarios, setCustomScenarios] = useState<EscenarioLluvia[]>([])

  const {
    data: parcelas = [],
    isLoading: loadingParcelas,
    isError: errorParcelas,
    refetch: refetchParcelas,
  } = useParcelasComparison()

  const {
    data: catalogEscenarios = [],
    isLoading: loadingEscenarios,
    isError: errorEscenarios,
    refetch: refetchEscenarios,
  } = useEscenariosPorTipo(tipoComparacion)

  const {
    data: simulaciones = [],
    isLoading: loadingHistorial,
    isError: errorHistorial,
    refetch: refetchHistorial,
  } = useSimulacionesHistorial()

  // Combina escenarios del catálogo activo con escenarios agregados desde el historial
  const escenariosDisponibles = useMemo(() => {
    const map = new Map<string, EscenarioLluvia>()
    catalogEscenarios.forEach((e) => map.set(e.id, e))
    customScenarios.forEach((e) => {
      if (!map.has(e.id)) map.set(e.id, e)
    })
    return Array.from(map.values())
  }, [catalogEscenarios, customScenarios])

  // Seleccionar por defecto los 3 escenarios base (ej. Baja 20 mm, Media 60 mm, Alta 120 mm)
  useEffect(() => {
    if (catalogEscenarios.length === 0) return
    setSelectedIds((prev) => {
      const validCustom = prev.filter((id) => customScenarios.some((c) => c.id === id))
      const defaults = catalogEscenarios.slice(0, 3).map((e) => e.id)
      const merged = [...defaults, ...validCustom].slice(0, 4)
      return merged
    })
  }, [catalogEscenarios, customScenarios])

  const selectedEscenarios = useMemo(
    () =>
      selectedIds
        .map((id) => escenariosDisponibles.find((e) => e.id === id))
        .filter((e): e is EscenarioLluvia => Boolean(e)),
    [selectedIds, escenariosDisponibles],
  )

  const {
    data: comparativa,
    isLoading: loadingComparativa,
    isError: errorComparativa,
    refetch: refetchComparativa,
  } = useComparativaData(activeParcel, selectedEscenarios)

  const parcelaActual = useMemo(
    () => parcelas.find((p) => p.id === activeParcel) ?? parcelas[0],
    [parcelas, activeParcel],
  )

  const handleToggleScenario = (esc: EscenarioLluvia) => {
    setSelectedIds((prev) => {
      if (prev.includes(esc.id)) {
        if (prev.length <= 2) {
          toast.info('Selecciona al menos 2 escenarios para comparar')
        }
        return prev.filter((id) => id !== esc.id)
      }
      if (prev.length >= 4) {
        toast.warning('Máximo 4 escenarios en simultáneo', {
          description: 'Deselecciona un escenario antes de agregar otro.',
        })
        return prev
      }
      return [...prev, esc.id]
    })
  }

  const handleAddFromHistory = (sim: SimulacionHistorial) => {
    if (selectedIds.includes(sim.escenarioId)) return

    if (selectedIds.length >= 4) {
      toast.warning('Límite de 4 escenarios alcanzado', {
        description: 'Deselecciona uno en la pestaña de comparativa para agregar esta simulación.',
      })
      return
    }

    const nuevoEsc: EscenarioLluvia = {
      id: sim.escenarioId,
      nombre: sim.escenarioNombre,
      descripcion: `Agregado desde historial (${sim.metodo} · ${sim.usuario})`,
      tipo: tipoComparacion,
      etiqueta: `${sim.precipitacion_mm} mm`,
      precipitacion_mm: sim.precipitacion_mm,
      duracion_h: sim.duracion_h,
      intensidad_mmh: sim.intensidad_mmh,
      metodo: sim.metodo,
      fuente: 'estimado',
    }

    setCustomScenarios((prev) =>
      prev.some((c) => c.id === nuevoEsc.id) ? prev : [...prev, nuevoEsc],
    )
    setSelectedIds((prev) => (prev.includes(nuevoEsc.id) ? prev : [...prev, nuevoEsc.id]))

    if (sim.parcelaId !== activeParcel) {
      setActiveParcel(sim.parcelaId)
    }

    setActiveTab('comparativa')
    toast.success('Simulación agregada a la comparación', {
      description: `${sim.escenarioNombre} (${formatNumber(sim.precipitacion_mm, 1)} mm) · ${sim.parcelaNombre}`,
    })
  }

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Comparativas de Escurrimiento
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Contraste hidrológico (SCS-CN / Racional) entre escenarios de lluvia · RF-09
        </p>
      </div>

      {/* Aviso fijo de estimaciones */}
      <ComparisonNotice />

      {/* Barra superior: Parcela activa (Zustand) + Tipo de comparación */}
      <Card>
        <CardContent className="p-4 space-y-4">
          {errorParcelas ? (
            <ErrorState
              title="No se pudieron cargar las parcelas"
              retry={() => refetchParcelas()}
              className="py-6"
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              {/* Selector de parcela */}
              <div className="lg:col-span-5 space-y-1.5">
                <Label htmlFor="comp-parcela" className="text-xs font-medium flex items-center gap-1.5">
                  <MapPinned className="h-3.5 w-3.5 text-primary" />
                  Parcela activa
                </Label>
                {loadingParcelas ? (
                  <Skeleton className="h-9 w-full" />
                ) : (
                  <Select
                    id="comp-parcela"
                    value={activeParcel}
                    onChange={(e) => setActiveParcel(e.target.value)}
                  >
                    {parcelas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} · {p.municipio} ({formatNumber(p.area_ha, 1)} ha · CN {p.cn})
                      </option>
                    ))}
                  </Select>
                )}
              </div>

              {/* Tipo de comparación */}
              <div className="lg:col-span-7 space-y-1.5">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                  Tipo de comparación
                </span>
                <div
                  role="group"
                  aria-label="Tipo de comparación"
                  className="grid grid-cols-1 sm:grid-cols-3 rounded-md border bg-muted/40 p-0.5 gap-0.5"
                >
                  {TIPO_OPTIONS.map((opt) => {
                    const active = tipoComparacion === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTipoComparacion(opt.value)}
                        className={cn(
                          'rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors',
                          active
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Resumen fisiográfico de la parcela activa */}
          {parcelaActual && !loadingParcelas && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 border-t text-xs text-muted-foreground">
              <span>
                Área: <strong className="text-foreground">{formatNumber(parcelaActual.area_ha, 1)} ha</strong>
              </span>
              <span>
                Curve Number (CN): <strong className="text-foreground">{parcelaActual.cn}</strong>
              </span>
              <span>
                Pendiente media:{' '}
                <strong className="text-foreground">
                  {formatNumber(parcelaActual.pendiente_pct, 1)} %
                </strong>
              </span>
              <span>
                Suelo: <strong className="text-foreground">{parcelaActual.suelo}</strong>
              </span>
              <span>
                Cobertura: <strong className="text-foreground">{parcelaActual.cobertura}</strong>
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pestañas: Comparativa vs Historial de simulaciones (RF-09.8) */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'comparativa' | 'historial')}
      >
        <TabsList>
          <TabsTrigger value="comparativa" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Comparativa de escenarios
          </TabsTrigger>
          <TabsTrigger value="historial" className="gap-2">
            <History className="h-4 w-4" />
            Historial de simulaciones
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comparativa" className="space-y-5">
          {/* Selector de 2 a 4 escenarios */}
          {errorEscenarios ? (
            <Card>
              <CardContent className="pt-6">
                <ErrorState
                  title="Error al cargar escenarios"
                  retry={() => refetchEscenarios()}
                />
              </CardContent>
            </Card>
          ) : (
            <ScenarioSelector
              escenarios={escenariosDisponibles}
              selectedIds={selectedIds}
              isLoading={loadingEscenarios}
              onToggle={handleToggleScenario}
            />
          )}

          {/* Cuerpo de la comparativa */}
          {selectedEscenarios.length < 2 ? (
            <Card>
              <CardContent className="p-0">
                <EmptyState
                  icon={<TrendingDown className="h-8 w-8 opacity-50" />}
                  title="Selecciona al menos 2 escenarios"
                  description="Activa entre 2 y 4 tarjetas de escenario en el panel superior para generar la tabla comparativa y las gráficas hidrológicas."
                />
              </CardContent>
            </Card>
          ) : errorComparativa ? (
            <Card>
              <CardContent className="pt-6">
                <ErrorState
                  title="Error al calcular la comparativa"
                  message="No se pudieron evaluar los escenarios seleccionados."
                  retry={() => refetchComparativa()}
                />
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Tabla comparativa */}
              <ComparisonTable
                resultados={comparativa?.resultados ?? []}
                isLoading={loadingComparativa || !comparativa}
              />

              {/* 3 Gráficas interactivas */}
              <ComparisonCharts
                resultados={comparativa?.resultados ?? []}
                isLoading={loadingComparativa || !comparativa}
              />

              {/* Panel: Cambios en rutas de escurrimiento */}
              <FlowPathChangesPanel
                cambios={comparativa?.cambiosRutas ?? []}
                isLoading={loadingComparativa || !comparativa}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="historial">
          <SimulationHistoryTab
            simulaciones={simulaciones}
            isLoading={loadingHistorial}
            isError={errorHistorial}
            selectedScenarioIds={selectedIds}
            onRetry={() => refetchHistorial()}
            onAddToComparison={handleAddFromHistory}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
