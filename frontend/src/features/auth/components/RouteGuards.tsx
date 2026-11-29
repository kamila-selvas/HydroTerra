import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import type { UserRole } from '@/shared/types/domain.types';

/** Protege cualquier ruta privada redirigiendo a /login si no hay sesión activa */
export function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}

/**
 * Restringe el acceso visual a rutas según la matriz RBAC.
 * La autorización definitiva corresponde siempre al backend FastAPI.
 */
export function RoleRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/403" state={{ attemptedPath: location.pathname }} replace />;
  }

  return <Outlet />;
}
