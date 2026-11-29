import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Layers,
  Maximize2,
  Minus,
  PanelRightOpen,
  Pentagon,
  Plus,
  Search,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Select } from '@/shared/components/FormControls';
import { ConfirmDialog } from '@/shared/components/Modal';
import { createRasterStyle, MAP_BASE_LAYERS } from '@/shared/components/map/mapStyles';
import { AgronomyFormPanel } from '@/features/parcels/components/AgronomyFormPanel';
import { ParcelDetailPanel } from '@/features/parcels/components/ParcelDetailPanel';
import { ParcelHistoryPanel } from '@/features/parcels/components/ParcelHistoryPanel';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';
import type { MapBaseLayerKey, Parcel } from '@/shared/types/domain.types';
import { cn } from '@/shared/utils/cn';

type DrawerTab = 'ficha' | 'agronomy' | 'history';

function buildFeatureCollection(parcels: Parcel[], activeId: string | null) {
  return {
    type: 'FeatureCollection' as const,
    features: parcels.map((p) => ({
      type: 'Feature' as const,
      id: p.id,
      properties: {
        id: p.id,
        name: p.name,
        areaHa: p.areaHa,
        isSelected: p.id === activeId,
      },
      geometry: p.geometry,
    })),
  };
}

function buildVertexCollection(parcels: Parcel[], activeId: string | null) {
  const active = parcels.find((p) => p.id === activeId) ?? parcels[0];
  if (!active) {
    return { type: 'FeatureCollection' as const, features: [] };
  }
  const ring = active.geometry.coordinates[0];
  const unique = ring.length > 1 ? ring.slice(0, -1) : ring;
  return {
    type: 'FeatureCollection' as const,
    features: unique.map(([lng, lat], idx) => ({
      type: 'Feature' as const,
      id: `${active.id}-v-${idx}`,
      properties: { label: `P${idx + 1}` },
      geometry: { type: 'Point' as const, coordinates: [lng, lat] },
    })),
  };
}

export function ParcelExplorerPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const mapBaseLayer = useUiStore((s) => s.mapBaseLayer);
  const setMapBaseLayer = useUiStore((s) => s.setMapBaseLayer);

  const { data: parcels = [] } = useParcelsQuery();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const parcelsRef = useRef<Parcel[]>(parcels);
  const activeIdRef = useRef<string | null>(activeParcelId);

  // Abre inicialmente la pestaña Ficha en escritorio (>=1024px) sin tapar el mapa en móvil/tablet
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('ficha');
  const [tableMode, setTableMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: 16.2082,
    lng: -93.2265,
  });
  const [mapError, setMapError] = useState<string | null>(null);
  const [agronomyDirty, setAgronomyDirty] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  parcelsRef.current = parcels;
  activeIdRef.current = activeParcelId;

  const canEdit = user?.role === 'admin' || user?.role === 'agricultural_technician';
  const canViewHistory = user?.role !== 'consultation_user';

  const activeParcel = useMemo(
    () => parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null,
    [parcels, activeParcelId],
  );

  const filteredSearchParcels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parcels;
    return parcels.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.municipality.toLowerCase().includes(q) ||
        p.agronomy.currentCrop.toLowerCase().includes(q),
    );
  }, [parcels, searchQuery]);

  function addParcelLayers(map: maplibregl.Map) {
    const fc = buildFeatureCollection(parcelsRef.current, activeIdRef.current);
    if (!map.getSource('parcels-source')) {
      map.addSource('parcels-source', { type: 'geojson', data: fc });
    } else {
      const src = map.getSource('parcels-source') as maplibregl.GeoJSONSource;
      src.setData(fc);
    }

    if (!map.getLayer('parcels-fill')) {
      map.addLayer({
        id: 'parcels-fill',
        type: 'fill',
        source: 'parcels-source',
        paint: {
          'fill-color': ['case', ['boolean', ['get', 'isSelected'], false], '#0369A1', '#166534'],
          'fill-opacity': ['case', ['boolean', ['get', 'isSelected'], false], 0.3, 0.2],
        },
      });
    }

    if (!map.getLayer('parcels-line')) {
      map.addLayer({
        id: 'parcels-line',
        type: 'line',
        source: 'parcels-source',
        paint: {
          'line-color': ['case', ['boolean', ['get', 'isSelected'], false], '#0369A1', '#14532D'],
          'line-width': ['case', ['boolean', ['get', 'isSelected'], false], 3, 2],
        },
      });
    }

    const vc = buildVertexCollection(parcelsRef.current, activeIdRef.current);
    if (!map.getSource('parcel-vertices-source')) {
      map.addSource('parcel-vertices-source', { type: 'geojson', data: vc });
    } else {
      const vSrc = map.getSource('parcel-vertices-source') as maplibregl.GeoJSONSource;
      vSrc.setData(vc);
    }

    if (!map.getLayer('parcel-vertices-circle')) {
      map.addLayer({
        id: 'parcel-vertices-circle',
        type: 'circle',
        source: 'parcel-vertices-source',
        paint: {
          'circle-radius': 5,
          'circle-color': '#FFFFFF',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#0369A1',
        },
      });
    }
  }

  // Inicializar instancia real de MapLibre GL JS
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const initialCenter: [number, number] = activeParcel?.center ?? [-93.2265, 16.2082];

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: createRasterStyle(mapBaseLayer),
        center: initialCenter,
        zoom: 14.5,
        attributionControl: false,
      });
    } catch (err) {
      setMapError(
        err instanceof Error
          ? `No se pudo inicializar WebGL/MapLibre: ${err.message}`
          : 'No se pudo inicializar el motor cartográfico MapLibre.',
      );
      return;
    }

    mapRef.current = map;

    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left');

    map.on('load', () => {
      setMapError(null);
      addParcelLayers(map);
    });

    map.on('mousemove', (e) => {
      setCursorCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    map.on('click', () => {
      setSearchOpen(false);
    });

    map.on('click', 'parcels-fill', (e) => {
      const feature = e.features?.[0];
      const clickedId = feature?.properties?.id as string | undefined;
      if (clickedId) {
        setActiveParcelId(clickedId);
        setDrawerOpen(true);
        setDrawerTab('ficha');
      }
    });

    map.on('mouseenter', 'parcels-fill', () => {
      map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'parcels-fill', () => {
      map.getCanvas().style.cursor = '';
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar fuente GeoJSON cuando cambian parcelas o selección activa
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    addParcelLayers(map);
    if (activeParcel) {
      map.flyTo({ center: activeParcel.center, zoom: 14.5, duration: 750 });
    }
  }, [parcels, activeParcelId, activeParcel]);

  // Cambio de capa cartográfica base
  function handleBaseLayerChange(nextLayer: MapBaseLayerKey) {
    setMapBaseLayer(nextLayer);
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(createRasterStyle(nextLayer));
    map.once('style.load', () => {
      addParcelLayers(map);
    });
  }

  function handleFitAll() {
    const map = mapRef.current;
    if (!map || parcels.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    parcels.forEach((p) => {
      p.geometry.coordinates[0].forEach(([lng, lat]) => bounds.extend([lng, lat]));
    });
    map.fitBounds(bounds, { padding: 60, maxZoom: 15 });
  }

  function requestCloseDrawer() {
    if (agronomyDirty) {
      setConfirmCloseOpen(true);
      return;
    }
    setDrawerOpen(false);
  }

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {/* Lienzo MapLibre GL JS */}
      <div className="relative flex-1 bg-slate-200">
        <div
          ref={mapContainerRef}
          className="h-full w-full"
          aria-label="Mapa interactivo 2D de parcelas agrícolas"
        />

        {/* Buscador flotante */}
        <div className="absolute left-3 top-3 z-20 w-[290px] max-w-[calc(100%-24px)]">
          <div className="relative flex items-center rounded-md border border-border-interactive bg-surface-card shadow-sm">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Buscar parcela o municipio..."
              aria-label="Buscar parcela o municipio en el mapa"
              className="min-h-[38px] w-full rounded-md bg-transparent py-2 pl-9 pr-3 text-sm text-ink-primary placeholder:text-ink-secondary focus:outline-none"
            />
          </div>

          {searchOpen && (
            <div
              role="listbox"
              className="mt-1.5 max-h-60 overflow-y-auto rounded-md border border-border-subtle bg-surface-card shadow-lg"
            >
              {filteredSearchParcels.length === 0 ? (
                <div className="p-3 text-sm text-ink-secondary">Sin coincidencias.</div>
              ) : (
                filteredSearchParcels.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={p.id === activeParcelId}
                    onClick={() => {
                      setActiveParcelId(p.id);
                      setSearchOpen(false);
                      setDrawerOpen(true);
                      setDrawerTab('ficha');
                    }}
                    className="block w-full border-b border-border-light px-3 py-2.5 text-left hover:bg-surface-subtle"
                  >
                    <div className="text-sm font-bold text-ink-primary">{p.name}</div>
                    <div className="text-xs text-ink-secondary">
                      {p.municipality}, Chiapas · {p.areaHa} ha
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Barra espacial flotante */}
        <div
          role="toolbar"
          aria-label="Herramientas del mapa 2D"
          className="absolute left-3 top-[64px] z-20 flex flex-col gap-1 rounded-md border border-border-subtle bg-surface-card p-1 shadow-sm"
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
            onClick={handleFitAll}
            title="Encuadrar parcelas"
            aria-label="Encuadrar todas las parcelas"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
          {canEdit && (
            <>
              <div className="my-0.5 h-px bg-border-light" />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/parcels/new')}
                title="Registrar nueva parcela"
                aria-label="Registrar nueva parcela"
              >
                <Pentagon className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/parcels/import')}
                title="Importar archivo geográfico"
                aria-label="Importar archivo CSV, Excel o GeoJSON"
              >
                <Upload className="h-4 w-4" />
              </Button>
            </>
          )}
          <div className="my-0.5 h-px bg-border-light" />
          <Button
            variant={tableMode ? 'primary' : 'ghost'}
            size="icon"
            onClick={() => setTableMode((v) => !v)}
            title="Alternar vista tabular accesible"
            aria-label="Alternar vista tabular accesible"
          >
            <Table2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Selector de capas y botón de ficha */}
        <div className="absolute right-3 top-[64px] z-20 flex flex-col items-end gap-2 sm:top-3">
          <div className="flex items-center gap-2 rounded-md border border-border-interactive bg-surface-card px-2.5 py-1.5 shadow-sm">
            <Layers className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
            <label htmlFor="map-layer-select" className="hidden text-xs font-semibold text-ink-secondary sm:inline">
              Mapa base:
            </label>
            <Select
              id="map-layer-select"
              value={mapBaseLayer}
              onChange={(e) => handleBaseLayerChange(e.target.value as MapBaseLayerKey)}
              className="min-h-[30px] w-auto border-border-subtle py-1 text-xs"
            >
              {Object.values(MAP_BASE_LAYERS).map((layer) => (
                <option key={layer.key} value={layer.key}>
                  {layer.label}
                </option>
              ))}
            </Select>
          </div>

          {!drawerOpen && (
            <Button
              variant="outline"
              size="sm"
              className="bg-surface-card shadow-sm"
              onClick={() => {
                setDrawerOpen(true);
                setDrawerTab('ficha');
              }}
            >
              <PanelRightOpen className="h-4 w-4" aria-hidden="true" /> Abrir ficha
            </Button>
          )}
        </div>

        {/* HUD de coordenadas WGS84 */}
        <div className="pointer-events-none absolute bottom-12 left-3 z-20 rounded border border-slate-600 bg-slate-900/90 px-2.5 py-1 font-mono text-[11.5px] text-slate-50">
          <span>
            Lat: {cursorCoords.lat.toFixed(5)}° · Lng: {cursorCoords.lng.toFixed(5)}°
          </span>
          <span className="hidden sm:inline"> · WGS84 (EPSG:4326)</span>
        </div>

        {/* Fallback si WebGL no está disponible */}
        {mapError && (
          <div
            role="alert"
            className="absolute inset-0 z-30 flex items-center justify-center bg-surface-bg/95 p-6"
          >
            <div className="max-w-md rounded-md border border-[#DC2626] bg-surface-card p-6 text-center">
              <h2 className="text-base font-bold text-status-error">Mapa no disponible</h2>
              <p className="mt-2 text-sm text-ink-secondary">{mapError}</p>
              <Button variant="primary" size="sm" className="mt-4" onClick={() => setTableMode(true)}>
                Abrir alternativa tabular accesible
              </Button>
            </div>
          </div>
        )}

        {/* Vista tabular accesible */}
        {tableMode && (
          <div className="absolute inset-0 z-30 overflow-y-auto bg-surface-bg p-4 sm:p-6">
            <div className="mx-auto max-w-[1200px] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light pb-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-ink-primary">
                    Listado tabular de parcelas
                  </h1>
                  <p className="text-sm text-ink-secondary">
                    Alternativa accesible al mapa 2D para navegación por teclado y lectores de pantalla.
                  </p>
                </div>
                <Button variant="primary" onClick={() => setTableMode(false)}>
                  Volver al mapa 2D
                </Button>
              </div>
              <div className="overflow-x-auto rounded-md border border-border-subtle bg-surface-card">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase tracking-wider">
                      <th className="px-4 py-3 font-bold">Parcela</th>
                      <th className="px-4 py-3 font-bold">Municipio</th>
                      <th className="px-4 py-3 font-bold">Superficie aprox.</th>
                      <th className="px-4 py-3 font-bold">Elevación</th>
                      <th className="px-4 py-3 font-bold">Textura</th>
                      <th className="px-4 py-3 font-bold">Procedencia</th>
                      <th className="px-4 py-3 font-bold">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((p) => (
                      <tr key={p.id} className="border-b border-border-light hover:bg-surface-bg">
                        <td className="px-4 py-3 font-bold">{p.name}</td>
                        <td className="px-4 py-3">{p.municipality}</td>
                        <td className="px-4 py-3 font-mono">{p.areaHa} ha</td>
                        <td className="px-4 py-3 font-mono">{p.elevationMsl} m.s.n.m.</td>
                        <td className="px-4 py-3 capitalize">{p.agronomy.texture}</td>
                        <td className="px-4 py-3">
                          <ProvenanceBadge provenance={p.provenance} />
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setActiveParcelId(p.id);
                              setTableMode(false);
                              setDrawerOpen(true);
                              setDrawerTab('ficha');
                            }}
                          >
                            Ver ficha
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Panel lateral contextual — abre por defecto en pestaña Ficha */}
      {drawerOpen && (
        <aside
          aria-label="Panel de información de parcela"
          className="fixed inset-x-0 bottom-0 top-[14%] z-30 flex flex-col rounded-t-xl border-t-2 border-brand-forest bg-surface-card shadow-xl lg:static lg:inset-auto lg:w-[420px] lg:shrink-0 lg:rounded-none lg:border-l lg:border-t-0 lg:border-border-subtle lg:shadow-none"
        >
          <div className="flex items-start justify-between gap-2 border-b border-border-light px-5 py-4">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                Parcela seleccionada
              </div>
              <h2 className="truncate text-lg font-bold text-ink-primary">
                {activeParcel?.name ?? 'Sin selección'}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={requestCloseDrawer}
              aria-label="Cerrar panel lateral"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div
            role="tablist"
            aria-label="Secciones de la parcela"
            className="flex border-b border-border-subtle bg-surface-bg px-3"
          >
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'ficha'}
              onClick={() => setDrawerTab('ficha')}
              className={cn(
                'min-h-[42px] border-b-2 px-3.5 text-sm font-semibold transition-colors',
                drawerTab === 'ficha'
                  ? 'border-hydro text-hydro'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary',
              )}
            >
              Ficha
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'agronomy'}
              onClick={() => setDrawerTab('agronomy')}
              className={cn(
                'min-h-[42px] border-b-2 px-3.5 text-sm font-semibold transition-colors',
                drawerTab === 'agronomy'
                  ? 'border-hydro text-hydro'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary',
              )}
            >
              Suelos y cultivos
            </button>
            {canViewHistory && (
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'history'}
                onClick={() => setDrawerTab('history')}
                className={cn(
                  'min-h-[42px] border-b-2 px-3.5 text-sm font-semibold transition-colors',
                  drawerTab === 'history'
                    ? 'border-hydro text-hydro'
                    : 'border-transparent text-ink-secondary hover:text-ink-primary',
                )}
              >
                Historial
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {!activeParcel ? (
              <p className="text-sm text-ink-secondary">Selecciona una parcela en el mapa.</p>
            ) : drawerTab === 'ficha' ? (
              <ParcelDetailPanel
                parcel={activeParcel}
                canEdit={canEdit}
                onOpenAgronomy={() => setDrawerTab('agronomy')}
              />
            ) : drawerTab === 'agronomy' ? (
              <AgronomyFormPanel
                parcel={activeParcel}
                canEdit={canEdit}
                onDirtyChange={setAgronomyDirty}
              />
            ) : (
              <ParcelHistoryPanel parcelId={activeParcel.id} />
            )}
          </div>
        </aside>
      )}

      <ConfirmDialog
        open={confirmCloseOpen}
        onOpenChange={setConfirmCloseOpen}
        title="Cambios sin guardar"
        message="Modificaste características agrícolas sin guardar. ¿Deseas cerrar el panel y descartar los cambios?"
        confirmLabel="Descartar y cerrar"
        onConfirm={() => {
          setAgronomyDirty(false);
          setDrawerOpen(false);
        }}
      />
    </div>
  );
}
