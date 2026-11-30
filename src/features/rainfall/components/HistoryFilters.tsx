import { Download, Filter, RotateCcw } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Select } from '@/shared/ui/select'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import type {
  AgrupacionPeriodo,
  Estacion,
  ParcelaOption,
  RainfallHistoryFilters,
} from '../types'

interface HistoryFiltersProps {
  filters: RainfallHistoryFilters
  defaultFilters: RainfallHistoryFilters
  estaciones: Estacion[]
  parcelas: ParcelaOption[]
  hasFilteredEvents: boolean
  onChange: (next: RainfallHistoryFilters) => void
  onReset: () => void
  onExportCsv: () => void
}

const AGRUPACION_OPTIONS: { value: AgrupacionPeriodo; label: string }[] = [
  { value: 'dia', label: 'Día' },
  { value: 'mes', label: 'Mes' },
  { value: 'anio', label: 'Año' },
]

export function HistoryFilters({
  filters,
  defaultFilters,
  estaciones,
  parcelas,
  hasFilteredEvents,
  onChange,
  onReset,
  onExportCsv,
}: HistoryFiltersProps) {
  const hasActiveFilter = Boolean(
    filters.estacionId ||
      filters.parcelaId ||
      filters.desde !== defaultFilters.desde ||
      filters.hasta !== defaultFilters.hasta ||
      filters.agrupacion !== defaultFilters.agrupacion,
  )

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Filter className="h-4 w-4 text-primary" />
            Filtros y agrupación
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilter && (
              <Button type="button" variant="ghost" size="sm" onClick={onReset} className="gap-1.5 text-xs">
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar filtros
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onExportCsv}
              disabled={!hasFilteredEvents}
              className="gap-2"
            >
              <Download className="h-4 w-4 text-primary" />
              Exportar CSV
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          {/* Estación */}
          <div className="space-y-1">
            <Label htmlFor="hist-estacion" className="text-xs">Estación</Label>
            <Select
              id="hist-estacion"
              value={filters.estacionId ?? ''}
              onChange={(e) =>
                onChange({ ...filters, estacionId: e.target.value || undefined })
              }
            >
              <option value="">Todas las estaciones</option>
              {estaciones.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.clave} · {est.nombre}
                </option>
              ))}
            </Select>
          </div>

          {/* Parcela */}
          <div className="space-y-1">
            <Label htmlFor="hist-parcela" className="text-xs">Parcela</Label>
            <Select
              id="hist-parcela"
              value={filters.parcelaId ?? ''}
              onChange={(e) =>
                onChange({ ...filters, parcelaId: e.target.value || undefined })
              }
            >
              <option value="">Todas las parcelas</option>
              {parcelas.map((par) => (
                <option key={par.id} value={par.id}>
                  {par.nombre}
                </option>
              ))}
            </Select>
          </div>

          {/* Desde */}
          <div className="space-y-1">
            <Label htmlFor="hist-desde" className="text-xs">Desde</Label>
            <Input
              id="hist-desde"
              type="date"
              value={filters.desde ?? ''}
              onChange={(e) =>
                onChange({ ...filters, desde: e.target.value || undefined })
              }
            />
          </div>

          {/* Hasta */}
          <div className="space-y-1">
            <Label htmlFor="hist-hasta" className="text-xs">Hasta</Label>
            <Input
              id="hist-hasta"
              type="date"
              value={filters.hasta ?? ''}
              onChange={(e) =>
                onChange({ ...filters, hasta: e.target.value || undefined })
              }
            />
          </div>

          {/* ToggleGroup Agrupación */}
          <div className="space-y-1">
            <span className="text-xs font-medium block">Agrupar por</span>
            <div
              role="group"
              aria-label="Agrupación temporal"
              className="grid grid-cols-3 rounded-md border bg-muted/40 p-0.5 h-9"
            >
              {AGRUPACION_OPTIONS.map((opt) => {
                const active = filters.agrupacion === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, agrupacion: opt.value })}
                    className={cn(
                      'rounded-sm text-xs font-medium transition-colors',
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
      </CardContent>
    </Card>
  )
}
