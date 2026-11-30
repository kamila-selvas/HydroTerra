# HydroTerra — Módulo de Hidrología (`features/hydrology`)

Documentación técnica de integración con backend para las vistas de **Simulación Hidrológica** (`/simulacion`), **Mapas Hidrológicos Temáticos** (`/mapas-hidrologicos`, RF-07) y **Zonas Susceptibles a Inundación y Erosión Hídrica** (`/riesgos`, RF-08).

---

## 1. Rutas y control de permisos (RBAC)

| Ruta | Vista | Roles con acceso | Permisos especiales |
| :--- | :--- | :--- | :--- |
| `/simulacion` (alias `/simulations`) | `SimulationPage` | Todos los roles autenticados | Solo `admin` y `hydrological_analyst` ejecutan simulaciones; el resto consulta resultados e historial en modo solo lectura. |
| `/mapas-hidrologicos` (alias `/runoff-maps`) | `HydrologicalMapsPage` | Todos los roles autenticados | Todos los roles pueden cambiar variables, mapa base, opacidad y **exportar mapa (PNG / PDF)**. |
| `/riesgos` | `RiskMapsPage` | Todos los roles autenticados | Todos los roles pueden alternar Inundación / Erosión, ajustar umbrales locales de visualización y **exportar mapa (PNG / PDF)**. |

Todas las vistas consumen la **parcela activa global** del header (`useUiStore.activeParcelId` + `useParcelsQuery`) y sincronizan la simulación activa mediante `useActiveSimulationStore`.

---

## 2. Endpoints esperados del Backend (FastAPI + PostGIS)

Cuando `VITE_USE_MOCKS=false`, `services/hydrologyService.ts` realiza llamadas mediante `httpRequest` (`@/shared/services/apiClient`) a los siguientes endpoints:

| Método | Ruta | Request (Query / Body) | Response (`200 OK` / `201 Created`) | RF |
| :---: | :--- | :--- | :--- | :---: |
| `POST` | `/api/v1/simulations` | **Body JSON (`SimulationRequestPayload`):** `{ parcelaId, parcelaNombre, usuario, metodo: "SCS-CN" \| "Racional", precipitacion_mm, intensidad_mmh, duracion_h, cn, coeficienteC, area_ha }` | **`SimulationRecord`:** `{ id, fecha, parcelaId, parcelaNombre, usuario, parametros, S_mm, Ia_mm, laminaEscurrida_mm, volumenEscurrido_m3, infiltrado_mm, volumenInfiltrado_m3, caudalPico_m3s, porcentajeEscurrimiento, porcentajeInfiltracion, serieTemporal[], fuente: "estimated" }` | RF-06 |
| `GET` | `/api/v1/simulations` | **Query opcional:** `?parcelaId={id}` | **`SimulationRecord[]`:** Listado ordenado descendentemente por `fecha` ISO 8601 con el historial de simulaciones ejecutadas. | RF-06 |
| `GET` | `/api/v1/simulations/{id}/layers` | **Path:** `id` (ID de simulación o `latest`)<br>**Query:** `?parcelaId={parcelaId}&variable={flow_direction \| flow_accumulation \| slope \| runoff_concentration \| runoff_level}` | **`ThematicLayerResponse`:** `{ parcelaId, simulacionId, variable, variableLabel, unidad, descripcion, bbox: [minLng, minLat, maxLng, maxLat], rasterUrl (PNG), parcelPolygon (Feature<Polygon>), flowPaths (FeatureCollection<LineString, FlowPathProperties>), legend (LegendItem[]), stats: { min, mean, max, rutasPrincipales, rutasTotales }, generatedAt, fuente: "estimated" }` | RF-07 |
| `GET` | `/api/v1/simulations/{id}/risk` | **Path:** `id` (ID de simulación o `latest`)<br>**Query:** `?parcelaId={parcelaId}&tipo={flood \| erosion}` | **`RiskMapResponse`:** `{ parcelaId, parcelaNombre, areaTotal_ha, simulacionId, tipo, titulo, unidad, descripcion, bbox, defaultThresholds: { bajoMin, moderadoMin, altoMin, muyAltoMin }, parcelPolygon, riskZones (FeatureCollection<Polygon, RiskZoneProperties>), overflowPoints (OverflowPoint[]), overflowPointsGeoJson (FeatureCollection<Point>), neighborParcels (NeighborAffectedParcel[]), neighborParcelsGeoJson (FeatureCollection<Polygon>), generatedAt, fuente: "estimated" }` | RF-08 |

---

## 3. Contrato de capas geoespaciales (RF-07 y RF-08)

- **Sistema de referencia:** WGS84 (`EPSG:4326`), orden GeoJSON RFC 7946 `[longitud, latitud]`.
- **Capa raster PNG + BBox (`ThematicLayerResponse`):**
  - `rasterUrl`: URL pública/firmada de la imagen PNG transparente fuera del polígono (en modo mock se genera en memoria vía Canvas 2D).
  - `bbox`: `[minLng, minLat, maxLng, maxLat]`, convertida automáticamente a las 4 esquinas `coordinates` de la fuente `image` en MapLibre GL JS.
- **Rutas de flujo GeoJSON (`flowPaths`):**
  - `FeatureCollection<LineString>` donde cada tramo incluye `acumulacion` (numérico, usado para escalar el grosor de línea), `esPrincipal` (booleano para el filtro *Solo rutas principales*), `ordenStrahler`, `direccion`, `caudalEstimado_m3s` y `longitud_m`.
- **Reclasificación en vivo de riesgos (`riskZones`):**
  - Cada polígono incluye el valor continuo `valor` (`cm` para inundación o `t/ha·año` para erosión hídrica) y `areaHa`. Al editar los umbrales validados con Zod (`bajoMin < moderadoMin < altoMin < muyAltoMin`), el cliente reclasifica al instante los 5 niveles (*Muy bajo*, *Bajo*, *Moderado*, *Alto*, *Muy alto*), la leyenda, la tabla, la gráfica Recharts y la alerta de nivel Alto/Muy alto.

---

## 4. Exportación de mapas (PNG y PDF)

- Implementada en `lib/mapExport.ts` y expuesta por `components/MapExportMenu.tsx` en `/mapas-hidrologicos` y `/riesgos`.
- **MapLibre GL JS** se inicializa con `preserveDrawingBuffer: true` para capturar el lienzo WebGL sin pérdida.
- **PNG:** compone encabezado, mapa capturado, leyenda dinámica, estadísticas y aviso técnico de estimación.
- **PDF (`jsPDF` con carga dinámica):** genera una ficha técnica A4 horizontal con título, parcela, simulación activa, captura del mapa, leyenda de colores, tabla de estadísticas y aviso *"Los resultados son estimaciones; su precisión depende del DEM, la lluvia, el suelo y la cobertura."*

---

## 5. Fórmulas hidrológicas del cliente (`lib/hydrology.ts`)

- Retención potencial máxima: $S = \frac{25400}{\text{CN}} - 254$ (con $30 \le \text{CN} \le 100$).
- Abstracción inicial: $I_a = 0.2 \cdot S$.
- Lámina escurrida SCS-CN: $Q = \frac{(P - I_a)^2}{P - I_a + S}$ si $P > I_a$, de lo contrario $0$.
- Lámina escurrida Método Racional: $Q = C \cdot P$.
- Volumen escurrido ($\text{m}^3$): $V_Q = \frac{Q}{1000} \cdot (\text{área\_ha} \cdot 10000)$.
- Infiltración: $F = \max(0, P - Q)$ y $V_F = \frac{F}{1000} \cdot (\text{área\_ha} \cdot 10000)$.
- Caudal pico racional ($\text{m}^3/\text{s}$): $Q_p = \frac{C \cdot I \cdot A}{360}$ ($A$ en ha, $I$ en mm/h).
