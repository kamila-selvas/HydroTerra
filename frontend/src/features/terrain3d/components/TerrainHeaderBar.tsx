import { Box, Map, SlidersHorizontal, Upload } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { Select } from '@/shared/components/FormControls';
import { ProvenanceBadge } from '@/shared/components/Badge';
import type { Parcel } from '@/shared/types/domain.types';
import type { TerrainViewMode } from '@/features/terrain3d/types/terrain.types';
import { cn } from '@/shared/utils/cn';

interface TerrainHeaderBarProps {
  parcels: Parcel[];
  activeParcel: Parcel;
  viewMode: TerrainViewMode;
  canUploadDem: boolean;
  onSelectParcel: (parcelId: string) => void;
  onChangeViewMode: (mode: TerrainViewMode) => void;
  onOpenDemModal: () => void;
  onToggleMobilePanel: () => void;
}

export function TerrainHeaderBar({
  parcels,
  activeParcel,
  viewMode,
  canUploadDem,
  onSelectParcel,
  onChangeViewMode,
  onOpenDemModal,
  onToggleMobilePanel,
}: TerrainHeaderBarProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-border-subtle bg-surface-card px-3 py-2.5 sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-extrabold tracking-tight text-ink-primary sm:text-lg">
              Terreno 3D y Análisis Topográfico
            </h1>
            <ProvenanceBadge provenance="estimated" isDemo />
          </div>
          <p className="truncate text-xs text-ink-secondary">
            {activeParcel.region} · {activeParcel.areaHa} ha
          </p>
        </div>

        {/* Selector rápido de parcela visible en móvil/tablet y sincronizado con header */}
        <div className="flex items-center gap-1.5 md:hidden">
          <label htmlFor="terrain-parcel-select" className="sr-only">
            Seleccionar parcela para análisis 3D
          </label>
          <Select
            id="terrain-parcel-select"
            value={activeParcel.id}
            onChange={(e) => onSelectParcel(e.target.value)}
            className="min-h-[34px] max-w-[240px] py-1 text-xs"
            aria-label="Seleccionar parcela para análisis topográfico"
          >
            {parcels.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Selector sincronizado 3D / 2D */}
        <div
          role="group"
          aria-label="Modo de visualización del terreno"
          className="inline-flex rounded border border-border-interactive bg-surface-bg p-0.5"
        >
          <button
            type="button"
            data-testid="view-mode-3d"
            aria-pressed={viewMode === '3d'}
            onClick={() => onChangeViewMode('3d')}
            className={cn(
              'inline-flex min-h-[32px] items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-bold transition-colors',
              viewMode === '3d'
                ? 'bg-brand-forest text-white shadow-sm'
                : 'text-ink-primary hover:bg-surface-subtle',
            )}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            Vista 3D
          </button>
          <button
            type="button"
            data-testid="view-mode-2d"
            aria-pressed={viewMode === '2d'}
            onClick={() => onChangeViewMode('2d')}
            className={cn(
              'inline-flex min-h-[32px] items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-bold transition-colors',
              viewMode === '2d'
                ? 'bg-hydro text-white shadow-sm'
                : 'text-ink-primary hover:bg-surface-subtle',
            )}
          >
            <Map className="h-3.5 w-3.5" aria-hidden="true" />
            Mapa 2D
          </button>
        </div>

        {/* Botón Cargar DEM estrictamente por RBAC */}
        {canUploadDem && (
          <Button
            variant="outline"
            size="sm"
            data-testid="open-dem-upload-btn"
            onClick={onOpenDemModal}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cargar DEM</span>
          </Button>
        )}

        {/* Botón de panel lateral en tablet/móvil */}
        <Button
          variant="hydro"
          size="sm"
          className="xl:hidden"
          data-testid="toggle-terrain-panel-btn"
          onClick={onToggleMobilePanel}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Capas y análisis</span>
        </Button>
      </div>
    </div>
  );
}
