import { useLocation } from 'react-router-dom'
import { Moon, Sun, User } from 'lucide-react'
import { useState } from 'react'
import { useRoleStore } from '@/shared/hooks/useRole'
import { Badge } from '@/shared/ui/badge'

const routeLabels: Record<string, string> = {
  '/lluvias/estaciones': 'Estaciones Meteorológicas',
  '/lluvias/registro': 'Registro de Lluvia',
  '/lluvias/importar': 'Importar Datos',
  '/lluvias/historial': 'Historial de Eventos',
  '/comparativas': 'Comparativas de Escenarios',
  '/reportes': 'Generación de Reportes',
}

const roleBadgeColor: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-700',
  tecnico: 'bg-blue-100 text-blue-700',
  analista: 'bg-teal-100 text-teal-700',
  productor: 'bg-green-100 text-green-700',
  consulta: 'bg-gray-100 text-gray-600',
}

export function Header() {
  const location = useLocation()
  const { role } = useRoleStore()
  const [dark, setDark] = useState(false)

  const toggleDark = () => {
    setDark((d) => !d)
    document.documentElement.classList.toggle('dark')
  }

  const title = routeLabels[location.pathname] ?? 'HydroTerra'

  return (
    <header className="flex items-center justify-between px-4 md:px-6 h-14 border-b bg-white dark:bg-gray-900 shadow-sm shrink-0">
      <h1 className="text-base font-semibold text-gray-800 dark:text-gray-100 truncate">{title}</h1>
      <div className="flex items-center gap-3">
        <span
          className={`text-xs font-medium px-2 py-1 rounded-full ${roleBadgeColor[role] ?? 'bg-gray-100 text-gray-600'}`}
        >
          {role}
        </span>
        <button
          onClick={toggleDark}
          className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-300"
          aria-label="Cambiar modo oscuro"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
          <User className="h-4 w-4" />
          <span className="hidden sm:inline">Ing. García</span>
        </div>
      </div>
    </header>
  )
}
