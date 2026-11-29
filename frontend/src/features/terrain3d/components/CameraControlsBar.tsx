import { Compass, Eye, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import type { CameraPreset } from '@/features/terrain3d/types/terrain.types';
import type { CameraActionSignal } from '@/features/terrain3d/hooks/useTerrainViewportStore';
import { cn } from '@/shared/utils/cn';

interface CameraControlsBarProps {
  activePreset: CameraPreset;
  verticalExaggeration: number;
  onSelectPreset: (preset: CameraPreset) => void;
  onCameraAction: (type: Exclude<CameraActionSignal['type'], 'preset' | 'focus-lonlat'>) => void;
  onChangeVerticalExaggeration: (value: number) => void;
}

const PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'isometric', label: 'Isométrica' },
  { id: 'top', label: 'Cenital' },
  { id: 'south-profile', label: 'Perfil S' },
  { id: 'west-profile', label: 'Perfil O' },
];

export function CameraControlsBar({
  activePreset,
  verticalExaggeration,
  onSelectPreset,
  onCameraAction,
  onChangeVerticalExaggeration,
}: CameraControlsBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Controles de cámara 3D y exageración vertical"
      className="pointer-events-auto flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 rounded-md border border-border-subtle bg-surface-card/95 p-1.5 shadow-sm backdrop-blur-sm"
    >
      {/* Presets de vista */}
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Vistas predefinidas">
        <span className="hidden items-center gap-1 px-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-secondary sm:inline-flex">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Vista
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectPreset(preset.id)}
            aria-pressed={activePreset === preset.id}
            className={cn(
              'min-h-[30px] rounded px-2 py-1 text-xs font-semibold transition-colors',
              activePreset === preset.id
                ? 'bg-brand-forest text-white'
                : 'border border-border-subtle bg-surface-card text-ink-primary hover:bg-surface-subtle',
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="hidden h-5 w-px bg-border-light sm:block" aria-hidden="true" />

      {/* Controles de órbita y zoom accesibles */}
      <div className="flex items-center gap-1" role="group" aria-label="Navegación de cámara">
        <button
          type="button"
          onClick={() => onCameraAction('zoom-in')}
          title="Acercar cámara (+)"
          aria-label="Acercar cámara"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-border-subtle bg-surface-card text-ink-primary hover:border-border-interactive hover:bg-surface-subtle"
        >
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('zoom-out')}
          title="Alejar cámara (-)"
          aria-label="Alejar cámara"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-border-subtle bg-surface-card text-ink-primary hover:border-border-interactive hover:bg-surface-subtle"
        >
          <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('rotate-left')}
          title="Rotar a la izquierda (Flecha izquierda)"
          aria-label="Rotar cámara a la izquierda"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-border-subtle bg-surface-card text-ink-primary hover:border-border-interactive hover:bg-surface-subtle"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('rotate-right')}
          title="Rotar a la derecha (Flecha derecha)"
          aria-label="Rotar cámara a la derecha"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-border-subtle bg-surface-card text-ink-primary hover:border-border-interactive hover:bg-surface-subtle"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('reset')}
          title="Restablecer cámara (R)"
          aria-label="Restablecer cámara"
          className="inline-flex min-h-[30px] items-center gap-1 rounded border border-border-interactive bg-surface-card px-2 py-1 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Restablecer</span>
        </button>
      </div>

      <div className="hidden h-5 w-px bg-border-light md:block" aria-hidden="true" />

      {/* Exageración vertical (mejora complementaria) */}
      <div
        className="flex items-center gap-2 px-1"
        title="Mejora complementaria: ajusta la escala vertical del relieve para facilitar la lectura visual"
      >
        <label
          htmlFor="terrain-vertical-exaggeration"
          className="whitespace-nowrap text-xs font-semibold text-ink-primary"
        >
          Relieve Z:
        </label>
        <input
          id="terrain-vertical-exaggeration"
          type="range"
          min={1}
          max={5}
          step={0.25}
          value={verticalExaggeration}
          onChange={(e) => onChangeVerticalExaggeration(parseFloat(e.target.value))}
          className="h-1.5 w-20 cursor-pointer accent-brand-forest sm:w-24"
          aria-label="Factor de exageración vertical del relieve"
        />
        <span className="min-w-[34px] text-right font-mono text-xs font-bold text-brand-forest">
          {verticalExaggeration.toFixed(1)}×
        </span>
      </div>
    </div>
  );
}
