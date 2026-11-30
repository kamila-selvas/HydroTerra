# HydroTerra · Frontend 2 (Lluvias, Comparativas y Reportes)

Módulo **Frontend 2** de la **Plataforma Web para el Análisis del Escurrimiento Superficial del Agua de Lluvia en Terrenos Agrícolas**, enfocado en la gestión hidrometeorológica, comparativas hidrológicas de escenarios y generación de reportes técnicos (**RF-04**, **RF-09**, **RF-10**).

---

## Instalación y ejecución

### Requisitos previos
- **Node.js** `>= 18.x`
- **npm** `>= 9.x`

### Variables de entorno
Crea un archivo `.env` en la raíz del proyecto (ignorado por Git):

```env
VITE_API_URL=http://localhost:8000
```

### Comandos
```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo (http://localhost:5173)
npm run dev

# Compilar y validar TypeScript estricto + bundle de producción
npm run build

# Previsualizar el build de producción
npm run preview
```

---

## Stack tecnológico

| Categoría | Tecnología |
| --- | --- |
| Core | Vite 5, React 18, TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`) |
| Estilos y UI | Tailwind CSS 3, componentes estilo Shadcn/UI (Radix UI), Lucide Icons, Sonner (toasts), tipografía Inter, modo claro/oscuro |
| Estado y datos | Zustand (`useAppStore`, `useRoleStore`), TanStack Query v5, TanStack Table v8 |
| Formularios y validación | `react-hook-form` + `zod` (`@hookform/resolvers`) |
| Visualización y SIG | Recharts (`BarChart`, `ComposedChart`, `AreaChart`, `RadarChart`, `Brush`), MapLibre GL JS |
| Archivos y exportación | `papaparse` (CSV), `xlsx` / SheetJS (Excel), `jsPDF` + `html2canvas` (PDF paginado en A4) |
| Enrutamiento | `react-router-dom` v6 con code-splitting por ruta (`React.lazy` + `Suspense`) |

---

## Estructura de carpetas

```text
HydroTerra/
├── index.html
├── vite.config.ts               # Alias @/, proxy /api y manualChunks
├── tailwind.config.js           # Paleta azul (#1d4ed8), dark mode 'class', Inter
├── tsconfig.json                # Strict + noUnusedLocals + noUnusedParameters
└── src/
    ├── main.tsx                 # QueryClientProvider, RouterProvider y Toaster (Sonner)
    ├── index.css                # Tokens CSS light/dark y Tailwind
    ├── app/
    │   ├── router.tsx           # 6 rutas con React.lazy + Suspense
    │   └── layout/
    │       ├── AppLayout.tsx    # Shell responsivo (Sidebar + Header + Outlet)
    │       ├── Sidebar.tsx      # Menú lateral desktop y drawer móvil
    │       └── Header.tsx       # Título dinámico, selector de rol RBAC y modo oscuro
    ├── shared/
    │   ├── hooks/
    │   │   ├── useAppStore.ts   # Estado global Zustand (activeParcel, escenarioActivoId)
    │   │   └── useRole.ts       # Control de roles mock (RBAC)
    │   ├── lib/
    │   │   ├── apiClient.ts     # Cliente fetch con VITE_API_URL
    │   │   └── utils.ts         # Fechas dd/mm/yyyy, números, CSV, descargas, tooltip dark
    │   ├── types/common.ts      # Tipos compartidos (DataSource, Coordenadas)
    │   └── ui/                  # badge, button, card, confirm-dialog, dialog, empty-state,
    │                            # error-state, input, label, read-only-notice, select,
    │                            # skeleton, sonner, tabs
    └── features/
        ├── rainfall/            # RF-04: Estaciones, Registro, Importar, Historial
        │   ├── components/      # StationMap, StationTable, StationDetail, StationDialog,
        │   │                    # EventoLluviaForm, ImportStepper, ImportStep*,
        │   │                    # HistoryFilters, HistoryKpis, HistoryChart, HistoryTable,
        │   │                    # EditEventoDialog
        │   ├── hooks/           # useStations.ts (useStations, useRainfallHistory, mutaciones)
        │   ├── lib/             # importParser.ts (parseo CSV/Excel y validación cliente)
        │   ├── pages/           # EstacionesPage, RegistroPage, ImportarPage, HistorialPage
        │   ├── services/        # rainfallService.ts (mock con fechas relativas a new Date())
        │   ├── schemas.ts       # Zod: estacionSchema, eventoLluviaSchema
        │   └── types.ts
        ├── comparison/          # RF-09: Comparativas de escurrimiento e historial
        │   ├── components/      # ComparisonNotice, ScenarioSelector, ComparisonTable,
        │   │                    # ComparisonCharts, FlowPathChangesPanel, SimulationHistoryTab
        │   ├── hooks/           # useComparison.ts
        │   ├── lib/             # hydrology.ts (SCS-CN y Método Racional puros)
        │   ├── pages/           # ComparativasPage.tsx
        │   ├── services/        # comparisonService.ts
        │   └── types.ts
        └── reports/             # RF-10: Constructor de reportes A4 (PDF/Excel)
            ├── components/      # ReportStepper, ReportStepType, ReportStepParams,
            │                    # ReportPreviewDocument, RecentReportsSidebar
            ├── hooks/           # useReports.ts
            ├── lib/             # reportCatalog.ts, reportExporters.ts (jsPDF + SheetJS)
            ├── pages/           # ReportesPage.tsx
            ├── services/        # reportsService.ts
            ├── schemas.ts       # Zod: reportParamsSchema
            └── types.ts
```

---

## Rutas y control de acceso (RBAC)

El rol activo se controla desde `src/shared/hooks/useRole.ts` (y puede probarse en vivo desde el selector en la barra superior):

| Rol | Estaciones (`/lluvias/estaciones`) | Registro (`/lluvias/registro`) | Importar (`/lluvias/importar`) | Historial (`/lluvias/historial`) | Comparativas (`/comparativas`) | Reportes (`/reportes`) |
| --- | --- | --- | --- | --- | --- | --- |
| `admin` / `tecnico` | Ver, crear, editar, desactivar | Captura manual | Importar CSV/Excel | Consultar, exportar CSV, editar, eliminar | Consultar y comparar | Generar y descargar PDF/Excel |
| `analista` / `productor` / `consulta` | Solo lectura | Bloqueado con aviso | Bloqueado con aviso | Consultar y exportar CSV | Consultar y comparar | Generar y descargar PDF/Excel |

### Convenciones visuales
- **Dato medido:** badge azul (`Medido`) para precipitación registrada en estaciones.
- **Resultado estimado:** badge ámbar (`Estimado por modelo`) para salidas SCS-CN, Racional, DEM, flujo y susceptibilidad.
- **Unidades y fechas:** fechas en formato `dd/mm/yyyy` (`es-MX`) y unidades explícitas (`mm`, `mm/h`, `h`, `m³`, `m³/s`, `ha`, `m.s.n.m.`, `%`).
- **Datos mock dinámicos:** todas las fechas de estaciones, eventos recientes, historial de 24 meses, simulaciones y reportes recientes se generan relativas a `new Date()`.

---

## Contrato de API esperado por el Frontend (entrega a Backend FastAPI)

Cada capa `src/features/*/services/*.ts` está desacoplada de la UI y lista para sustituir los datos mock por llamadas mediante `apiClient` (`VITE_API_URL`) a los siguientes endpoints bajo `/api/v1`:

| Método | Ruta | Request (Query / Body) | Response (`200` / `201`) | RF asociado |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/stations` | — | `Estacion[]` (`id`, `nombre`, `clave`, `municipio`, `estado`, `coordenadas {lat, lng}`, `altitud_m`, `activa`, `operador`, `fechaInstalacion`, `descripcion`, `ultimaLectura`, `ultimaPrecipitacion_mm`) | RF-04 / RF-01.8 |
| `GET` | `/api/v1/stations/{id}` | Path: `id` | `Estacion` | RF-04 |
| `GET` | `/api/v1/stations/{id}/recent-rainfall` | Query: `days=14` | `PrecipDiaria[]` (`{ fecha, mm }`) | RF-04 |
| `POST` | `/api/v1/stations` | Body JSON: `{ nombre, clave, lat, lng, altitud_m, municipio, estado, operador, descripcion? }` | `Estacion` (`201`) | RF-04 / RF-01.8 |
| `PUT` | `/api/v1/stations/{id}` | Path: `id`, Body JSON parcial de estación | `Estacion` | RF-04 |
| `PATCH` | `/api/v1/stations/{id}/deactivate` | Path: `id` | `Estacion` (`activa: false`) | RF-04 |
| `GET` | `/api/v1/parcels` | — | `ParcelaComparison[]` (`id`, `nombre`, `municipio`, `area_ha`, `cn`, `pendiente_pct`, `suelo`, `cobertura`) | RF-04 / RF-09 / RF-10 |
| `GET` | `/api/v1/rainfall/events` | Query: `estacionId?`, `parcelaId?`, `desde?`, `hasta?`, `limit?` | `EventoLluvia[]` (`id`, `estacionId`, `estacionNombre`, `parcelaId?`, `parcelaNombre?`, `fechaInicio`, `fechaFin`, `duracion_h`, `precipitacion_mm`, `intensidadMax_mmh`, `notas?`, `fuente`) | RF-04 |
| `POST` | `/api/v1/rainfall/events` | Body JSON: `{ estacionId, parcelaId?, fechaInicio, fechaFin, precipitacion_mm, intensidadMax_mmh, notas? }` | `EventoLluvia` (`201`) | RF-04 |
| `PUT` | `/api/v1/rainfall/events/{id}` | Path: `id`, Body JSON de evento | `EventoLluvia` | RF-04 |
| `DELETE` | `/api/v1/rainfall/events/{id}` | Path: `id` | `204 No Content` | RF-04 |
| `POST` | `/api/v1/rainfall/events/import` | Body JSON: `{ rows: ParsedImportRow[], totalProcesadas: number }` | `ImportResult` (`{ totalProcesadas, importadas, omitidas, fechaImportacion }`) | RF-04 |
| `GET` | `/api/v1/rainfall/history` | Query: `estacionId?`, `parcelaId?`, `desde?`, `hasta?`, `agrupacion=dia\|mes\|anio` | `RainfallHistoryResponse` (`{ eventos, series, kpis }`) | RF-04 |
| `GET` | `/api/v1/comparison/scenarios` | Query: `tipo=intensidad\|fechas\|periodos` | `EscenarioLluvia[]` (`id`, `nombre`, `descripcion`, `tipo`, `etiqueta`, `precipitacion_mm`, `duracion_h`, `intensidad_mmh`, `metodo`, `fuente`) | RF-09 |
| `POST` | `/api/v1/comparison/evaluate` | Body JSON: `{ parcelaId: string, escenarios: EscenarioLluvia[] }` | `ComparativaResponse` (`{ parcela, resultados: EscenarioMetricas[], cambiosRutas: CambioRutaFlujo[] }`) | RF-09 |
| `GET` | `/api/v1/simulations/history` | Query: `parcelaId?` | `SimulacionHistorial[]` (`id`, `fecha`, `parcelaId`, `parcelaNombre`, `escenarioId`, `escenarioNombre`, `precipitacion_mm`, `duracion_h`, `intensidad_mmh`, `metodo`, `usuario`, `laminaEscurrida_mm`, `volumenEscurrido_m3`, `fuente`) | RF-09.8 |
| `GET` | `/api/v1/reports` | — | `Reporte[]` (`id`, `titulo`, `tipo`, `parcelaId`, `parcelaNombre`, `fechaGeneracion`, `periodo`, `formato`, `estado`, `tamano_kb`, `configSnapshot`) | RF-10 |
| `POST` | `/api/v1/reports/preview` | Body JSON: `{ parcelaId, fechaInicio, fechaFin, escenariosIds }` | `ReportPreviewData` (`parcela`, `escenariosEvaluados`, `lluviaKpis`, `lluviaSeries`, `lluviaEventos`, `topografia`, `susceptibilidad`) | RF-10.1–10.7 |
| `POST` | `/api/v1/reports` | Body JSON: `ConfigReporte` (`tipo`, `titulo`, `parcelaId`, `fechaInicio`, `fechaFin`, `escenariosIds`, `secciones`, `observaciones?`, `formato: pdf\|excel`) | Archivo binario (`application/pdf` o `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) o metadato `Reporte` con URL de descarga | RF-10.8 |
| `GET` | `/api/v1/reports/{id}/download` | Path: `id` | Archivo binario (`Blob`) del reporte histórico | RF-10.8 |
