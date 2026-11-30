import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from './layout/AppLayout'
import { Skeleton } from '@/shared/ui/skeleton'

// Lazy loading por ruta para reducir el tamaño del bundle inicial
const EstacionesPage = lazy(() =>
  import('@/features/rainfall/pages/EstacionesPage').then((m) => ({
    default: m.EstacionesPage,
  })),
)
const RegistroPage = lazy(() =>
  import('@/features/rainfall/pages/RegistroPage').then((m) => ({
    default: m.RegistroPage,
  })),
)
const ImportarPage = lazy(() =>
  import('@/features/rainfall/pages/ImportarPage').then((m) => ({
    default: m.ImportarPage,
  })),
)
const HistorialPage = lazy(() =>
  import('@/features/rainfall/pages/HistorialPage').then((m) => ({
    default: m.HistorialPage,
  })),
)
const ComparativasPage = lazy(() =>
  import('@/features/comparison/pages/ComparativasPage').then((m) => ({
    default: m.ComparativasPage,
  })),
)
const ReportesPage = lazy(() =>
  import('@/features/reports/pages/ReportesPage').then((m) => ({
    default: m.ReportesPage,
  })),
)

function PageFallback() {
  return (
    <div className="space-y-4" aria-label="Cargando vista">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-80 w-full" />
    </div>
  )
}

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={<PageFallback />}>{node}</Suspense>
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/lluvias/estaciones" replace /> },
      { path: 'lluvias/estaciones', element: withSuspense(<EstacionesPage />) },
      { path: 'lluvias/registro', element: withSuspense(<RegistroPage />) },
      { path: 'lluvias/importar', element: withSuspense(<ImportarPage />) },
      { path: 'lluvias/historial', element: withSuspense(<HistorialPage />) },
      { path: 'comparativas', element: withSuspense(<ComparativasPage />) },
      { path: 'reportes', element: withSuspense(<ReportesPage />) },
    ],
  },
])
