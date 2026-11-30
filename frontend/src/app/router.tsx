import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/shared/layouts/AppLayout';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ProtectedRoute, RoleRoute } from '@/features/auth/components/RouteGuards';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ForbiddenPage } from '@/features/auth/pages/ForbiddenPage';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { DashboardPage } from '@/features/parcels/pages/DashboardPage';
import { ParcelExplorerPage } from '@/features/parcels/pages/ParcelExplorerPage';
import { ParcelDigitizePage } from '@/features/parcels/pages/ParcelDigitizePage';
import { ParcelImportPage } from '@/features/parcels/pages/ParcelImportPage';
import { ParcelAgronomyPage, ParcelHistoryPage } from '@/features/parcels/pages/ParcelSubPages';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminParcelsPage } from '@/features/admin/pages/AdminParcelsPage';
import { AdminBackupsPage } from '@/features/admin/pages/AdminBackupsPage';
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
import { Terrain3DPage } from '@/features/terrain3d';

// Lazy loading por ruta para los módulos de Frontend Dev 2 (RF-04, RF-09, RF-10 e Hidrología)
const SimulationPage = lazy(() =>
  import('@/features/hydrology/pages/SimulationPage').then((m) => ({
    default: m.SimulationPage,
  })),
);
const HydrologicalMapsPage = lazy(() =>
  import('@/features/hydrology/pages/HydrologicalMapsPage').then((m) => ({
    default: m.HydrologicalMapsPage,
  })),
);
const RiskMapsPage = lazy(() =>
  import('@/features/hydrology/pages/RiskMapsPage').then((m) => ({
    default: m.RiskMapsPage,
  })),
);
const EstacionesPage = lazy(() =>
  import('@/features/rainfall/pages/EstacionesPage').then((m) => ({ default: m.EstacionesPage })),
);
const RegistroPage = lazy(() =>
  import('@/features/rainfall/pages/RegistroPage').then((m) => ({ default: m.RegistroPage })),
);
const ImportarPage = lazy(() =>
  import('@/features/rainfall/pages/ImportarPage').then((m) => ({ default: m.ImportarPage })),
);
const HistorialPage = lazy(() =>
  import('@/features/rainfall/pages/HistorialPage').then((m) => ({ default: m.HistorialPage })),
);
const ComparativasPage = lazy(() =>
  import('@/features/comparison/pages/ComparativasPage').then((m) => ({
    default: m.ComparativasPage,
  })),
);
const ReportesPage = lazy(() =>
  import('@/features/reports/pages/ReportesPage').then((m) => ({ default: m.ReportesPage })),
);

function withRouteFallback(element: React.ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-[1320px]">
            <LoadingSkeleton rows={6} />
          </div>
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

export const appRouter = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/parcels', element: <ParcelExplorerPage /> },
          { path: '/parcels/agronomy', element: <ParcelAgronomyPage /> },

          // Escritura territorial: solo Administrador y Técnico agrícola
          {
            element: <RoleRoute allowedRoles={['admin', 'agricultural_technician']} />,
            children: [
              { path: '/parcels/new', element: <ParcelDigitizePage mode="new" /> },
              { path: '/parcels/:id/edit', element: <ParcelDigitizePage mode="edit" /> },
              { path: '/parcels/import', element: <ParcelImportPage /> },
            ],
          },

          // Historial de modificaciones: todos excepto usuario de consulta
          {
            element: (
              <RoleRoute
                allowedRoles={[
                  'admin',
                  'agricultural_technician',
                  'hydrological_analyst',
                  'agricultural_producer',
                ]}
              />
            ),
            children: [{ path: '/parcels/history', element: <ParcelHistoryPage /> }],
          },

          // Administración: estrictamente solo Administrador
          {
            element: <RoleRoute allowedRoles={['admin']} />,
            children: [
              { path: '/admin/users', element: <AdminUsersPage /> },
              { path: '/admin/parcels', element: <AdminParcelsPage /> },
              { path: '/admin/backups', element: <AdminBackupsPage /> },
              { path: '/admin/audit-simulations', element: <AdminAuditPage /> },
            ],
          },

          // Módulos de Frontend Dev 2 (RF-04 Lluvias, Simulación Hidrológica, RF-09 Comparativas, RF-10 Reportes)
          { path: '/lluvias/estaciones', element: withRouteFallback(<EstacionesPage />) },
          { path: '/lluvias/historial', element: withRouteFallback(<HistorialPage />) },
          {
            element: <RoleRoute allowedRoles={['admin', 'agricultural_technician']} />,
            children: [
              { path: '/lluvias/registro', element: withRouteFallback(<RegistroPage />) },
              { path: '/lluvias/importar', element: withRouteFallback(<ImportarPage />) },
            ],
          },
          { path: '/simulacion', element: withRouteFallback(<SimulationPage />) },
          { path: '/mapas-hidrologicos', element: withRouteFallback(<HydrologicalMapsPage />) },
          { path: '/riesgos', element: withRouteFallback(<RiskMapsPage />) },
          { path: '/comparativas', element: withRouteFallback(<ComparativasPage />) },
          { path: '/reportes', element: withRouteFallback(<ReportesPage />) },

          // Alias de compatibilidad con rutas reservadas anteriores
          { path: '/rainfall', element: <Navigate to="/lluvias/estaciones" replace /> },
          { path: '/simulations', element: <Navigate to="/simulacion" replace /> },
          { path: '/runoff-maps', element: <Navigate to="/mapas-hidrologicos" replace /> },
          { path: '/comparison', element: <Navigate to="/comparativas" replace /> },
          { path: '/reports', element: <Navigate to="/reportes" replace /> },

          // Módulos de Frontend Dev 3 (con protección RBAC base)
          {
            element: (
              <RoleRoute
                allowedRoles={[
                  'admin',
                  'hydrological_analyst',
                  'agricultural_producer',
                  'consultation_user',
                ]}
              />
            ),
            children: [{ path: '/terrain-3d', element: <Terrain3DPage /> }],
          },

          { path: '/403', element: <ForbiddenPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
