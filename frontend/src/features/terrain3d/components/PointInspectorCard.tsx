import { Crosshair, X } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import type { InspectedTerrainPoint } from '@/features/terrain3d/types/terrain.types';

interface PointInspectorCardProps {
  point: InspectedTerrainPoint | null;
  onClose: () => void;
}

export function PointInspectorCard({ point, onClose }: PointInspectorCardProps) {
  if (!point) return null;

  return (
    <div
      data-testid="terrain-point-inspector"
      role="region"
      aria-label="Inspección topográfica puntual"
      className="pointer-events-auto w-[272px] max-w-[calc(100vw-2rem)] rounded-md border border-border-subtle bg-surface-card/95 p-3 text-xs shadow-md backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-2 border-b border-border-light pb-2">
        <div className="flex items-center gap-1.5">
          <Crosshair className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
          <span className="font-bold text-ink-primary">Inspección puntual (demo)</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar inspección puntual"
          className="rounded p-0.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
        <div>
          <div className="text-[11px] font-semibold text-ink-secondary">Elevación</div>
          <div className="font-mono text-sm font-bold text-ink-primary">
            {point.elevationM.toFixed(1)} <span className="text-[11px] font-normal">m s.n.m.</span>
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-ink-secondary">Pendiente</div>
          <div className="font-mono text-sm font-bold text-ink-primary">
            {point.slopePct.toFixed(1)} %{' '}
            <span className="text-[11px] font-normal text-ink-secondary">
              ({point.slopeDeg.toFixed(1)}°)
            </span>
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-ink-secondary">Orientación</div>
          <div className="font-mono text-xs font-semibold text-ink-primary">
            {point.aspectCardinal} ({point.aspectDeg.toFixed(0)}°)
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-ink-secondary">Acumulación flujo</div>
          <div className="font-mono text-xs font-semibold text-hydro">
            {point.accumulationClass} ({point.flowAccumulationNorm.toFixed(2)})
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border-light pt-2">
        <span className="font-mono text-[11px] text-ink-secondary">
          {point.lat.toFixed(5)}, {point.lon.toFixed(5)}
        </span>
        <Badge variant={point.insideParcel ? 'success' : 'neutral'} className="px-1.5 py-0 text-[10.5px]">
          {point.insideParcel ? 'Dentro de parcela' : 'Contexto'}
        </Badge>
      </div>
    </div>
  );
}
