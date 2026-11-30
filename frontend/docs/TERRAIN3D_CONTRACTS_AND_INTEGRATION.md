# HydroTerra — Contratos de Integración `features/terrain3d/` (RF-02 y RF-05)

Documento técnico de referencia para:
- **Compañera de Frontend Dev 3 (`features/hydrology/`)**: integración de capas de resultados de **RF-06**, **RF-07** y **RF-08** sobre el visor 3D y 2D (`RF-02.10`).
- **Equipo Backend**: contratos de intercambio de datos geoespaciales DEM y análisis topográfico (`RF-02` y `RF-05`).

> **Nota de alcance:** `features/terrain3d/` cubre exclusivamente **RF-02** y **RF-05** en modo demostración con datos sintéticos determinísticos en cliente. No implementa simulaciones hidrológicas (SCS-CN / Método Racional), mapas de riesgo de inundación/erosión ni endpoints backend definitivos.

---

## 1. Contrato público para `features/hydrology/` (`RF-02.10`)

El módulo `features/terrain3d/index.tsx` expone las interfaces `HydrologyOverlayLayer` y `HydrologyOverlayContract`, así como la propiedad opcional `hydrologyContract` en `Terrain3DPage`.

```ts
import {
  Terrain3DPage,
  type HydrologyOverlayContract,
  type HydrologyOverlayLayer,
} from '@/features/terrain3d';
```

### Estructura de una capa externa (`HydrologyOverlayLayer`)

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `id` | `string` | Identificador único de la capa externa (ej. `'rf07-runoff-depth'`). |
| `label` | `string` | Nombre visible en el panel lateral y leyenda del visor. |
| `description` | `string?` | Descripción técnica opcional. |
| `parcelId` | `string` | ID de parcela (`Parcel.id`); el visor solo proyecta capas de la parcela activa. |
| `visible` | `boolean` | Estado inicial de visibilidad. |
| `opacity` | `number` | Opacidad en rango `[0..1]`. |
| `provenance` | `'measured' \| 'estimated' \| 'unknown'` | Trazabilidad científica obligatoria. |
| `isDemoData` | `boolean` | Indica si los datos son demostrativos o provienen del backend real. |
| `geojson` | `FeatureCollection<Polygon \| LineString \| Point>` | Geometrías en `EPSG:4326` (`[lon, lat]`). El visor las proyecta automáticamente sobre la malla 3D (`lonLatToWorld`) y sobre el mapa 2D MapLibre. |
| `color` | `string` | Color hexadecimal base (WCAG AA sobre fondo claro). |
| `zOffsetMeters` | `number?` | Desplazamiento vertical opcional sobre el relieve 3D para evitar solapamientos. |
| `legendTitle`, `legendUnit`, `legendItems` | opcionales | Metadatos para mostrar en la leyenda científica. |

### Ejemplo de uso desde `features/hydrology/`

```tsx
const hydrologyContract: HydrologyOverlayContract = {
  layers: [
    {
      id: 'rf07-runoff-zones',
      label: 'Lámina de escurrimiento (RF-07)',
      parcelId: activeParcelId,
      visible: true,
      opacity: 0.75,
      provenance: 'estimated',
      isDemoData: true,
      geojson: simulationGeoJson, // FeatureCollection en EPSG:4326
      color: '#0369A1',
    },
  ],
  onToggleLayer: (layerId, visible) => {
    // Actualizar estado local en features/hydrology/
  },
};

<Terrain3DPage hydrologyContract={hydrologyContract} />;
```

---

## 2. Contratos TypeScript para el Equipo Backend

Todos los contratos viven en `frontend/src/features/terrain3d/types/terrain.types.ts` y se adaptan en `frontend/src/features/terrain3d/services/terrainService.ts` mediante la interfaz `TerrainServiceAdapter`:

```ts
export interface TerrainServiceAdapter {
  getParcelDem(parcelId: string): Promise<DemMeshDataset>;
  getTopographicAnalysis(parcelId: string): Promise<TopographicAnalysisDataset>;
  validateDemFileLocally(file: File): Promise<DemFileValidationResult>;
}
```

### 2.1 Modelo Digital de Elevación (`DemMeshDataset`)

| Campo | Tipo | Especificación técnica |
| :--- | :--- | :--- |
| `metadata.parcelId` | `string` | Identificador de la parcela en base de datos. |
| `metadata.crs` | `string` | Sistema de referencia de coordenadas (ej. `'EPSG:4326'` o proyectado `'EPSG:32615'`). Los límites `bounds` deben entregarse en `'EPSG:4326'` para correspondencia 2D/3D. |
| `metadata.resolutionMeters` | `number` | Resolución espacial de celda (`m/px`). |
| `metadata.rows`, `metadata.cols` | `number` | Dimensiones exactas de la grilla (`elevationsM.length === rows * cols`). |
| `metadata.noDataValue` | `number \| null` | Valor sentinela para celdas sin información (ej. `-9999`). El visor 3D omite triángulos con vértices NoData y el raster 2D los renderiza transparentes. |
| `metadata.bounds` | `[minLon, minLat, maxLon, maxLat]` | Envolvente geográfica WGS84 para alineación exacta entre MapLibre 2D y Three.js 3D. |
| `metadata.units` | `ScientificUnits` | `{ elevation: 'm s.n.m.', slopePercent: '%', slopeDegrees: '°', distance: 'm', area: 'm²', resolution: 'm/px' }`. |
| `metadata.provenance` | `'measured' \| 'estimated' \| 'unknown'` | Procedencia real del levantamiento o fuente DEM (INEGI, LiDAR, dron, etc.). |
| `metadata.isDemoData` | `boolean` | `false` cuando provenga del backend real. |
| `elevationsM` | `number[]` | Grilla plana *row-major* (Norte → Sur, Oeste → Este) en `m s.n.m.` o `noDataValue`. |
| `slopesPct`, `slopesDeg` | `number[]` | Grilla de pendiente por celda en `%` y grados `°`. |
| `aspectsDeg` | `number[]` | Orientación de ladera en azimut `[0..360)` (`0° = Norte`). |
| `flowAccumulationNorm` | `number[]` | Acumulación normalizada `[0..1]` para renderizado en gradiente. |
| `insideParcelMask` | `boolean[]` | Máscara por celda indicando pertenencia al polígono de la parcela. |

### 2.2 Análisis topográfico y flujo (`TopographicAnalysisDataset` — `RF-05`)

- `slopeDistribution`: arreglo de 5 clases (`flat`, `gentle`, `moderate`, `steep`, `very-steep`) con porcentaje de superficie dentro de la parcela.
- `contourLines`: `FeatureCollection<LineString, { elevationM: number; isMajor: boolean }>`.
- `highZones` / `lowZones`: zonas notables (`ReliefZoneMarker[]`) con centroide, elevación y polígono WGS84.
- `depressions`: depresiones locales (`DepressionZone[]`) con elevación mínima, profundidad relativa y polígono.
- `flowVectors`: muestras de dirección de flujo D8 (`FlowVectorSample[]`) con posición `[lon, lat]`, `directionDeg` y `magnitude`.
- `runoffRoutes`: rutas principales (`order: 'primary'`) y trayectorias secundarias (`order: 'secondary'`) con geometría `LineString`, longitud (`m`), pendiente media (`%`) y `elevationProfile`.
- `convergenceZones`: zonas de convergencia hídrica (`ConvergenceZone[]`) con número de aportes, intensidad relativa y polígono.

### 2.3 Carga de archivo DEM (`DemFileValidationResult`)

En la versión actual frontend sin backend, `validateDemFileLocally(file)` **solo valida extensión, nombre y tamaño real del archivo** y fija `processedByBackend: false`. Cuando el equipo backend defina los endpoints definitivos de ingestión raster (GDAL / Rasterio / PostGIS), se reemplazará únicamente el interior de `terrainService.ts` sin modificar los componentes visuales.
