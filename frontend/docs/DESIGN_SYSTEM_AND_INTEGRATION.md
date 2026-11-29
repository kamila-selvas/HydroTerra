# HydroTerra — Guía del Sistema de Diseño Compartido e Integración Frontend

Documentación oficial de **Frontend Dev 1** para **Frontend Dev 2** (`features/rainfall/`, `features/comparison/`, `features/reports/`) y **Frontend Dev 3** (`features/terrain3d/`, `features/hydrology/`).

## 1. Tokens Visuales Oficiales (`tailwind.config.ts`)

| Token Tailwind | Código Hex | Contraste sobre `#FFFFFF` | Uso recomendado |
| :--- | :---: | :---: | :--- |
| `bg-brand-forest` / `text-brand-forest` | `#14532D` | 9.02 : 1 (AAA) | Identidad principal, hover primario, estado activo |
| `bg-brand-secondary` | `#166534` | 7.09 : 1 (AAA) | Botones primarios, indicadores medidos |
| `bg-hydro` / `text-hydro` | `#0369A1` | 5.90 : 1 (AA) | Botones de acción hídrica, enlaces, foco, selecciones |
| `bg-surface-bg` | `#F8FAFC` | — | Fondo general de aplicación |
| `bg-surface-card` | `#FFFFFF` | — | Superficies, tablas, formularios, paneles |
| `text-ink-primary` | `#1E293B` | 14.28 : 1 (AAA) | Títulos, párrafos, valores numéricos |
| `text-ink-secondary` | `#475569` | 7.51 : 1 (AAA) | Etiquetas secundarias, subtítulos, placeholders |
| `border-border-interactive` | `#64748B` | 4.76 : 1 (AA) | Bordes de inputs, selectores y botones contorno |
| `text-status-error` | `#B91C1C` | 6.49 : 1 (AA) | Errores de validación y acciones destructivas |
| `text-status-warning` | `#92400E` | 6.62 : 1 (AA) | Advertencias, modo demostración, estimaciones |

## 2. Componentes Compartidos (`src/shared/components/`)

- `Button` (`primary`, `hydro`, `outline`, `danger`, `danger-outline`, `ghost`; alturas `sm`, `md`, `lg`, `icon`).
- `Input` (con soporte nativo de `unit="mm"` / `unit="mm/h"` / `unit="ha"`), `Select`, `Textarea`, `FormField`.
- `Badge` y `ProvenanceBadge` (`measured`, `estimated`, `unknown`) — obligatorio para distinguir datos medidos de estimaciones modeladas.
- `Modal` y `ConfirmDialog` (basados en `@radix-ui/react-dialog` con soporte de teclado).
- `KpiCard`, `DemoModeBanner`, `LoadingSkeleton`, `EmptyState`, `ErrorState`.
- `ScientificLegend` (leyenda multimodal con color + patrón geométrico + rango numérico).
- `ToastViewport` (notificaciones disparadas con `useUiStore((s) => s.addToast)`).

## 3. Estado Global y Caché (Sin Duplicar Datos)

- **Zustand (`src/shared/stores/`):**
  - `useAuthStore`: usuario autenticado en memoria (sin tokens ni contraseñas en `localStorage`).
  - `useUiStore`: `activeParcelId`, `mapBaseLayer`, `sidebarCollapsed`, notificaciones `toasts`.
- **TanStack Query:** caché de servidor. Reutiliza `useParcelsQuery()` para leer la parcela activa sincronizada con el selector de la cabecera.

## 4. Integración del Mapa 2D y Motor de Dibujo

- Motor cartográfico base: **MapLibre GL JS** (`maplibre-gl` v4.7.1) con estilos raster abiertos (`createRasterStyle` en `src/shared/components/map/mapStyles.ts`).
- Motor de dibujo encapsulado en `MapboxDrawAdapter` (`src/features/parcels/map/mapboxDrawAdapter.ts`), aislando `@mapbox/mapbox-gl-draw` para facilitar una eventual migración a Terra Draw sin tocar los componentes de negocio.

## 5. Convenciones de Colaboración

- Trabajar exclusivamente dentro de la carpeta de feature asignada (`features/rainfall|comparison|reports` para Dev 2; `features/terrain3d|hydrology` para Dev 3).
- No colocar credenciales ni archivos `.env` en Git; usar `.env.example`.
- Seguir Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
