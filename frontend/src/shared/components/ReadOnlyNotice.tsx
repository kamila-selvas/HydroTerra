import { Lock } from 'lucide-react';
import { ROLE_DEFINITIONS, type UserRole } from '@/shared/types/domain.types';

interface ReadOnlyNoticeProps {
  role: UserRole;
  actionLabel: string;
}

export function ReadOnlyNotice({ role, actionLabel }: ReadOnlyNoticeProps) {
  const roleLabel = ROLE_DEFINITIONS[role]?.label ?? role;
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-md border border-[#D97706] bg-status-warning-bg px-4 py-3 text-sm text-status-warning"
    >
      <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-bold">Modo solo lectura ({roleLabel})</p>
        <p className="mt-0.5 text-xs">
          Tu perfil actual no tiene permisos para {actionLabel}. Solo los perfiles{' '}
          <strong>Administrador</strong> o <strong>Técnico agrícola</strong> pueden crear, editar o
          importar registros de precipitación.
        </p>
      </div>
    </div>
  );
}
