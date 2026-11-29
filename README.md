# HydroTerra – Frontend 2

## Plataforma Web para el Análisis del Escurrimiento Superficial del Agua de Lluvia en Terrenos Agrícolas

### Módulos: Lluvias, Comparativas y Reportes (RF-04, RF-09, RF-10)

## Stack
- Vite 5 + React 18 + TypeScript strict
- Tailwind CSS + componentes propios (estilo Shadcn/UI)
- Zustand (estado global)
- TanStack Query (datos async)
- Recharts (gráficas)
- MapLibre GL JS (mapa de estaciones)
- react-router-dom v6
- react-hook-form + zod
- papaparse + xlsx (lectura CSV/Excel cliente)

## Rutas
| Ruta | Descripción |
|------|-------------|
| `/lluvias/estaciones` | Red de estaciones en Chiapas |
| `/lluvias/registro` | Registro manual de eventos |
| `/lluvias/importar` | Importación CSV/Excel |
| `/lluvias/historial` | Historial de registros diarios |
| `/comparativas` | Comparativa de escenarios (RF-09) |
| `/reportes` | Generación de reportes (RF-10) |

## Desarrollo
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # Compilación producción
```

## Arquitectura

```
src/
  app/              # Router, layout (AppLayout, Sidebar, Header), providers
  shared/
    lib/            # utils.ts, apiClient.ts
    hooks/          # useRole.ts, useAppStore.ts
    types/          # common.ts
    ui/             # badge, button, card, skeleton, empty-state, error-state...
  features/
    rainfall/       # Estaciones, Registro, Importar, Historial
    comparison/     # Comparativas de escenarios
    reports/        # Generación de reportes
```

## RBAC
El hook `useRole()` en `src/shared/hooks/useRole.ts` devuelve el rol del usuario mock.
Roles con escritura: `admin`, `tecnico`.
Roles de solo lectura: `analista`, `productor`, `consulta`.

## Convención de datos
- **Medido** → badge azul
- **Estimado por modelo** → badge ámbar
- Fechas: dd/mm/yyyy
- Unidades: mm, mm/h, h, m³, ha

## Cambio a API real
En cada `src/features/*/services/*.ts`, reemplaza la función mock por:
```ts
return apiClient.get<T>('/api/v1/endpoint')
```
sin modificar los hooks ni componentes.
