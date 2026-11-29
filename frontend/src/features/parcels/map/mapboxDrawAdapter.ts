import MapboxDraw from '@mapbox/mapbox-gl-draw';
import type { IControl, Map as MapLibreMap } from 'maplibre-gl';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

export interface DrawingAdapterCallbacks {
  onVerticesChange: (vertices: [number, number][]) => void;
}

/**
 * Estilos explícitos compatibles con el validador de expresiones de MapLibre GL JS v4
 * (evita expresiones heredadas incompatibles del tema por defecto de Mapbox GL Draw).
 */
const MAPLIBRE_COMPATIBLE_DRAW_STYLES = [
  {
    id: 'gl-draw-polygon-fill-inactive',
    type: 'fill',
    filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
    paint: {
      'fill-color': '#0369A1',
      'fill-outline-color': '#0369A1',
      'fill-opacity': 0.24,
    },
  },
  {
    id: 'gl-draw-polygon-fill-active',
    type: 'fill',
    filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']],
    paint: {
      'fill-color': '#0369A1',
      'fill-outline-color': '#0369A1',
      'fill-opacity': 0.28,
    },
  },
  {
    id: 'gl-draw-polygon-stroke-inactive',
    type: 'line',
    filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#14532D', 'line-width': 2.5 },
  },
  {
    id: 'gl-draw-polygon-stroke-active',
    type: 'line',
    filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#0369A1', 'line-dasharray': [2, 1.5], 'line-width': 2.5 },
  },
  {
    id: 'gl-draw-line-active',
    type: 'line',
    filter: ['all', ['==', '$type', 'LineString'], ['==', 'active', 'true']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#0369A1', 'line-dasharray': [2, 1.5], 'line-width': 2.5 },
  },
  {
    id: 'gl-draw-polygon-midpoint',
    type: 'circle',
    filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'midpoint']],
    paint: { 'circle-radius': 4, 'circle-color': '#0369A1' },
  },
  {
    id: 'gl-draw-point-vertex-halo-active',
    type: 'circle',
    filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point'], ['!=', 'mode', 'static']],
    paint: { 'circle-radius': 7, 'circle-color': '#FFFFFF' },
  },
  {
    id: 'gl-draw-point-vertex-active',
    type: 'circle',
    filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point'], ['!=', 'mode', 'static']],
    paint: { 'circle-radius': 5, 'circle-color': '#0369A1' },
  },
];

/**
 * Adaptador desacoplado de motor de dibujo (Mapbox GL Draw adaptado a MapLibre GL JS v4).
 * Aísla las clases DOM y eventos para permitir sustitución transparente si el equipo decide migrar a Terra Draw.
 */
export class MapboxDrawAdapter {
  private draw: MapboxDraw | null = null;
  private map: MapLibreMap | null = null;
  private onCreateBound: (() => void) | null = null;
  private onUpdateBound: (() => void) | null = null;
  private onDeleteBound: (() => void) | null = null;
  private onMapClickBound: (() => void) | null = null;

  mount(map: MapLibreMap, callbacks: DrawingAdapterCallbacks): void {
    this.map = map;

    // Alineación de clases CSS internas de Mapbox GL Draw con MapLibre GL JS v4
    const drawClasses = (
      MapboxDraw as unknown as { constants?: { classes?: Record<string, string> } }
    ).constants?.classes;
    if (drawClasses) {
      drawClasses.CONTROL_BASE = 'maplibregl-ctrl';
      drawClasses.CONTROL_PREFIX = 'maplibregl-ctrl-';
      drawClasses.CONTROL_GROUP = 'maplibregl-ctrl-group';
      drawClasses.CANVAS = 'maplibregl-canvas';
    }

    this.draw = new MapboxDraw({
      displayControlsDefault: false,
      defaultMode: 'draw_polygon',
      styles: MAPLIBRE_COMPATIBLE_DRAW_STYLES,
    });

    map.addControl(this.draw as unknown as IControl, 'top-left');

    const sync = () => {
      const vertices = this.extractVertices();
      callbacks.onVerticesChange(vertices);
    };

    // Actualiza conteo de vértices y validación en vivo durante cada clic en modo dibujo
    const onMapClick = () => {
      if (this.draw?.getMode() === 'draw_polygon') {
        setTimeout(sync, 0);
      }
    };

    this.onCreateBound = sync;
    this.onUpdateBound = sync;
    this.onDeleteBound = sync;
    this.onMapClickBound = onMapClick;

    map.on('draw.create', this.onCreateBound);
    map.on('draw.update', this.onUpdateBound);
    map.on('draw.delete', this.onDeleteBound);
    map.on('click', this.onMapClickBound);
  }

  setVertices(vertices: [number, number][]): void {
    if (!this.draw) return;
    this.draw.deleteAll();
    if (vertices.length >= 3) {
      const first = vertices[0];
      const last = vertices[vertices.length - 1];
      const closed =
        first[0] === last[0] && first[1] === last[1] ? vertices : [...vertices, first];
      const ids = this.draw.add({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [closed],
        },
      });
      if (ids.length > 0) {
        this.draw.changeMode('direct_select', { featureId: ids[0] });
      }
    } else {
      this.draw.changeMode('draw_polygon');
    }
  }

  startPolygonMode(): void {
    this.draw?.changeMode('draw_polygon');
  }

  enterEditVerticesMode(): void {
    if (!this.draw) return;
    const all = this.draw.getAll();
    if (all.features.length > 0 && all.features[0].id) {
      this.draw.changeMode('direct_select', { featureId: String(all.features[0].id) });
    }
  }

  clear(): void {
    this.draw?.deleteAll();
    this.draw?.changeMode('draw_polygon');
  }

  extractVertices(): [number, number][] {
    if (!this.draw) return [];
    const collection = this.draw.getAll();
    const firstPoly = collection.features.find((f) => f.geometry.type === 'Polygon');
    if (!firstPoly || firstPoly.geometry.type !== 'Polygon') return [];
    const ring = firstPoly.geometry.coordinates[0] as [number, number][];
    if (!ring || ring.length < 2) return [];
    const first = ring[0];
    const last = ring[ring.length - 1];
    const open =
      first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring;
    return open.map(([lng, lat]) => [Number(lng.toFixed(6)), Number(lat.toFixed(6))]);
  }

  unmount(): void {
    if (this.map && this.onCreateBound && this.onUpdateBound && this.onDeleteBound) {
      this.map.off('draw.create', this.onCreateBound);
      this.map.off('draw.update', this.onUpdateBound);
      this.map.off('draw.delete', this.onDeleteBound);
    }
    if (this.map && this.onMapClickBound) {
      this.map.off('click', this.onMapClickBound);
    }
    if (this.map && this.draw) {
      try {
        this.map.removeControl(this.draw as unknown as IControl);
      } catch {
        // Ignorar si el mapa ya fue destruido
      }
    }
    this.draw = null;
    this.map = null;
  }
}
