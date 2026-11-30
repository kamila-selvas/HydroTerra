import type { RunoffRoute } from '@/features/terrain3d/types/terrain.types';
import { cn } from '@/shared/utils/cn';

interface ElevationProfileChartProps {
  routes: RunoffRoute[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
}

export function ElevationProfileChart({
  routes,
  selectedRouteId,
  onSelectRoute,
}: ElevationProfileChartProps) {
  if (routes.length === 0) return null;

  const activeRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0];
  const pts = activeRoute.elevationProfile;
  if (pts.length < 2) return null;

  const minZ = Math.min(...pts.map((p) => p.elevationM));
  const maxZ = Math.max(...pts.map((p) => p.elevationM));
  const zSpan = Math.max(0.5, maxZ - minZ);
  const maxDist = Math.max(1, pts[pts.length - 1].distanceM);

  const width = 300;
  const height = 112;
  const padLeft = 38;
  const padRight = 10;
  const padTop = 12;
  const padBottom = 22;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const svgPoints = pts.map((p) => {
    const x = padLeft + (p.distanceM / maxDist) * plotW;
    const y = padTop + (1 - (p.elevationM - minZ) / zSpan) * plotH;
    return { x, y };
  });

  const linePath = svgPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${(padLeft + plotW).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${padLeft.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  return (
    <section
      aria-labelledby="elevation-profile-heading"
      className="rounded-md border border-border-subtle bg-surface-card p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h4
          id="elevation-profile-heading"
          className="text-xs font-bold uppercase tracking-wider text-ink-primary"
        >
          Perfil de elevación
        </h4>
        <span className="rounded border border-border-subtle bg-surface-bg px-1.5 py-0.5 text-[10px] font-bold text-ink-secondary">
          Complementaria
        </span>
      </div>

      {/* Selector de ruta de escurrimiento */}
      <div className="mt-2 flex flex-wrap gap-1">
        {routes.map((route) => {
          const active = route.id === activeRoute.id;
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => onSelectRoute(route.id)}
              aria-pressed={active}
              className={cn(
                'rounded px-2 py-1 text-[11px] font-semibold transition-colors',
                active
                  ? 'bg-hydro text-white'
                  : 'border border-border-subtle bg-surface-bg text-ink-primary hover:bg-surface-subtle',
              )}
            >
              {route.order === 'primary' ? 'Principal' : route.name.replace('Trayectoria secundaria ', 'Sec. ')}
            </button>
          );
        })}
      </div>

      {/* Gráfica SVG accesible */}
      <div className="mt-2.5 overflow-hidden rounded border border-border-light bg-surface-bg p-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[112px] w-full"
          role="img"
          aria-label={`Perfil de elevación de ${activeRoute.name}: de ${activeRoute.startElevationM} a ${activeRoute.endElevationM} m s.n.m. en ${activeRoute.lengthMeters} metros`}
        >
          {/* Líneas de referencia */}
          <line
            x1={padLeft}
            y1={padTop}
            x2={padLeft + plotW}
            y2={padTop}
            stroke="#CBD5E1"
            strokeDasharray="3 3"
          />
          <line
            x1={padLeft}
            y1={padTop + plotH}
            x2={padLeft + plotW}
            y2={padTop + plotH}
            stroke="#94A3B8"
          />
          <line
            x1={padLeft}
            y1={padTop}
            x2={padLeft}
            y2={padTop + plotH}
            stroke="#94A3B8"
          />

          {/* Área y línea del perfil */}
          <path d={areaPath} fill="#0369A1" fillOpacity={0.14} />
          <path d={linePath} fill="none" stroke="#0369A1" strokeWidth={2.2} />

          {/* Etiquetas de ejes */}
          <text x={padLeft - 4} y={padTop + 4} textAnchor="end" fontSize="9.5" fill="#475569" fontFamily="monospace">
            {maxZ.toFixed(0)}m
          </text>
          <text
            x={padLeft - 4}
            y={padTop + plotH}
            textAnchor="end"
            fontSize="9.5"
            fill="#475569"
            fontFamily="monospace"
          >
            {minZ.toFixed(0)}m
          </text>
          <text
            x={padLeft}
            y={height - 5}
            textAnchor="start"
            fontSize="9.5"
            fill="#475569"
            fontFamily="monospace"
          >
            0 m
          </text>
          <text
            x={padLeft + plotW}
            y={height - 5}
            textAnchor="end"
            fontSize="9.5"
            fill="#475569"
            fontFamily="monospace"
          >
            {maxDist.toFixed(0)} m
          </text>
        </svg>
      </div>

      {/* Resumen numérico del perfil */}
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
        <div className="rounded bg-surface-bg px-1.5 py-1">
          <div className="font-sans text-[10px] font-semibold text-ink-secondary">Longitud</div>
          <div className="font-bold text-ink-primary">{activeRoute.lengthMeters.toFixed(0)} m</div>
        </div>
        <div className="rounded bg-surface-bg px-1.5 py-1">
          <div className="font-sans text-[10px] font-semibold text-ink-secondary">Desnivel</div>
          <div className="font-bold text-ink-primary">
            −{(activeRoute.startElevationM - activeRoute.endElevationM).toFixed(1)} m
          </div>
        </div>
        <div className="rounded bg-surface-bg px-1.5 py-1">
          <div className="font-sans text-[10px] font-semibold text-ink-secondary">Pend. media</div>
          <div className="font-bold text-hydro">{activeRoute.meanSlopePct.toFixed(1)} %</div>
        </div>
      </div>
    </section>
  );
}
