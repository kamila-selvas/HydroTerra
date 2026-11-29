import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/shared/layouts/AppLayout';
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
import { RainfallPage } from '@/features/rainfall';
import { ComparisonPage } from '@/features/comparison';
import { ReportsPage } from '@/features/reports';
import { Terrain3DPage } from '@/features/terrain3d';
import { RunoffMapsPage, SimulationsPage } from '@/features/hydrology';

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

          // Rutas reservadas para módulos de Frontend Dev 2 y Dev 3 (con protección RBAC base)
          {
            element: (
              <RoleRoute
                allowedRoles={['admin', 'agricultural_technician', 'hydrological_analyst']}
              />
            ),
            children: [{ path: '/rainfall', element: <RainfallPage /> }],
          },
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
            children: [
              { path: '/terrain-3d', element: <Terrain3DPage /> },
              { path: '/runoff-maps', element: <RunoffMapsPage /> },
              { path: '/comparison', element: <ComparisonPage /> },
            ],
          },
          {
            element: <RoleRoute allowedRoles={['admin', 'hydrological_analyst']} />,
            children: [{ path: '/simulations', element: <SimulationsPage /> }],
          },
          { path: '/reports', element: <ReportsPage /> },

          { path: '/403', element: <ForbiddenPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
