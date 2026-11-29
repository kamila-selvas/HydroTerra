import type { StyleSpecification } from 'maplibre-gl';
import type { MapBaseLayerKey } from '@/shared/types/domain.types';

export interface BaseLayerDefinition {
  key: MapBaseLayerKey;
  label: string;
  tiles: string[];
  attribution: string;
  maxzoom: number;
  licenseNote: string;
}

/**
 * Proveedores cartográficos abiertos sin claves privadas ni servicios de pago.
 * Cumple atribuciones oficiales requeridas por cada proveedor.
 */
export const MAP_BASE_LAYERS: Record<MapBaseLayerKey, BaseLayerDefinition> = {
  satellite: {
    key: 'satellite',
    label: 'Imagen Satelital (ESRI)',
    tiles: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    ],
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
    maxzoom: 19,
    licenseNote: 'Uso público demostrativo sujeto a atribución de Esri.',
  },
  osm: {
    key: 'osm',
    label: 'Mapa Base (OpenStreetMap)',
    tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    attribution: '© OpenStreetMap contributors (ODbL)',
    maxzoom: 19,
    licenseNote: 'Licencia Open Database License (ODbL).',
  },
  topo: {
    key: 'topo',
    label: 'Topográfico (OpenTopoMap)',
    tiles: ['https://a.tile.opentopomap.org/{z}/{x}/{y}.png'],
    attribution: 'Map data © OpenStreetMap contributors, SRTM | Style © OpenTopoMap (CC-BY-SA)',
    maxzoom: 17,
    licenseNote: 'Licencia CC-BY-SA.',
  },
};

export function createRasterStyle(layerKey: MapBaseLayerKey): StyleSpecification {
  const def = MAP_BASE_LAYERS[layerKey];
  return {
    version: 8,
    sources: {
      'base-raster': {
        type: 'raster',
        tiles: def.tiles,
        tileSize: 256,
        attribution: def.attribution,
        maxzoom: def.maxzoom,
      },
    },
    layers: [
      {
        id: 'base-raster-layer',
        type: 'raster',
        source: 'base-raster',
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  };
}
