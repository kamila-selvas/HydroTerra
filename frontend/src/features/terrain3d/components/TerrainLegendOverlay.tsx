import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ScientificLegend } from '@/shared/components/ScientificLegend';
import type {
  DemMeshDataset,
  HydrologyOverlayLayer,
  TerrainLayerVisibilityState,
} from '@/features/terrain3d/types/terrain.types';
import { getSurfaceLegendConfig } from '@/features/terrain3d/utils/colorRamps';

interface TerrainLegendOverlayProps {
  dem: DemMeshDataset;
  layers: TerrainLayerVisibilityState;
  externalOverlays?: HydrologyOverlayLayer[];
}

export function TerrainLegendOverlay({
  dem,
  layers,
  externalOverlays = [],
}: TerrainLegendOverlayProps) {
  const [collapsed, setCollapsed] = useState(false);
  const surfaceLegend = getSurfaceLegendConfig(
    layers.surfaceMode,
    dem.stats.minElevationM,
    dem.stats.maxElevationM,
  );

  const activeVectorBadges: Array<{ label: string; color: string; style: 'line' | 'dot' }> = [
    { label: 'Límite de parcela', color: '#14532D', style: 'line' },
  ];
  if (layers.contours.visible) {
    activeVectorBadges.push({ label: 'Curvas de nivel', color: '#1E293B', style: 'line' });
  }
  if (layers.runoffRoutes.visible) {
    activeVectorBadges.push({ label: 'Rutas de escurrimiento', color: '#0369A1', style: 'line' });
  }
  if (layers.flowVectors.visible) {
    activeVectorBadges.push({ label: 'Dirección de flujo (D8)', color: '#0284C7', style: 'line' });
  }
  if (layers.convergenceZones.visible) {
    activeVectorBadges.push({ label: 'Convergencia hídrica', color: '#0C4A6E', style: 'dot' });
  }
  if (layers.depressions.visible) {
    activeVectorBadges.push({ label: 'Depresiones locales', color: '#6D28D9', style: 'dot' });
  }
  if (layers.reliefZones.visible) {
    activeVectorBadges.push({ label: 'Zona alta', color: '#92400E', style: 'dot' });
    activeVectorBadges.push({ label: 'Zona baja', color: '#0F766E', style: 'dot' });
  }
  for (const ext of externalOverlays) {
    if (ext.visible) {
      activeVectorBadges.push({ label: ext.label, color: ext.color, style: 'line' });
    }
  }

  return (
    <div className="pointer-events-auto w-[280px] max-w-[calc(100vw-2rem)]">
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-surface-card/95 px-3 py-1.5 text-xs font-bold text-ink-primary shadow-sm hover:bg-surface-subtle"
        >
          Leyenda científica
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : (
        <div className="rounded-md border border-border-subtle bg-surface-card/95 shadow-sm backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-border-light px-3 py-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
              Leyenda científica (demo)
            </span>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Contraer leyenda científica"
              className="rounded p-0.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="p-2">
            <ScientificLegend
              title={surfaceLegend.title}
              unit={surfaceLegend.unit}
              items={surfaceLegend.items}
            />
            {activeVectorBadges.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-border-light px-1 pt-2 text-[11px] text-ink-primary">
                {activeVectorBadges.map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5 font-medium">
                    <span
                      className={
                        item.style === 'dot'
                          ? 'inline-block h-2.5 w-2.5 rounded-full'
                          : 'inline-block h-1 w-3.5 rounded-full'
                      }
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    {item.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
