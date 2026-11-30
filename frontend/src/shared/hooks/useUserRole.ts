import { useAuthStore } from '@/shared/stores/useAuthStore';
import { ROLE_DEFINITIONS, type UserRole } from '@/shared/types/domain.types';

/**
 * Hook de conveniencia sobre `useAuthStore` (Dev 1) para consultar el rol
 * y permisos de escritura en los módulos de lluvias, comparativas y reportes.
 */
export function useUserRole() {
  const user = useAuthStore((s) => s.user);
  const role: UserRole = user?.role ?? 'consultation_user';
  const roleDef = ROLE_DEFINITIONS[role];
  const canWrite = role === 'admin' || role === 'agricultural_technician';

  return {
    user,
    role,
    roleLabel: roleDef.label,
    canWrite,
    isAdmin: role === 'admin',
    isTechnician: role === 'agricultural_technician',
    isAnalyst: role === 'hydrological_analyst',
    isProducer: role === 'agricultural_producer',
    isConsultation: role === 'consultation_user',
  };
}
