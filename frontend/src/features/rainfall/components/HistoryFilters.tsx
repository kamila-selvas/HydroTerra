import { Download, Filter, RotateCcw } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/Card';
import { FormField, Input, Select } from '@/shared/components/FormControls';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';
import type {
  AgrupacionPeriodo,
  Estacion,
  ParcelaOption,
  RainfallHistoryFilters,
} from '../types';

interface HistoryFiltersProps {
  filters: RainfallHistoryFilters;
  defaultFilters: RainfallHistoryFilters;
  estaciones: Estacion[];
  parcelas: ParcelaOption[];
  hasFilteredEvents: boolean;
  onChange: (next: RainfallHistoryFilters) => void;
  onReset: () => void;
  onExportCsv: () => void;
}

const AGRUPACION_OPTIONS: { value: AgrupacionPeriodo; label: string }[] = [
  { value: 'dia', label: 'Día' },
  { value: 'mes', label: 'Mes' },
  { value: 'anio', label: 'Año' },
];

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
  );

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
            <Filter className="h-4 w-4 text-hydro" />
            Filtros y agrupación
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilter && (
              <Button variant="ghost" size="sm" onClick={onReset} className="text-xs">
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar filtros
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={onExportCsv} disabled={!hasFilteredEvents}>
              <Download className="h-4 w-4 text-hydro" />
              Exportar CSV
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FormField label="Estación" htmlFor="hist-estacion">
            <Select
              id="hist-estacion"
              value={filters.estacionId ?? ''}
              onChange={(e) => onChange({ ...filters, estacionId: e.target.value || undefined })}
            >
              <option value="">Todas las estaciones</option>
              {estaciones.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.clave} · {est.nombre}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Parcela" htmlFor="hist-parcela">
            <Select
              id="hist-parcela"
              value={filters.parcelaId ?? ''}
              onChange={(e) => onChange({ ...filters, parcelaId: e.target.value || undefined })}
            >
              <option value="">Todas las parcelas</option>
              {parcelas.map((par) => (
                <option key={par.id} value={par.id}>
                  {par.nombre}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Desde" htmlFor="hist-desde">
            <Input
              id="hist-desde"
              type="date"
              value={filters.desde ?? ''}
              onChange={(e) => onChange({ ...filters, desde: e.target.value || undefined })}
            />
          </FormField>

          <FormField label="Hasta" htmlFor="hist-hasta">
            <Input
              id="hist-hasta"
              type="date"
              value={filters.hasta ?? ''}
              onChange={(e) => onChange({ ...filters, hasta: e.target.value || undefined })}
            />
          </FormField>

          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-ink-primary">Agrupar por</span>
            <div
              role="group"
              aria-label="Agrupación temporal"
              className="grid h-10 grid-cols-3 rounded border border-border-interactive bg-surface-subtle p-0.5"
            >
              {AGRUPACION_OPTIONS.map((opt) => {
                const active = filters.agrupacion === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, agrupacion: opt.value })}
                    className={cn(
                      'rounded text-xs font-semibold transition-colors',
                      active
                        ? 'bg-brand-secondary text-white shadow-sm'
                        : 'text-ink-secondary hover:text-ink-primary',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
