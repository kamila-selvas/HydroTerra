import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type ImageSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Compass,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  Loader2,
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
import type { BoundingBox, FlowPathProperties, ThematicLayerResponse } from '../types';
import { EstimatedModelBadge } from './SimulationNotice';

const BASEMAP_OPTIONS: { key: MapBaseLayerKey; label: string }[] = [
  { key: 'osm', label: 'Calles' },
  { key: 'topo', label: 'Topográfico' },
  { key: 'satellite', label: 'Satelital' },
];

function bboxToImageCoordinates(
  bbox: BoundingBox,
): [[number, number], [number, number], [number, number], [number, number]] {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  return [
    [minLng, maxLat], // top-left
    [maxLng, maxLat], // top-right
    [maxLng, minLat], // bottom-right
    [minLng, minLat], // bottom-left
  ];
}

interface HydrologicalThematicMapProps {
  layerData: ThematicLayerResponse | null;
  isFetching: boolean;
  mapBaseLayer: MapBaseLayerKey;
  onBaseLayerChange: (layer: MapBaseLayerKey) => void;
  opacity: number;
  onOpacityChange: (value: number) => void;
  showRaster: boolean;
  onToggleRaster: () => void;
  showFlowPaths: boolean;
  onToggleFlowPaths: () => void;
  onlyMainRoutes: boolean;
  onToggleOnlyMainRoutes: () => void;
}

export interface MapCanvasHandle {
  getCanvas: () => HTMLCanvasElement | null;
}

export const HydrologicalThematicMap = forwardRef<MapCanvasHandle, HydrologicalThematicMapProps>(
  function HydrologicalThematicMap(
    {
      layerData,
      isFetching,
      mapBaseLayer,
      onBaseLayerChange,
      opacity,
      onOpacityChange,
      showRaster,
      onToggleRaster,
      showFlowPaths,
      onToggleFlowPaths,
      onlyMainRoutes,
      onToggleOnlyMainRoutes,
    },
    ref,
  ) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const lastFittedParcelRef = useRef<string | null>(null);

  const layerDataRef = useRef<ThematicLayerResponse | null>(layerData);
  const opacityRef = useRef<number>(opacity);
  const showRasterRef = useRef<boolean>(showRaster);
  const showFlowPathsRef = useRef<boolean>(showFlowPaths);
  const onlyMainRoutesRef = useRef<boolean>(onlyMainRoutes);

  layerDataRef.current = layerData;
  opacityRef.current = opacity;
  showRasterRef.current = showRaster;
  showFlowPathsRef.current = showFlowPaths;
  onlyMainRoutesRef.current = onlyMainRoutes;

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: 16.2082,
    lng: -93.2265,
  });
  const [selectedRoute, setSelectedRoute] = useState<FlowPathProperties | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      getCanvas: () => mapRef.current?.getCanvas() ?? null,
    }),
    [],
  );

  const syncThematicLayers = useCallback((map: maplibregl.Map) => {
    const data = layerDataRef.current;
    if (!data || !map.isStyleLoaded()) return;

    const rasterOpacity = showRasterRef.current ? opacityRef.current : 0;
    const flowOpacity = Math.min(1, Math.max(0.3, opacityRef.current + 0.15));
    const flowVisibility = showFlowPathsRef.current ? 'visible' : 'none';
    const routeFilter: maplibregl.FilterSpecification | null = onlyMainRoutesRef.current
      ? ['==', ['get', 'esPrincipal'], true]
      : null;

    // 1. Capa raster temática PNG + BBox (compatible con respuestas PNG + BBox del backend)
    const imageCoords = bboxToImageCoordinates(data.bbox);
    const existingRaster = map.getSource('thematic-raster-source') as ImageSource | undefined;
    if (!existingRaster) {
      map.addSource('thematic-raster-source', {
        type: 'image',
        url: data.rasterUrl,
        coordinates: imageCoords,
      });
    } else {
      existingRaster.updateImage({
        url: data.rasterUrl,
        coordinates: imageCoords,
      });
    }

    if (!map.getLayer('thematic-raster-layer')) {
      map.addLayer({
        id: 'thematic-raster-layer',
        type: 'raster',
        source: 'thematic-raster-source',
        paint: {
          'raster-opacity': rasterOpacity,
          'raster-fade-duration': 150,
          'raster-resampling': 'linear',
        },
      });
    } else {
      map.setPaintProperty('thematic-raster-layer', 'raster-opacity', rasterOpacity);
    }

    // 2. Polígono de la parcela activa
    const parcelFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [data.parcelPolygon],
    };
    const existingParcel = map.getSource('thematic-parcel-source') as GeoJSONSource | undefined;
    if (!existingParcel) {
      map.addSource('thematic-parcel-source', {
        type: 'geojson',
        data: parcelFc,
      });
    } else {
      existingParcel.setData(parcelFc);
    }

    if (!map.getLayer('thematic-parcel-fill')) {
      map.addLayer({
        id: 'thematic-parcel-fill',
        type: 'fill',
        source: 'thematic-parcel-source',
        paint: {
          'fill-color': '#0369A1',
          'fill-opacity': 0.06,
        },
      });
    }

    if (!map.getLayer('thematic-parcel-halo')) {
      map.addLayer({
        id: 'thematic-parcel-halo',
        type: 'line',
        source: 'thematic-parcel-source',
        paint: {
          'line-color': '#FFFFFF',
          'line-width': 4.5,
          'line-opacity': 0.9,
        },
      });
    }

    if (!map.getLayer('thematic-parcel-outline')) {
      map.addLayer({
        id: 'thematic-parcel-outline',
        type: 'line',
        source: 'thematic-parcel-source',
        paint: {
          'line-color': '#14532D',
          'line-width': 2.2,
        },
      });
    }

    // 3. GeoJSON de rutas de flujo (LineString con atributo `acumulacion`)
    const existingPaths = map.getSource('thematic-flow-paths-source') as GeoJSONSource | undefined;
    if (!existingPaths) {
      map.addSource('thematic-flow-paths-source', {
        type: 'geojson',
        data: data.flowPaths,
      });
    } else {
      existingPaths.setData(data.flowPaths);
    }

    if (!map.getLayer('thematic-flow-paths-casing')) {
      map.addLayer({
        id: 'thematic-flow-paths-casing',
        type: 'line',
        source: 'thematic-flow-paths-source',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility: flowVisibility,
        },
        paint: {
          'line-color': '#FFFFFF',
          'line-opacity': flowOpacity * 0.9,
          'line-width': [
            'interpolate',
            ['linear'],
            ['get', 'acumulacion'],
            200,
            3.5,
            800,
            5.0,
            1800,
            7.2,
            2600,
            8.8,
          ],
        },
      });
    } else {
      map.setLayoutProperty('thematic-flow-paths-casing', 'visibility', flowVisibility);
      map.setPaintProperty('thematic-flow-paths-casing', 'line-opacity', flowOpacity * 0.9);
    }

    if (!map.getLayer('thematic-flow-paths-line')) {
      map.addLayer({
        id: 'thematic-flow-paths-line',
        type: 'line',
        source: 'thematic-flow-paths-source',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility: flowVisibility,
        },
        paint: {
          'line-color': [
            'case',
            ['boolean', ['get', 'esPrincipal'], false],
            '#0369A1',
            '#38BDF8',
          ],
          'line-opacity': flowOpacity,
          'line-width': [
            'interpolate',
            ['linear'],
            ['get', 'acumulacion'],
            200,
            1.8,
            800,
            3.0,
            1800,
            4.8,
            2600,
            6.2,
          ],
        },
      });
    } else {
      map.setLayoutProperty('thematic-flow-paths-line', 'visibility', flowVisibility);
      map.setPaintProperty('thematic-flow-paths-line', 'line-opacity', flowOpacity);
    }

    map.setFilter('thematic-flow-paths-casing', routeFilter);
    map.setFilter('thematic-flow-paths-line', routeFilter);
  }, []);

  const fitToParcel = useCallback((bbox: BoundingBox, immediate = false) => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(
      [
        [bbox[0], bbox[1]],
        [bbox[2], bbox[3]],
      ],
      {
        padding: 58,
        maxZoom: 16.5,
        duration: immediate ? 0 : 650,
      },
    );
  }, []);

  // Inicialización única de MapLibre GL JS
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
          : 'No se pudo inicializar el motor cartográfico MapLibre GL JS.',
      );
      return;
    }

    mapRef.current = map;

    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left');

    map.on('load', () => {
      setMapError(null);
      setMapReady(true);
      syncThematicLayers(map);
      if (layerDataRef.current) {
        lastFittedParcelRef.current = layerDataRef.current.parcelaId;
        fitToParcel(layerDataRef.current.bbox, true);
      }
    });

    map.on('mousemove', (e) => {
      setCursorCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    map.on('click', 'thematic-flow-paths-line', (e) => {
      const props = e.features?.[0]?.properties;
      if (!props) return;
      setSelectedRoute({
        id: String(props.id ?? ''),
        nombre: String(props.nombre ?? 'Ruta de flujo'),
        acumulacion: Number(props.acumulacion ?? 0),
        esPrincipal: Boolean(props.esPrincipal),
        ordenStrahler: (Number(props.ordenStrahler ?? 1) as 1 | 2 | 3) || 1,
        direccion: String(props.direccion ?? 'SE'),
        caudalEstimado_m3s: Number(props.caudalEstimado_m3s ?? 0),
        longitud_m: Number(props.longitud_m ?? 0),
      });
    });

    map.on('mouseenter', 'thematic-flow-paths-line', () => {
      map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'thematic-flow-paths-line', () => {
      map.getCanvas().style.cursor = '';
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincroniza capas al cambiar datos temáticos, opacidad o visibilidad
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !layerData) return;

    syncThematicLayers(map);
    setSelectedRoute(null);

    if (lastFittedParcelRef.current !== layerData.parcelaId) {
      lastFittedParcelRef.current = layerData.parcelaId;
      fitToParcel(layerData.bbox, false);
    }
  }, [
    mapReady,
    layerData,
    opacity,
    showRaster,
    showFlowPaths,
    onlyMainRoutes,
    syncThematicLayers,
    fitToParcel,
  ]);

  // Cambio de mapa base (Calles, Topográfico, Satelital)
  const handleSelectBasemap = (nextLayer: MapBaseLayerKey) => {
    if (nextLayer === mapBaseLayer) return;
    onBaseLayerChange(nextLayer);
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(createRasterStyle(nextLayer));
    map.once('style.load', () => {
      syncThematicLayers(map);
    });
  };

  return (
    <div className="relative h-full min-h-[460px] w-full flex-1 overflow-hidden bg-slate-200">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mapa temático hidrológico interactivo con MapLibre GL JS"
      />

      {/* Controles superiores izquierdos: mapa base + zoom + encuadre */}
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
          aria-label="Controles de navegación del mapa"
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
            disabled={!layerData}
            onClick={() => {
              if (layerData) fitToParcel(layerData.bbox, false);
            }}
            title="Encuadrar parcela activa"
            aria-label="Encuadrar parcela activa"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Panel flotante superior derecho: opacidad y toggles de capas */}
      <div className="absolute right-3 top-3 z-20 w-[235px] max-w-[calc(100%-24px)] space-y-2 rounded-md border border-border-subtle bg-surface-card/95 p-3 shadow-md backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-ink-primary">
            Capas temáticas
          </span>
          <EstimatedModelBadge className="px-1.5 py-0 text-[10px]" />
        </div>

        {/* Control de opacidad */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="hydro-layer-opacity" className="font-semibold text-ink-secondary">
              Opacidad
            </label>
            <span className="font-mono text-[11px] font-bold text-ink-primary">
              {Math.round(opacity * 100)} %
            </span>
          </div>
          <input
            id="hydro-layer-opacity"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(opacity * 100)}
            onChange={(e) => onOpacityChange(Number(e.target.value) / 100)}
            className="h-1.5 w-full cursor-pointer accent-hydro"
            aria-label="Opacidad de capas temáticas"
          />
        </div>

        {/* Toggles de capas */}
        <div className="space-y-1.5 border-t border-border-light pt-2 text-xs">
          <button
            type="button"
            aria-pressed={showRaster}
            onClick={onToggleRaster}
            className={cn(
              'flex w-full items-center justify-between rounded border px-2.5 py-1.5 font-semibold transition-colors',
              showRaster
                ? 'border-hydro bg-hydro-tint text-hydro'
                : 'border-border-subtle bg-surface-subtle text-ink-secondary',
            )}
          >
            <span className="flex items-center gap-1.5">
              {showRaster ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Capa raster (PNG)
            </span>
            <span className="text-[10px] uppercase">{showRaster ? 'Sí' : 'No'}</span>
          </button>

          <button
            type="button"
            aria-pressed={showFlowPaths}
            onClick={onToggleFlowPaths}
            className={cn(
              'flex w-full items-center justify-between rounded border px-2.5 py-1.5 font-semibold transition-colors',
              showFlowPaths
                ? 'border-hydro bg-hydro-tint text-hydro'
                : 'border-border-subtle bg-surface-subtle text-ink-secondary',
            )}
          >
            <span className="flex items-center gap-1.5">
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              Rutas de flujo
            </span>
            <span className="text-[10px] uppercase">{showFlowPaths ? 'Sí' : 'No'}</span>
          </button>

          <label
            className={cn(
              'flex cursor-pointer items-center justify-between rounded border border-border-light bg-surface-bg px-2.5 py-1.5 text-[11.5px]',
              !showFlowPaths && 'pointer-events-none opacity-50',
            )}
          >
            <span className="font-semibold text-ink-primary">Solo rutas principales</span>
            <input
              type="checkbox"
              checked={onlyMainRoutes}
              disabled={!showFlowPaths}
              onChange={onToggleOnlyMainRoutes}
              className="h-3.5 w-3.5 cursor-pointer accent-brand-secondary"
            />
          </label>
        </div>
      </div>

      {/* Indicador discreto de actualización al cambiar variable/parcela */}
      {isFetching && (
        <div
          role="status"
          className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-hydro bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-hydro shadow-md"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Actualizando capas...
        </div>
      )}

      {/* Detalle interactivo al hacer clic sobre una ruta de flujo GeoJSON */}
      {selectedRoute && (
        <div
          role="dialog"
          aria-label="Detalle de ruta de flujo seleccionada"
          className="absolute bottom-14 right-3 z-20 w-[280px] max-w-[calc(100%-24px)] rounded-md border border-hydro bg-surface-card p-3 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Badge variant={selectedRoute.esPrincipal ? 'hydro' : 'neutral'}>
                  {selectedRoute.esPrincipal ? 'Ruta principal' : 'Tributario'}
                </Badge>
                <span className="text-[11px] font-semibold text-ink-secondary">
                  Orden {selectedRoute.ordenStrahler}
                </span>
              </div>
              <h4 className="mt-1 text-sm font-bold text-ink-primary">{selectedRoute.nombre}</h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRoute(null)}
              className="rounded p-1 text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
              aria-label="Cerrar detalle de ruta"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border-light pt-2 text-xs text-ink-secondary">
            <div>
              Acumulación:
              <div className="font-mono font-bold text-ink-primary">
                {formatNumber(selectedRoute.acumulacion, 0)} celdas
              </div>
            </div>
            <div>
              Caudal estimado:
              <div className="font-mono font-bold text-hydro">
                {formatNumber(selectedRoute.caudalEstimado_m3s, 3)} m³/s
              </div>
            </div>
            <div>
              Longitud:
              <div className="font-mono font-semibold text-ink-primary">
                {formatNumber(selectedRoute.longitud_m, 0)} m
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Compass className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
              Dir.: <strong className="text-ink-primary">{selectedRoute.direccion}</strong>
            </div>
          </div>
        </div>
      )}

      {/* HUD de coordenadas WGS84 */}
      <div className="pointer-events-none absolute bottom-11 left-3 z-20 rounded border border-slate-600 bg-slate-900/90 px-2.5 py-1 font-mono text-[11px] text-slate-50">
        <span>
          Lat: {cursorCoords.lat.toFixed(5)}° · Lng: {cursorCoords.lng.toFixed(5)}°
        </span>
        <span className="hidden sm:inline"> · WGS84 (EPSG:4326)</span>
      </div>

      {/* Fallback accesible si WebGL/MapLibre falla */}
      {mapError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-surface-bg/95 p-6">
          <div className="w-full max-w-md">
            <ErrorState title="No se pudo iniciar el mapa MapLibre" description={mapError} />
          </div>
        </div>
      )}
    </div>
  );
});
