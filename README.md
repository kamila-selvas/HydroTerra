# HydroTerra

**Plataforma Web para el Análisis del Escurrimiento Superficial del Agua de Lluvia en Terrenos Agrícolas.**

## Estructura del repositorio

```text
HydroTerra/
├── .github/          # Plantillas de PR y CODEOWNERS
├── backend/          # Espacio reservado para Backend (Python, FastAPI, PostgreSQL + PostGIS)
└── frontend/         # Aplicación web única React 18+ + TypeScript + Vite + MapLibre GL JS
    ├── docs/         # Guía del sistema de diseño e integración para Dev 2 y Dev 3
    ├── src/
    │   ├── app/      # Enrutador protegido RBAC y configuración de providers
    │   ├── shared/   # Sistema de diseño compartido, stores Zustand, cliente HTTP y utilidades GIS
    │   └── features/ # Módulos desacoplados por dominio funcional
    ├── tests/        # Pruebas unitarias (Vitest + RTL) y E2E + accesibilidad (Playwright + axe-core)
    └── .env.example  # Plantilla de variables de entorno sin secretos
```

## Distribución del equipo

| Integrante | Dominio | Módulos principales | Requerimientos |
| :--- | :--- | :--- | :--- |
| **Frontend Dev 1** | Base, Seguridad, SIG 2D y Parcelas | `app/`, `shared/`, `features/auth/`, `features/admin/`, `features/parcels/` | RF-01, RF-03, RF-11 |
| **Frontend Dev 2** | Lluvias, Comparativas y Reportes | `features/rainfall/`, `features/comparison/`, `features/reports/` | RF-04, RF-09, RF-10 |
| **Frontend Dev 3** | Terreno 3D, Simulación y Riesgos | `features/terrain3d/`, `features/hydrology/` | RF-02, RF-05 a RF-08 |
| **Backend Dev 1 & 2** | API REST, PostGIS y Motores Hidrológicos | `backend/` | RF-01 a RF-11 |

## Requisitos previos

- **Node.js:** `>= 18.20` (LTS recomendado)
- **npm:** `>= 9`

## Instalación y ejecución del Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

### Scripts disponibles (dentro de `frontend/`)

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo Vite en `http://localhost:5173`. |
| `npm run build` | Verifica tipos TypeScript en modo estricto y genera el paquete de producción en `dist/`. |
| `npm run preview` | Previsualiza localmente la compilación de producción. |
| `npm run typecheck` | Ejecuta `tsc --noEmit` sin generar archivos. |
| `npm run lint` | Ejecuta ESLint sobre `src/` y `tests/`. |
| `npm run format:check` | Verifica el formato de código con Prettier. |
| `npm run test` | Ejecuta las pruebas unitarias y de integración con Vitest + React Testing Library. |
| `npm run test:e2e` | Ejecuta las pruebas End-to-End, responsive y accesibilidad (`axe-core`) con Playwright. |

## Variables de entorno

El archivo `frontend/.env.example` define las variables soportadas (no se deben subir archivos `.env` con credenciales o secretos reales al repositorio):

| Variable | Valor por defecto | Descripción |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | *(vacío)* | URL base del backend FastAPI cuando se integre el servidor real (ej. `http://localhost:8000`). |
| `VITE_USE_MOCKS` | `true` | Activa el adaptador local de datos simulados (`true`) o delega peticiones al cliente HTTP hacia FastAPI (`false`). |

## Modo demostración (sin conexión a backend)

Mientras el backend en FastAPI y PostgreSQL/PostGIS se encuentra en desarrollo, el frontend opera por defecto en **Modo demostración (`VITE_USE_MOCKS=true`)**:

- **Datos ficticios claramente identificados:** Las parcelas demostrativas están contextualizadas en zonas agrícolas rurales de Chiapas, México, y todas las pantallas muestran avisos explícitos de modo demostración.
- **Autenticación simulada en memoria:** La sesión se almacena únicamente en memoria RAM (Zustand); no se guardan contraseñas ni tokens reales en `localStorage`. Al cerrar sesión o expirar la sesión (`401`), se purga la caché de TanStack Query y el estado de usuario.
- **Cuentas de demostración disponibles en `/login` (dominio reservado `@example.com`):**
  - **Administrador:** `carlos.mendoza@example.com`
  - **Técnico agrícola:** `laura.ramos@example.com`
  - **Analista hidrológico:** `sofia.alaminos@example.com`
  - **Productor agrícola:** `manuel.gomez@example.com` *(acceso restringido a sus 2 parcelas asignadas)*
  - **Usuario de consulta:** `andrea.paz@example.com` *(acceso de solo lectura a 1 parcela autorizada)*
- **Importación local de archivos:** La lectura y validación de archivos `.csv`, `.xlsx` y `.geojson` es real en el navegador; al confirmar, el registro se conserva en el adaptador mock en memoria sin afirmar persistencia en PostgreSQL.
- **Autorización definitiva:** Las guardas de ruta del frontend (`ProtectedRoute` / `RoleRoute`) adaptan la interfaz y navegación; la seguridad definitiva corresponderá al backend FastAPI.

## Documentación para el equipo

Consulta [frontend/docs/DESIGN_SYSTEM_AND_INTEGRATION.md](frontend/docs/DESIGN_SYSTEM_AND_INTEGRATION.md) para los tokens visuales, componentes compartidos, manejo de estado y guía de integración para Frontend Dev 2 y Frontend Dev 3.
