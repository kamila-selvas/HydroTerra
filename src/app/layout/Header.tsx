import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Menu, Moon, Sun, User } from 'lucide-react'
import { useRoleStore, type Role } from '@/shared/hooks/useRole'

const routeLabels: Record<string, string> = {
  '/lluvias/estaciones': 'Estaciones Meteorológicas',
  '/lluvias/registro': 'Registro de Lluvia',
  '/lluvias/importar': 'Importar Datos',
  '/lluvias/historial': 'Historial de Eventos',
  '/comparativas': 'Comparativas de Escenarios',
  '/reportes': 'Generación de Reportes',
}

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'admin', label: 'Administrador' },
  { value: 'tecnico', label: 'Técnico' },
  { value: 'analista', label: 'Analista' },
  { value: 'productor', label: 'Productor' },
  { value: 'consulta', label: 'Consulta' },
]

const roleSelectStyle: Record<Role, string> = {
  admin:
    'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800',
  tecnico:
    'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800',
  analista:
    'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800',
  productor:
    'bg-green-100 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-200 dark:border-green-800',
  consulta:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
}

interface HeaderProps {
  onOpenMobileMenu?: () => void
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const location = useLocation()
  const { role, setRole } = useRoleStore()
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false,
  )

  const toggleDark = () => {
    setDark((d) => !d)
    document.documentElement.classList.toggle('dark')
  }

  const title = routeLabels[location.pathname] ?? 'HydroTerra'

  return (
    <header className="flex items-center justify-between px-4 md:px-6 h-14 border-b bg-card text-card-foreground shadow-sm shrink-0 gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden p-1.5 rounded-md hover:bg-muted text-muted-foreground"
            aria-label="Abrir menú de navegación"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <h1 className="text-base font-semibold truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <select
          aria-label="Rol de usuario (simulación RBAC)"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring ${roleSelectStyle[role]}`}
        >
          {ROLE_OPTIONS.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-background text-foreground"
            >
              Rol: {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={toggleDark}
          className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={dark ? 'Modo claro' : 'Modo oscuro'}
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground">
          <User className="h-4 w-4" />
          <span>Ing. García</span>
        </div>
      </div>
    </header>
  )
}
