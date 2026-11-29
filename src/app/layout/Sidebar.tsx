import { NavLink, useLocation } from 'react-router-dom'
import {
  CloudRain,
  MapPin,
  ClipboardList,
  Upload,
  History,
  BarChart3,
  FileText,
  ChevronDown,
  ChevronRight,
  Droplets,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/shared/lib/utils'

interface NavItem {
  label: string
  href?: string
  icon: React.ReactNode
  children?: { label: string; href: string; icon: React.ReactNode }[]
}

const navItems: NavItem[] = [
  {
    label: 'Lluvias',
    icon: <CloudRain className="h-4 w-4" />,
    children: [
      { label: 'Estaciones', href: '/lluvias/estaciones', icon: <MapPin className="h-4 w-4" /> },
      { label: 'Registro', href: '/lluvias/registro', icon: <ClipboardList className="h-4 w-4" /> },
      { label: 'Importar datos', href: '/lluvias/importar', icon: <Upload className="h-4 w-4" /> },
      { label: 'Historial', href: '/lluvias/historial', icon: <History className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Comparativas',
    href: '/comparativas',
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    label: 'Reportes',
    href: '/reportes',
    icon: <FileText className="h-4 w-4" />,
  },
]

export function Sidebar() {
  const location = useLocation()
  const [openGroups, setOpenGroups] = useState<string[]>(['Lluvias'])

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) =>
      prev.includes(label) ? prev.filter((g) => g !== label) : [...prev, label],
    )
  }

  const isGroupActive = (item: NavItem) =>
    item.children?.some((c) => location.pathname.startsWith(c.href)) ?? false

  return (
    <aside className="hidden md:flex flex-col w-60 bg-primary-700 dark:bg-gray-900 border-r border-primary-800 shadow-lg">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-primary-600">
        <Droplets className="h-7 w-7 text-blue-200" />
        <div>
          <p className="text-white font-semibold text-sm leading-tight">HydroTerra</p>
          <p className="text-blue-200 text-xs leading-tight">Escurrimiento Superficial</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 overflow-y-auto">
        {navItems.map((item) => {
          if (item.children) {
            const open = openGroups.includes(item.label)
            const active = isGroupActive(item)
            return (
              <div key={item.label} className="mb-1">
                <button
                  onClick={() => toggleGroup(item.label)}
                  className={cn(
                    'flex items-center justify-between w-full px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-600 text-white'
                      : 'text-blue-100 hover:bg-primary-600 hover:text-white',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {item.icon}
                    {item.label}
                  </span>
                  {open ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </button>
                {open && (
                  <div className="mt-1 ml-3 border-l border-primary-500 pl-2 space-y-0.5">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.href}
                        to={child.href}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors',
                            isActive
                              ? 'bg-blue-100 text-primary-700 font-semibold'
                              : 'text-blue-100 hover:bg-primary-500 hover:text-white',
                          )
                        }
                      >
                        {child.icon}
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          }
          return (
            <NavLink
              key={item.href}
              to={item.href!}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors mb-1',
                  isActive
                    ? 'bg-blue-100 text-primary-700 font-semibold'
                    : 'text-blue-100 hover:bg-primary-600 hover:text-white',
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-primary-600">
        <p className="text-blue-200 text-xs">Frontend 2 · RF-04, RF-09, RF-10</p>
      </div>
    </aside>
  )
}
