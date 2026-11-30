import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import { AlertTriangle, Layers } from 'lucide-react';
import { createRasterStyle, MAP_BASE_LAYERS } from '@/shared/components/map/mapStyles';
import { useUiStore } from '@/shared/stores/useUiStore';
import type { MapBaseLayerKey, Parcel } from '@/shared/types/domain.types';
import type {
  DemMeshDataset,
  HydrologyOverlayLayer,
  InspectedTerrainPoint,
  TerrainLayerVisibilityState,
  TerrainSurfaceMode,
  TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
import type { CameraActionSignal } from '@/features/terrain3d/hooks/useTerrainViewportStore';
import {
  getAccumulationColor,
  getAspectColor,
  getElevationColor,
  getSlopeColor,
} from '@/features/terrain3d/utils/colorRamps';
import { inspectTerrainAtLonLat, isNoDataValue } from '@/features/terrain3d/utils/demGeometry';
import { detectWebGlSupport } from '@/features/terrain3d/utils/webglSupport';
import { cn } from '@/shared/utils/cn';

interface TerrainMap2DProps {
  parcel: Parcel;
  dem: DemMeshDataset;
  analysis: TopographicAnalysisDataset;
  layers: TerrainLayerVisibilityState;
  cameraSignal: CameraActionSignal | null;
  selectedRouteId: string | null;
  inspectedPoint: InspectedTerrainPoint | null;
  externalOverlays?: HydrologyOverlayLayer[];
  onInspectPoint: (point: InspectedTerrainPoint) => void;
  onSelectRoute: (routeId: string) => void;
}

/**
 * Genera una imagen raster data-URL 100% alineada a la grilla DEM y sus bounds geográficos
 * para garantizar correspondencia espacial exacta entre la vista 3D y el mapa 2D.
 */
function buildSurfaceRasterDataUrl(dem: DemMeshDataset, mode: TerrainSurfaceMode): string {
  const { rows, cols, noDataValue } = dem.metadata;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(cols, rows);
  const elevSpan = Math.max(0.001, dem.stats.maxElevationM - dem.stats.minElevationM);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const pIdx = idx * 4;
      const rawElev = dem.elevationsM[idx];
      if (isNoDataValue(rawElev, noDataValue)) {
        imgData.data[pIdx + 3] = 0;
        continue;
      }

      let rgb = getElevationColor((rawElev - dem.stats.minElevationM) / elevSpan);
      if (mode === 'slope') {
        rgb = getSlopeColor(dem.slopesPct[idx] ?? 0);
      } else if (mode === 'aspect') {
        rgb = getAspectColor(dem.aspectsDeg[idx] ?? 0);
      } else if (mode === 'accumulation') {
        rgb = getAccumulationColor(dem.flowAccumulationNorm[idx] ?? 0);
      }

      const inside = dem.insideParcelMask[idx];
      imgData.data[pIdx] = Math.round(rgb.r * 255);
      imgData.data[pIdx + 1] = Math.round(rgb.g * 255);
      imgData.data[pIdx + 2] = Math.round(rgb.b * 255);
      imgData.data[pIdx + 3] = inside ? 230 : 120;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

function buildFlowVectorsGeoJson(
  analysis: TopographicAnalysisDataset,
): FeatureCollection<LineString> {
  const [minLon, minLat, maxLon, maxLat] = analysis.bounds;
  const spanLon = maxLon - minLon;
  const spanLat = maxLat - minLat;
  const arrowLenLon = spanLon * 0.032;
  const arrowLenLat = spanLat * 0.032;
  const features: Array<Feature<LineString>> = [];

  for (const vec of analysis.flowVectors) {
    const [lon, lat] = vec.position;
    const rad = (vec.directionDeg * Math.PI) / 180;
    const scale = 0.65 + vec.magnitude * 0.55;
    const tipLon = lon + Math.sin(rad) * arrowLenLon * scale;
    const tipLat = lat + Math.cos(rad) * arrowLenLat * scale;

    features.push({
      type: 'Feature',
      properties: { id: vec.id, dir: vec.directionDeg },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, lat],
          [tipLon, tipLat],
        ],
      },
    });

    const leftAngle = rad + Math.PI * 0.8;
    const rightAngle = rad - Math.PI * 0.8;
    const headScale = scale * 0.38;
    features.push({
      type: 'Feature',
      properties: { id: `${vec.id}-head` },
      geometry: {
        type: 'LineString',
        coordinates: [
          [tipLon + Math.sin(leftAngle) * arrowLenLon * headScale, tipLat + Math.cos(leftAngle) * arrowLenLat * headScale],
          [tipLon, tipLat],
          [tipLon + Math.sin(rightAngle) * arrowLenLon * headScale, tipLat + Math.cos(rightAngle) * arrowLenLat * headScale],
        ],
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

export function TerrainMap2D({
  parcel,
  dem,
  analysis,
  layers,
  cameraSignal,
  selectedRouteId,
  inspectedPoint,
  externalOverlays = [],
  onInspectPoint,
  onSelectRoute,
}: TerrainMap2DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const mapBaseLayer = useUiStore((s) => s.mapBaseLayer);
  const setMapBaseLayer = useUiStore((s) => s.setMapBaseLayer);

  const onInspectRef = useRef(onInspectPoint);
  onInspectRef.current = onInspectPoint;
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;
  const demRef = useRef(dem);
  demRef.current = dem;
  const initialCenterRef = useRef(parcel.center);

  const surfaceDataUrl = useMemo(
    () => buildSurfaceRasterDataUrl(dem, layers.surfaceMode),
    [dem, layers.surfaceMode],
  );

  // Inicialización del mapa MapLibre GL JS
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const webgl = detectWebGlSupport();
    if (!webgl.supported) {
      setMapError(webgl.reason ?? 'Contexto WebGL no disponible para renderizar el mapa 2D.');
      return;
    }

    setMapError(null);
    setMapReady(false);

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: createRasterStyle(mapBaseLayer),
        center: initialCenterRef.current,
        zoom: 15.2,
        attributionControl: { compact: true },
        preserveDrawingBuffer: true,
      });
    } catch (err) {
      setMapError(err instanceof Error ? err.message : 'No fue posible inicializar el mapa 2D.');
      return;
    }

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-right');

    const handleLoad = () => {
      setMapReady(true);
    };

    const handleClick = (e: maplibregl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point, {
        layers: map.getLayer('ht-runoff-routes') ? ['ht-runoff-routes'] : [],
      });
      if (features.length > 0) {
        const routeId = features[0].properties?.id as string | undefined;
        if (routeId) {
          onSelectRouteRef.current(routeId);
          return;
        }
      }
      const inspected = inspectTerrainAtLonLat(demRef.current, e.lngLat.lng, e.lngLat.lat, '2d');
      onInspectRef.current(inspected);
    };

    map.on('load', handleLoad);
    map.on('click', handleClick);
    mapRef.current = map;

    return () => {
      map.off('load', handleLoad);
      map.off('click', handleClick);
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // Re-crear el mapa solo cuando cambia el mapa base
  }, [mapBaseLayer]);

  // Ajustar encuadre al cambiar de parcela
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const [minLon, minLat, maxLon, maxLat] = dem.metadata.bounds;
    map.fitBounds(
      [
        [minLon, minLat],
        [maxLon, maxLat],
      ],
      { padding: 48, duration: 450 },
    );
  }, [parcel.id, dem.metadata.bounds, mapReady]);

  // Reaccionar a señales de enfoque desde el panel lateral
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !cameraSignal) return;
    if (cameraSignal.type === 'focus-lonlat' && cameraSignal.lonLat) {
      map.easeTo({ center: cameraSignal.lonLat, zoom: 16.4, duration: 450 });
    } else if (cameraSignal.type === 'reset') {
      const [minLon, minLat, maxLon, maxLat] = dem.metadata.bounds;
      map.fitBounds(
        [
          [minLon, minLat],
          [maxLon, maxLat],
        ],
        { padding: 48, duration: 450 },
      );
    }
  }, [cameraSignal, mapReady, dem.metadata.bounds]);

  // Sincronización de superficie DEM raster + capas vectoriales RF-05
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const [minLon, minLat, maxLon, maxLat] = dem.metadata.bounds;
    const imageCoords: [[number, number], [number, number], [number, number], [number, number]] = [
      [minLon, maxLat],
      [maxLon, maxLat],
      [maxLon, minLat],
      [minLon, minLat],
    ];

    // 1. Raster DEM temático (elevación / pendiente / aspecto / acumulación)
    if (surfaceDataUrl) {
      const existingImg = map.getSource('ht-dem-surface') as maplibregl.ImageSource | undefined;
      if (existingImg) {
        existingImg.updateImage({ url: surfaceDataUrl, coordinates: imageCoords });
      } else {
        map.addSource('ht-dem-surface', {
          type: 'image',
          url: surfaceDataUrl,
          coordinates: imageCoords,
        });
        map.addLayer({
          id: 'ht-dem-surface-layer',
          type: 'raster',
          source: 'ht-dem-surface',
          paint: { 'raster-opacity': layers.surfaceOpacity * 0.85, 'raster-fade-duration': 0 },
        });
      }
      if (map.getLayer('ht-dem-surface-layer')) {
        map.setPaintProperty('ht-dem-surface-layer', 'raster-opacity', layers.surfaceOpacity * 0.85);
      }
    }

    const upsertGeoJsonSource = (id: string, data: FeatureCollection) => {
      const existing = map.getSource(id) as maplibregl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(data);
      } else {
        map.addSource(id, { type: 'geojson', data });
      }
    };

    // 2. Contorno de parcela
    const parcelCollection: FeatureCollection<Polygon> = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { id: parcel.id, name: parcel.name },
          geometry: parcel.geometry,
        },
      ],
    };
    upsertGeoJsonSource('ht-parcel-outline', parcelCollection);
    if (!map.getLayer('ht-parcel-outline-line')) {
      map.addLayer({
        id: 'ht-parcel-outline-line',
        type: 'line',
        source: 'ht-parcel-outline',
        paint: { 'line-color': '#14532D', 'line-width': 3 },
      });
    }

    // 3. Curvas de nivel
    upsertGeoJsonSource('ht-contours', analysis.contourLines);
    if (!map.getLayer('ht-contours-line')) {
      map.addLayer({
        id: 'ht-contours-line',
        type: 'line',
        source: 'ht-contours',
        paint: {
          'line-color': ['case', ['get', 'isMajor'], '#1E293B', '#475569'],
          'line-width': ['case', ['get', 'isMajor'], 1.6, 0.9],
          'line-opacity': layers.contours.opacity,
        },
      });
    }
    map.setLayoutProperty(
      'ht-contours-line',
      'visibility',
      layers.contours.visible ? 'visible' : 'none',
    );
    map.setPaintProperty('ht-contours-line', 'line-opacity', layers.contours.opacity);

    // 4. Zonas altas y bajas
    const reliefCollection: FeatureCollection<Polygon> = {
      type: 'FeatureCollection',
      features: [...analysis.highZones, ...analysis.lowZones].map((z) => ({
        type: 'Feature',
        properties: { id: z.id, kind: z.kind, label: z.label },
        geometry: z.polygon,
      })),
    };
    upsertGeoJsonSource('ht-relief-zones', reliefCollection);
    if (!map.getLayer('ht-relief-zones-fill')) {
      map.addLayer({
        id: 'ht-relief-zones-fill',
        type: 'fill',
        source: 'ht-relief-zones',
        paint: {
          'fill-color': ['match', ['get', 'kind'], 'high', '#92400E', '#0F766E'],
          'fill-opacity': layers.reliefZones.opacity * 0.25,
        },
      });
      map.addLayer({
        id: 'ht-relief-zones-line',
        type: 'line',
        source: 'ht-relief-zones',
        paint: {
          'line-color': ['match', ['get', 'kind'], 'high', '#92400E', '#0F766E'],
          'line-width': 2,
          'line-opacity': layers.reliefZones.opacity,
        },
      });
    }
    const reliefVis = layers.reliefZones.visible ? 'visible' : 'none';
    map.setLayoutProperty('ht-relief-zones-fill', 'visibility', reliefVis);
    map.setLayoutProperty('ht-relief-zones-line', 'visibility', reliefVis);
    map.setPaintProperty('ht-relief-zones-fill', 'fill-opacity', layers.reliefZones.opacity * 0.25);
    map.setPaintProperty('ht-relief-zones-line', 'line-opacity', layers.reliefZones.opacity);

    // 5. Depresiones locales
    const depressionsCollection: FeatureCollection<Polygon> = {
      type: 'FeatureCollection',
      features: analysis.depressions.map((d) => ({
        type: 'Feature',
        properties: { id: d.id, label: d.label },
        geometry: d.polygon,
      })),
    };
    upsertGeoJsonSource('ht-depressions', depressionsCollection);
    if (!map.getLayer('ht-depressions-fill')) {
      map.addLayer({
        id: 'ht-depressions-fill',
        type: 'fill',
        source: 'ht-depressions',
        paint: {
          'fill-color': '#7C3AED',
          'fill-opacity': layers.depressions.opacity * 0.28,
        },
      });
      map.addLayer({
        id: 'ht-depressions-line',
        type: 'line',
        source: 'ht-depressions',
        paint: {
          'line-color': '#6D28D9',
          'line-width': 2.2,
          'line-dasharray': [2, 1.5],
          'line-opacity': layers.depressions.opacity,
        },
      });
    }
    const depVis = layers.depressions.visible ? 'visible' : 'none';
    map.setLayoutProperty('ht-depressions-fill', 'visibility', depVis);
    map.setLayoutProperty('ht-depressions-line', 'visibility', depVis);
    map.setPaintProperty('ht-depressions-fill', 'fill-opacity', layers.depressions.opacity * 0.28);
    map.setPaintProperty('ht-depressions-line', 'line-opacity', layers.depressions.opacity);

    // 6. Vectores de dirección de flujo (D8)
    upsertGeoJsonSource('ht-flow-vectors', buildFlowVectorsGeoJson(analysis));
    if (!map.getLayer('ht-flow-vectors-line')) {
      map.addLayer({
        id: 'ht-flow-vectors-line',
        type: 'line',
        source: 'ht-flow-vectors',
        paint: {
          'line-color': '#0284C7',
          'line-width': 1.8,
          'line-opacity': layers.flowVectors.opacity,
        },
      });
    }
    map.setLayoutProperty(
      'ht-flow-vectors-line',
      'visibility',
      layers.flowVectors.visible ? 'visible' : 'none',
    );
    map.setPaintProperty('ht-flow-vectors-line', 'line-opacity', layers.flowVectors.opacity);

    // 7. Rutas principales y secundarias de escurrimiento
    const routesCollection: FeatureCollection<LineString> = {
      type: 'FeatureCollection',
      features: analysis.runoffRoutes.map((r) => ({
        type: 'Feature',
        properties: {
          id: r.id,
          order: r.order,
          selected: r.id === selectedRouteId ? 1 : 0,
        },
        geometry: r.geometry,
      })),
    };
    upsertGeoJsonSource('ht-runoff-routes', routesCollection);
    if (!map.getLayer('ht-runoff-routes')) {
      map.addLayer({
        id: 'ht-runoff-routes',
        type: 'line',
        source: 'ht-runoff-routes',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'selected'], 1],
            '#0EA5E9',
            ['==', ['get', 'order'], 'primary'],
            '#0369A1',
            '#38BDF8',
          ],
          'line-width': [
            'case',
            ['==', ['get', 'selected'], 1],
            4.5,
            ['==', ['get', 'order'], 'primary'],
            3.4,
            2.2,
          ],
          'line-opacity': layers.runoffRoutes.opacity,
        },
      });
    }
    map.setLayoutProperty(
      'ht-runoff-routes',
      'visibility',
      layers.runoffRoutes.visible ? 'visible' : 'none',
    );
    map.setPaintProperty('ht-runoff-routes', 'line-opacity', layers.runoffRoutes.opacity);

    // 8. Zonas de convergencia hídrica
    const convergenceCollection: FeatureCollection<Polygon> = {
      type: 'FeatureCollection',
      features: analysis.convergenceZones.map((c) => ({
        type: 'Feature',
        properties: { id: c.id, label: c.label, intensity: c.relativeIntensity },
        geometry: c.polygon,
      })),
    };
    upsertGeoJsonSource('ht-convergence', convergenceCollection);
    if (!map.getLayer('ht-convergence-fill')) {
      map.addLayer({
        id: 'ht-convergence-fill',
        type: 'fill',
        source: 'ht-convergence',
        paint: {
          'fill-color': '#0369A1',
          'fill-opacity': layers.convergenceZones.opacity * 0.3,
        },
      });
      map.addLayer({
        id: 'ht-convergence-line',
        type: 'line',
        source: 'ht-convergence',
        paint: {
          'line-color': '#0C4A6E',
          'line-width': 2.5,
          'line-opacity': layers.convergenceZones.opacity,
        },
      });
    }
    const convVis = layers.convergenceZones.visible ? 'visible' : 'none';
    map.setLayoutProperty('ht-convergence-fill', 'visibility', convVis);
    map.setLayoutProperty('ht-convergence-line', 'visibility', convVis);
    map.setPaintProperty(
      'ht-convergence-fill',
      'fill-opacity',
      layers.convergenceZones.opacity * 0.3,
    );
    map.setPaintProperty('ht-convergence-line', 'line-opacity', layers.convergenceZones.opacity);

    // 9. Punto inspeccionado sincronizado
    const pointCollection: FeatureCollection<Point> = {
      type: 'FeatureCollection',
      features: inspectedPoint
        ? [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'Point', coordinates: [inspectedPoint.lon, inspectedPoint.lat] },
            },
          ]
        : [],
    };
    upsertGeoJsonSource('ht-inspected-point', pointCollection);
    if (!map.getLayer('ht-inspected-point-circle')) {
      map.addLayer({
        id: 'ht-inspected-point-circle',
        type: 'circle',
        source: 'ht-inspected-point',
        paint: {
          'circle-radius': 7,
          'circle-color': '#0369A1',
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 2.5,
        },
      });
    }

    // 10. Capas externas de features/hydrology/ (contrato RF-02.10)
    for (const ext of externalOverlays) {
      if (ext.parcelId !== parcel.id) continue;
      const srcId = `ht-ext-${ext.id}`;
      const lineId = `ht-ext-${ext.id}-line`;
      upsertGeoJsonSource(srcId, ext.geojson as FeatureCollection);
      if (!map.getLayer(lineId)) {
        map.addLayer({
          id: lineId,
          type: 'line',
          source: srcId,
          paint: { 'line-color': ext.color, 'line-width': 2.6, 'line-opacity': ext.opacity },
        });
      }
      map.setLayoutProperty(lineId, 'visibility', ext.visible ? 'visible' : 'none');
      map.setPaintProperty(lineId, 'line-opacity', ext.opacity);
    }
  }, [
    mapReady,
    parcel,
    dem,
    analysis,
    layers,
    surfaceDataUrl,
    selectedRouteId,
    inspectedPoint,
    externalOverlays,
  ]);

  if (mapError) {
    return (
      <div
        data-testid="terrain-2d-fallback"
        role="alert"
        className="flex h-full w-full flex-col items-center justify-center bg-surface-bg p-6 text-center"
      >
        <div className="max-w-md rounded-md border border-[#D97706] bg-surface-card p-5">
          <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-status-warning" aria-hidden="true" />
          <h2 className="text-sm font-bold text-ink-primary">
            Mapa 2D en espera de soporte gráfico
          </h2>
          <p className="mt-1.5 text-xs text-ink-secondary">{mapError}</p>
          <p className="mt-2 text-xs text-ink-primary">
            Puedes consultar las estadísticas del relieve, distribución de pendientes, perfil
            altitudinal y zonas de convergencia en el panel lateral de Análisis.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="terrain-2d-map-container"
      data-map-ready={mapReady ? 'true' : 'false'}
      className="relative h-full w-full bg-[#E2E8F0]"
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Selector de mapa base compartido */}
      <div
        role="group"
        aria-label="Seleccionar mapa base 2D"
        className="pointer-events-auto absolute left-3 top-3 z-10 flex items-center gap-1 rounded-md border border-border-subtle bg-surface-card/95 p-1 shadow-sm backdrop-blur-sm"
      >
        <span className="hidden items-center gap-1 px-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-secondary sm:inline-flex">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Base
        </span>
        {(Object.keys(MAP_BASE_LAYERS) as MapBaseLayerKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setMapBaseLayer(key)}
            aria-pressed={mapBaseLayer === key}
            className={cn(
              'min-h-[28px] rounded px-2 py-1 text-xs font-semibold transition-colors',
              mapBaseLayer === key
                ? 'bg-brand-forest text-white'
                : 'text-ink-primary hover:bg-surface-subtle',
            )}
          >
            {MAP_BASE_LAYERS[key].label}
          </button>
        ))}
      </div>
    </div>
  );
}
