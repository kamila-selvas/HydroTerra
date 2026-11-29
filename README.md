# HydroTerra

**Plataforma Web para el Análisis del Escurrimiento Superficial del Agua de Lluvia en Terrenos Agrícolas.**

## Estructura del repositorio

```text
HydroTerra/
├── .github/          # Plantillas de PR y CODEOWNERS
├── backend/          # Espacio reservado para Backend (Python, FastAPI, PostgreSQL + PostGIS)
└── frontend/         # Aplicación web única React 18+ + TypeScript + Vite + MapLibre GL JS
```

## Distribución del equipo

| Integrante | Dominio | Módulos principales | Requerimientos |
| :--- | :--- | :--- | :--- |
| **Frontend Dev 1** | Base, Seguridad, SIG 2D y Parcelas | `app/`, `shared/`, `features/auth/`, `features/admin/`, `features/parcels/` | RF-01, RF-03, RF-11 |
| **Frontend Dev 2** | Lluvias, Comparativas y Reportes | `features/rainfall/`, `features/comparison/`, `features/reports/` | RF-04, RF-09, RF-10 |
| **Frontend Dev 3** | Terreno 3D, Simulación y Riesgos | `features/terrain3d/`, `features/hydrology/` | RF-02, RF-05 a RF-08 |
| **Backend Dev 1 & 2** | API REST, PostGIS y Motores Hidrológicos | `backend/` | RF-01 a RF-11 |

## Inicio rápido del Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Consulta [frontend/docs/DESIGN_SYSTEM_AND_INTEGRATION.md](frontend/docs/DESIGN_SYSTEM_AND_INTEGRATION.md) para la guía del sistema de diseño compartido y puntos de integración para Dev 2 y Dev 3.
