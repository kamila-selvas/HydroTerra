import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from './layout/AppLayout'

// Rainfall pages
import { EstacionesPage } from '@/features/rainfall/pages/EstacionesPage'
import { RegistroPage } from '@/features/rainfall/pages/RegistroPage'
import { ImportarPage } from '@/features/rainfall/pages/ImportarPage'
import { HistorialPage } from '@/features/rainfall/pages/HistorialPage'

// Comparison page
import { ComparativasPage } from '@/features/comparison/pages/ComparativasPage'

// Reports page
import { ReportesPage } from '@/features/reports/pages/ReportesPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/lluvias/estaciones" replace /> },
      { path: 'lluvias/estaciones', element: <EstacionesPage /> },
      { path: 'lluvias/registro', element: <RegistroPage /> },
      { path: 'lluvias/importar', element: <ImportarPage /> },
      { path: 'lluvias/historial', element: <HistorialPage /> },
      { path: 'comparativas', element: <ComparativasPage /> },
      { path: 'reportes', element: <ReportesPage /> },
    ],
  },
])
