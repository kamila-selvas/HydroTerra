import { Lock } from 'lucide-react'
import type { Role } from '@/shared/hooks/useRole'

interface ReadOnlyNoticeProps {
  role: Role
  actionLabel: string
}

export function ReadOnlyNotice({ role, actionLabel }: ReadOnlyNoticeProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200"
    >
      <Lock className="h-4 w-4 mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">Modo solo lectura (rol: {role})</p>
        <p className="text-xs mt-0.5 opacity-90">
          Tu perfil actual no tiene permisos para {actionLabel}. Solo los roles{' '}
          <span className="font-medium">técnico</span> o{' '}
          <span className="font-medium">administrador</span> pueden crear, editar o importar datos.
        </p>
      </div>
    </div>
  )
}
