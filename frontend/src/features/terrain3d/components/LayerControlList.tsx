import { Layers, Sparkles } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import type {
  HydrologyOverlayContract,
  TerrainLayerVisibilityState,
  TerrainSurfaceMode,
} from '@/features/terrain3d/types/terrain.types';
import type { TerrainOverlayKey } from '@/features/terrain3d/hooks/useTerrainViewportStore';
import { cn } from '@/shared/utils/cn';

interface LayerControlListProps {
  layers: TerrainLayerVisibilityState;
  hydrologyContract?: HydrologyOverlayContract;
  onChangeSurfaceMode: (mode: TerrainSurfaceMode) => void;
  onChangeSurfaceOpacity: (opacity: number) => void;
  onToggleLayer: (key: TerrainOverlayKey) => void;
  onChangeLayerOpacity: (key: TerrainOverlayKey, opacity: number) => void;
}

const SURFACE_OPTIONS: Array<{
  id: TerrainSurfaceMode;
  label: string;
  tag: string;
  description: string;
}> = [
  {
    id: 'elevation',
    label: 'Elevaciones (DEM)',
    tag: 'RF-02',
    description: 'Rampa hipsométrica en m s.n.m.',
  },
  {
    id: 'slope',
    label: 'Pendientes',
    tag: 'RF-05',
    description: 'Clasificación de inclinación en % y °',
  },
  {
    id: 'accumulation',
    label: 'Acumulación de flujo',
    tag: 'RF-05',
    description: 'Intensidad de drenaje superficial',
  },
  {
    id: 'aspect',
    label: 'Orientación de laderas',
    tag: 'Complementaria',
    description: 'Exposición cardinal (aspecto)',
  },
];

const OVERLAY_ITEMS: Array<{
  key: TerrainOverlayKey;
  label: string;
  swatch: string;
  tag: string;
}> = [
  { key: 'contours', label: 'Curvas de nivel', swatch: '#1E293B', tag: 'RF-02' },
  { key: 'reliefZones', label: 'Zonas altas y bajas', swatch: '#92400E', tag: 'RF-02' },
  { key: 'depressions', label: 'Depresiones locales', swatch: '#6D28D9', tag: 'RF-02' },
  { key: 'flowVectors', label: 'Dirección de flujo (D8)', swatch: '#0284C7', tag: 'RF-05' },
  {
    key: 'runoffRoutes',
    label: 'Rutas y trayectorias de escurrimiento',
    swatch: '#0369A1',
    tag: 'RF-05',
  },
  {
    key: 'convergenceZones',
    label: 'Zonas de convergencia hídrica',
    swatch: '#0C4A6E',
    tag: 'RF-05',
  },
];

export function LayerControlList({
  layers,
  hydrologyContract,
  onChangeSurfaceMode,
  onChangeSurfaceOpacity,
  onToggleLayer,
  onChangeLayerOpacity,
}: LayerControlListProps) {
  return (
    <div className="space-y-4">
      {/* 1. Superficie temática principal */}
      <section aria-labelledby="surface-mode-heading">
        <div className="mb-2 flex items-center justify-between">
          <h3
            id="surface-mode-heading"
            className="text-xs font-bold uppercase tracking-wider text-ink-primary"
          >
            Superficie temática del terreno
          </h3>
          <span className="font-mono text-[11px] font-semibold text-ink-secondary">
            {Math.round(layers.surfaceOpacity * 100)} %
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Modo temático de superficie">
          {SURFACE_OPTIONS.map((opt) => {
            const active = layers.surfaceMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`surface-mode-${opt.id}`}
                onClick={() => onChangeSurfaceMode(opt.id)}
                className={cn(
                  'flex w-full items-start justify-between gap-2 rounded border px-3 py-2 text-left transition-colors',
                  active
                    ? 'border-brand-forest bg-brand-tint text-brand-forest'
                    : 'border-border-subtle bg-surface-card text-ink-primary hover:border-border-interactive hover:bg-surface-subtle',
                )}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold leading-snug">{opt.label}</div>
                  <div className="text-[11.5px] text-ink-secondary">{opt.description}</div>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase',
                    active
                      ? 'bg-brand-forest text-white'
                      : 'border border-border-subtle bg-surface-bg text-ink-secondary',
                  )}
                >
                  {opt.tag}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center gap-2 rounded border border-border-light bg-surface-bg px-2.5 py-1.5">
          <label
            htmlFor="surface-opacity-slider"
            className="whitespace-nowrap text-xs font-semibold text-ink-primary"
          >
            Opacidad malla
          </label>
          <input
            id="surface-opacity-slider"
            type="range"
            min={0.25}
            max={1}
            step={0.05}
            value={layers.surfaceOpacity}
            onChange={(e) => onChangeSurfaceOpacity(parseFloat(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-brand-forest"
            aria-label="Opacidad de la superficie del terreno"
          />
        </div>
      </section>

      {/* 2. Capas vectoriales RF-02 y RF-05 con visibilidad y opacidad independientes */}
      <section aria-labelledby="overlays-heading" className="border-t border-border-light pt-3.5">
        <div className="mb-2 flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
          <h3
            id="overlays-heading"
            className="text-xs font-bold uppercase tracking-wider text-ink-primary"
          >
            Capas topográficas y de flujo
          </h3>
        </div>

        <div className="space-y-2">
          {OVERLAY_ITEMS.map((item) => {
            const state = layers[item.key];
            return (
              <div
                key={item.key}
                className="rounded border border-border-subtle bg-surface-card px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex min-w-0 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={state.visible}
                      onChange={() => onToggleLayer(item.key)}
                      data-testid={`toggle-layer-${item.key}`}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border-border-interactive accent-hydro"
                    />
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-ink-primary/25"
                      style={{ backgroundColor: item.swatch }}
                      aria-hidden="true"
                    />
                    <span className="text-[13px] font-semibold leading-snug text-ink-primary">
                      {item.label}
                    </span>
                  </label>
                  <span className="shrink-0 font-mono text-[10.5px] font-semibold text-ink-secondary">
                    {item.tag}
                  </span>
                </div>

                {state.visible && (
                  <div className="mt-2 flex items-center gap-2 pl-6">
                    <label
                      htmlFor={`opacity-${item.key}`}
                      className="text-[11px] font-semibold text-ink-secondary"
                    >
                      Opacidad
                    </label>
                    <input
                      id={`opacity-${item.key}`}
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={state.opacity}
                      data-testid={`opacity-layer-${item.key}`}
                      onChange={(e) => onChangeLayerOpacity(item.key, parseFloat(e.target.value))}
                      className="h-1.5 flex-1 cursor-pointer accent-hydro"
                      aria-label={`Opacidad de ${item.label}`}
                    />
                    <span className="w-9 text-right font-mono text-[11px] font-semibold text-ink-primary">
                      {Math.round(state.opacity * 100)} %
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Puerto extensible RF-02.10 para capas hidrológicas externas (RF-06/07/08) */}
      <section aria-labelledby="ext-hydro-heading" className="border-t border-border-light pt-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
            <h3
              id="ext-hydro-heading"
              className="text-xs font-bold uppercase tracking-wider text-ink-primary"
            >
              Capas hidrológicas externas
            </h3>
          </div>
          <Badge variant="hydro" className="px-1.5 py-0 text-[10px]">
            RF-02.10
          </Badge>
        </div>

        {hydrologyContract && hydrologyContract.layers.length > 0 ? (
          <div className="space-y-2">
            {hydrologyContract.layers.map((ext) => (
              <div
                key={ext.id}
                className="rounded border border-hydro/40 bg-hydro-tint/40 px-2.5 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-ink-primary">
                    <input
                      type="checkbox"
                      checked={ext.visible}
                      onChange={() => hydrologyContract.onToggleLayer?.(ext.id, !ext.visible)}
                      className="h-4 w-4 accent-hydro"
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: ext.color }}
                      aria-hidden="true"
                    />
                    <span>{ext.label}</span>
                  </label>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    {Math.round(ext.opacity * 100)} %
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded border border-dashed border-border-interactive bg-surface-bg p-2.5 text-[12px] leading-relaxed text-ink-secondary">
            Puerto preparado (<code className="font-mono text-[11px] text-ink-primary">HydrologyOverlayContract</code>) para
            superponer resultados de <strong className="text-ink-primary">RF-06 / RF-07 / RF-08</strong> desde{' '}
            <code className="font-mono text-[11px] text-ink-primary">features/hydrology/</code> sin modificar el visor 3D.
          </p>
        )}
      </section>
    </div>
  );
}
