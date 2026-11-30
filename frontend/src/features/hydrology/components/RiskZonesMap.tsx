import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection, Polygon } from 'geojson';
import {
  AlertTriangle,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { createRasterStyle } from '@/shared/components/map/mapStyles';
import { ErrorState } from '@/shared/components/StateFeedback';
import type { MapBaseLayerKey } from '@/shared/types/domain.types';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import type {
  BoundingBox,
  OverflowPoint,
  RiskMapResponse,
  RiskZoneProperties,
} from '../types';
import { EstimatedModelBadge } from './SimulationNotice';

const BASEMAP_OPTIONS: { key: MapBaseLayerKey; label: string }[] = [
  { key: 'osm', label: 'Calles' },
  { key: 'topo', label: 'Topográfico' },
  { key: 'satellite', label: 'Satelital' },
];

export interface RiskMapHandle {
  getCanvas: () => HTMLCanvasElement | null;
  focusPoint: (coords: [number, number], zoom?: number) => void;
}

interface RiskZonesMapProps {
  riskData: RiskMapResponse | null;
  reclassifiedZones: FeatureCollection<Polygon, RiskZoneProperties> | null;
  isFetching: boolean;
  mapBaseLayer: MapBaseLayerKey;
  onBaseLayerChange: (layer: MapBaseLayerKey) => void;
  opacity: number;
  onOpacityChange: (value: number) => void;
}

type InspectedFeature =
  | { kind: 'point'; data: OverflowPoint }
  | { kind: 'zone'; sector: string; nivel: string; valor: number; unidad: string; color: string };

export const RiskZonesMap = forwardRef<RiskMapHandle, RiskZonesMapProps>(function RiskZonesMap(
  {
    riskData,
    reclassifiedZones,
    isFetching,
    mapBaseLayer,
    onBaseLayerChange,
    opacity,
    onOpacityChange,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const lastFittedParcelRef = useRef<string | null>(null);

  const [showOverflowPoints, setShowOverflowPoints] = useState(true);
  const [showNeighbors, setShowNeighbors] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: 16.2082,
    lng: -93.2265,
  });
  const [inspected, setInspected] = useState<InspectedFeature | null>(null);

  const riskDataRef = useRef(riskData);
  const zonesRef = useRef(reclassifiedZones);
  const opacityRef = useRef(opacity);
  const showOverflowRef = useRef(showOverflowPoints);
  const showNeighborsRef = useRef(showNeighbors);

  riskDataRef.current = riskData;
  zonesRef.current = reclassifiedZones;
  opacityRef.current = opacity;
  showOverflowRef.current = showOverflowPoints;
  showNeighborsRef.current = showNeighbors;

  useImperativeHandle(
    ref,
    () => ({
      getCanvas: () => mapRef.current?.getCanvas() ?? null,
      focusPoint: (coords: [number, number], zoom = 16.2) => {
        mapRef.current?.flyTo({ center: coords, zoom, duration: 650 });
      },
    }),
    [],
  );

  const syncRiskLayers = useCallback((map: maplibregl.Map) => {
    const data = riskDataRef.current;
    const zones = zonesRef.current;
    if (!data || !zones || !map.isStyleLoaded()) return;

    const fillOpacity = opacityRef.current;
    const neighborVis = showNeighborsRef.current ? 'visible' : 'none';
    const overflowVis = showOverflowRef.current ? 'visible' : 'none';

    // 1. Parcelas colindantes afectadas (borde discontinuo exterior)
    const existingNeighbors = map.getSource('risk-neighbors-source') as GeoJSONSource | undefined;
    if (!existingNeighbors) {
      map.addSource('risk-neighbors-source', {
        type: 'geojson',
        data: data.neighborParcelsGeoJson,
      });
    } else {
      existingNeighbors.setData(data.neighborParcelsGeoJson);
    }

    if (!map.getLayer('risk-neighbors-fill')) {
      map.addLayer({
        id: 'risk-neighbors-fill',
        type: 'fill',
        source: 'risk-neighbors-source',
        layout: { visibility: neighborVis },
        paint: {
          'fill-color': [
            'match',
            ['get', 'nivelRiesgo'],
            'muy_alto',
            '#DC2626',
            'alto',
            '#F97316',
            'moderado',
            '#EAB308',
            '#84CC16',
          ],
          'fill-opacity': 0.22,
        },
      });
    } else {
      map.setLayoutProperty('risk-neighbors-fill', 'visibility', neighborVis);
    }

    if (!map.getLayer('risk-neighbors-outline')) {
      map.addLayer({
        id: 'risk-neighbors-outline',
        type: 'line',
        source: 'risk-neighbors-source',
        layout: { visibility: neighborVis },
        paint: {
          'line-color': '#B91C1C',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      });
    } else {
      map.setLayoutProperty('risk-neighbors-outline', 'visibility', neighborVis);
    }

    // 2. Zonas de riesgo reclasificadas en vivo (5 niveles)
    const existingZones = map.getSource('risk-zones-source') as GeoJSONSource | undefined;
    if (!existingZones) {
      map.addSource('risk-zones-source', {
        type: 'geojson',
        data: zones,
      });
    } else {
      existingZones.setData(zones);
    }

    if (!map.getLayer('risk-zones-fill')) {
      map.addLayer({
        id: 'risk-zones-fill',
        type: 'fill',
        source: 'risk-zones-source',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': fillOpacity,
        },
      });
    } else {
      map.setPaintProperty('risk-zones-fill', 'fill-opacity', fillOpacity);
    }

    if (!map.getLayer('risk-zones-grid')) {
      map.addLayer({
        id: 'risk-zones-grid',
        type: 'line',
        source: 'risk-zones-source',
        paint: {
          'line-color': '#FFFFFF',
          'line-opacity': Math.min(0.35, fillOpacity * 0.4),
          'line-width': 0.6,
        },
      });
    } else {
      map.setPaintProperty('risk-zones-grid', 'line-opacity', Math.min(0.35, fillOpacity * 0.4));
    }

    // 3. Polígono de la parcela activa
    const parcelFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [data.parcelPolygon],
    };
    const existingParcel = map.getSource('risk-parcel-source') as GeoJSONSource | undefined;
    if (!existingParcel) {
      map.addSource('risk-parcel-source', {
        type: 'geojson',
        data: parcelFc,
      });
    } else {
      existingParcel.setData(parcelFc);
    }

    if (!map.getLayer('risk-parcel-halo')) {
      map.addLayer({
        id: 'risk-parcel-halo',
        type: 'line',
        source: 'risk-parcel-source',
        paint: {
          'line-color': '#FFFFFF',
          'line-width': 4.5,
          'line-opacity': 0.9,
        },
      });
    }

    if (!map.getLayer('risk-parcel-outline')) {
      map.addLayer({
        id: 'risk-parcel-outline',
        type: 'line',
        source: 'risk-parcel-source',
        paint: {
          'line-color': '#14532D',
          'line-width': 2.3,
        },
      });
    }

    // 4. Puntos de desbordamiento
    const existingOverflow = map.getSource('risk-overflow-source') as GeoJSONSource | undefined;
    if (!existingOverflow) {
      map.addSource('risk-overflow-source', {
        type: 'geojson',
        data: data.overflowPointsGeoJson,
      });
    } else {
      existingOverflow.setData(data.overflowPointsGeoJson);
    }

    if (!map.getLayer('risk-overflow-circle')) {
      map.addLayer({
        id: 'risk-overflow-circle',
        type: 'circle',
        source: 'risk-overflow-source',
        layout: { visibility: overflowVis },
        paint: {
          'circle-radius': 7.5,
          'circle-color': [
            'match',
            ['get', 'severidad'],
            'muy_alto',
            '#B91C1C',
            'alto',
            '#EA580C',
            '#D97706',
          ],
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 2.5,
        },
      });
    } else {
      map.setLayoutProperty('risk-overflow-circle', 'visibility', overflowVis);
    }
  }, []);

  const fitToBbox = useCallback((bbox: BoundingBox, immediate = false) => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(
      [
        [bbox[0], bbox[1]],
        [bbox[2], bbox[3]],
      ],
      { padding: 62, maxZoom: 16, duration: immediate ? 0 : 650 },
    );
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: createRasterStyle(mapBaseLayer),
        center: [-93.2265, 16.2082],
        zoom: 14.5,
        attributionControl: false,
        preserveDrawingBuffer: true,
      });
    } catch (err) {
      setMapError(
        err instanceof Error
          ? `No se pudo inicializar WebGL/MapLibre: ${err.message}`
          : 'No se pudo inicializar el mapa de riesgos.',
      );
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left');

    map.on('load', () => {
      setMapError(null);
      setMapReady(true);
      syncRiskLayers(map);
      if (riskDataRef.current) {
        lastFittedParcelRef.current = riskDataRef.current.parcelaId;
        fitToBbox(riskDataRef.current.bbox, true);
      }
    });

    map.on('mousemove', (e) => {
      setCursorCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    map.on('click', 'risk-overflow-circle', (e) => {
      const props = e.features?.[0]?.properties;
      if (!props) return;
      const matched = riskDataRef.current?.overflowPoints.find((p) => p.id === String(props.id));
      if (matched) {
        setInspected({ kind: 'point', data: matched });
      }
    });

    map.on('click', 'risk-zones-fill', (e) => {
      const overflowHit = map.queryRenderedFeatures(e.point, { layers: ['risk-overflow-circle'] });
      if (overflowHit.length > 0) return;
      const props = e.features?.[0]?.properties;
      if (!props || !riskDataRef.current) return;
      setInspected({
        kind: 'zone',
        sector: String(props.sector ?? 'Parcela'),
        nivel: String(props.etiquetaNivel ?? ''),
        valor: Number(props.valor ?? 0),
        unidad: riskDataRef.current.unidad,
        color: String(props.color ?? '#0369A1'),
      });
    });

    map.on('mouseenter', 'risk-overflow-circle', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'risk-overflow-circle', () => {
      map.getCanvas().style.cursor = '';
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !riskData || !reclassifiedZones) return;
    syncRiskLayers(map);
    if (lastFittedParcelRef.current !== riskData.parcelaId) {
      lastFittedParcelRef.current = riskData.parcelaId;
      fitToBbox(riskData.bbox, false);
    }
  }, [
    mapReady,
    riskData,
    reclassifiedZones,
    opacity,
    showOverflowPoints,
    showNeighbors,
    syncRiskLayers,
    fitToBbox,
  ]);

  const handleSelectBasemap = (nextLayer: MapBaseLayerKey) => {
    if (nextLayer === mapBaseLayer) return;
    onBaseLayerChange(nextLayer);
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(createRasterStyle(nextLayer));
    map.once('style.load', () => {
      syncRiskLayers(map);
    });
  };

  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-md border border-border-subtle bg-slate-200 lg:h-[520px]">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mapa interactivo de zonas de susceptibilidad a inundación y erosión"
      />

      {/* Controles superiores izquierdos */}
      <div className="absolute left-3 top-3 z-20 flex flex-col gap-2">
        <div
          role="group"
          aria-label="Selector de mapa base"
          className="inline-flex items-center gap-0.5 rounded-md border border-border-interactive bg-surface-card p-1 shadow-sm"
        >
          <Layers className="mx-1.5 hidden h-3.5 w-3.5 text-ink-secondary sm:block" aria-hidden="true" />
          {BASEMAP_OPTIONS.map((opt) => {
            const active = mapBaseLayer === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectBasemap(opt.key)}
                className={cn(
                  'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-brand-secondary text-white shadow-sm'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          role="toolbar"
          aria-label="Controles de zoom del mapa de riesgos"
          className="flex w-fit flex-col gap-1 rounded-md border border-border-subtle bg-surface-card p-1 shadow-sm"
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={() => mapRef.current?.zoomIn()}
            title="Acercar"
            aria-label="Acercar mapa"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => mapRef.current?.zoomOut()}
            title="Alejar"
            aria-label="Alejar mapa"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={!riskData}
            onClick={() => {
              if (riskData) fitToBbox(riskData.bbox, false);
            }}
            title="Encuadrar parcela"
            aria-label="Encuadrar parcela activa"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Controles flotantes derechos: opacidad y capas */}
      <div className="absolute right-3 top-3 z-20 w-[230px] max-w-[calc(100%-24px)] space-y-2 rounded-md border border-border-subtle bg-surface-card/95 p-3 shadow-md backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-ink-primary">
            Capas de riesgo
          </span>
          <EstimatedModelBadge className="px-1.5 py-0 text-[10px]" />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="risk-layer-opacity" className="font-semibold text-ink-secondary">
              Opacidad zonas
            </label>
            <span className="font-mono text-[11px] font-bold text-ink-primary">
              {Math.round(opacity * 100)} %
            </span>
          </div>
          <input
            id="risk-layer-opacity"
            type="range"
            min={10}
            max={100}
            step={5}
            value={Math.round(opacity * 100)}
            onChange={(e) => onOpacityChange(Number(e.target.value) / 100)}
            className="h-1.5 w-full cursor-pointer accent-hydro"
          />
        </div>

        <div className="space-y-1.5 border-t border-border-light pt-2 text-[11.5px]">
          <label className="flex cursor-pointer items-center justify-between rounded border border-border-light bg-surface-bg px-2.5 py-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-ink-primary">
              <AlertTriangle className="h-3.5 w-3.5 text-status-error" aria-hidden="true" />
              Desbordamientos
            </span>
            <input
              type="checkbox"
              checked={showOverflowPoints}
              onChange={() => setShowOverflowPoints((v) => !v)}
              className="h-3.5 w-3.5 cursor-pointer accent-brand-secondary"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded border border-border-light bg-surface-bg px-2.5 py-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-ink-primary">
              <MapPin className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
              Colindantes
            </span>
            <input
              type="checkbox"
              checked={showNeighbors}
              onChange={() => setShowNeighbors((v) => !v)}
              className="h-3.5 w-3.5 cursor-pointer accent-brand-secondary"
            />
          </label>
        </div>
      </div>

      {isFetching && (
        <div
          role="status"
          className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-hydro bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-hydro shadow-md"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Actualizando mapa de riesgo...
        </div>
      )}

      {/* Popup inline de inspección */}
      {inspected && (
        <div
          role="dialog"
          aria-label="Detalle del elemento seleccionado"
          className="absolute bottom-14 right-3 z-20 w-[275px] max-w-[calc(100%-24px)] rounded-md border border-border-interactive bg-surface-card p-3 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            {inspected.kind === 'point' ? (
              <div>
                <Badge variant={inspected.data.severidad === 'muy_alto' ? 'error' : 'warning'}>
                  Punto de desbordamiento
                </Badge>
                <h4 className="mt-1 text-xs font-bold text-ink-primary">{inspected.data.nombre}</h4>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-3 w-3 rounded-sm border border-ink-primary/40"
                    style={{ backgroundColor: inspected.color }}
                  />
                  <span className="text-xs font-bold text-ink-primary">Nivel {inspected.nivel}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-ink-secondary">{inspected.sector}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setInspected(null)}
              className="rounded p-0.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
              aria-label="Cerrar detalle"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {inspected.kind === 'point' ? (
            <div className="mt-2 space-y-1 border-t border-border-light pt-2 text-[11.5px] text-ink-secondary">
              <p>{inspected.data.descripcion}</p>
              <div className="flex justify-between font-mono text-[11px] text-ink-primary">
                <span>Caudal: {formatNumber(inspected.data.caudalDesborde_m3s, 3)} m³/s</span>
                <span>
                  {inspected.data.coordenadas[1].toFixed(4)}°, {inspected.data.coordenadas[0].toFixed(4)}°
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-2 border-t border-border-light pt-2 text-xs text-ink-secondary">
              Valor estimado:{' '}
              <strong className="font-mono text-ink-primary">
                {formatNumber(inspected.valor, 1)} {inspected.unidad}
              </strong>
            </div>
          )}
        </div>
      )}

      {/* HUD coordenadas */}
      <div className="pointer-events-none absolute bottom-11 left-3 z-20 rounded border border-slate-600 bg-slate-900/90 px-2.5 py-1 font-mono text-[11px] text-slate-50">
        <span>
          Lat: {cursorCoords.lat.toFixed(5)}° · Lng: {cursorCoords.lng.toFixed(5)}°
        </span>
      </div>

      {mapError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-surface-bg/95 p-6">
          <div className="w-full max-w-md">
            <ErrorState title="No se pudo iniciar el mapa de riesgos" description={mapError} />
          </div>
        </div>
      )}
    </div>
  );
});
