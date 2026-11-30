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
  X,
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

interface SidebarProps {
  mobileOpen?: boolean
  onCloseMobile?: () => void
}

export function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  const location = useLocation()
  const [openGroups, setOpenGroups] = useState<string[]>(['Lluvias'])

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) =>
      prev.includes(label) ? prev.filter((g) => g !== label) : [...prev, label],
    )
  }

  const isGroupActive = (item: NavItem) =>
    item.children?.some((c) => location.pathname.startsWith(c.href)) ?? false

  const navContent = (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-primary-600 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Droplets className="h-7 w-7 text-blue-200" />
          <div>
            <p className="text-white font-semibold text-sm leading-tight">HydroTerra</p>
            <p className="text-blue-200 text-xs leading-tight">Escurrimiento Superficial</p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1 rounded text-blue-200 hover:bg-primary-600 hover:text-white"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav aria-label="Navegación principal" className="flex-1 py-3 px-2 overflow-y-auto">
        {navItems.map((item) => {
          if (item.children) {
            const open = openGroups.includes(item.label)
            const active = isGroupActive(item)
            return (
              <div key={item.label} className="mb-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(item.label)}
                  aria-expanded={open}
                  className={cn(
                    'flex items-center justify-between w-full px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-600 dark:bg-slate-800 text-white'
                      : 'text-blue-100 hover:bg-primary-600 dark:hover:bg-slate-800 hover:text-white',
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
                  <div className="mt-1 ml-3 border-l border-primary-500 dark:border-slate-700 pl-2 space-y-0.5">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.href}
                        to={child.href}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors',
                            isActive
                              ? 'bg-blue-100 text-primary-800 dark:bg-blue-600 dark:text-white font-semibold'
                              : 'text-blue-100 hover:bg-primary-500 dark:hover:bg-slate-800 hover:text-white',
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
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors mb-1',
                  isActive
                    ? 'bg-blue-100 text-primary-800 dark:bg-blue-600 dark:text-white font-semibold'
                    : 'text-blue-100 hover:bg-primary-600 dark:hover:bg-slate-800 hover:text-white',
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
      <div className="px-4 py-3 border-t border-primary-600 dark:border-slate-800">
        <p className="text-blue-200 text-xs">Frontend 2 · RF-04, RF-09, RF-10</p>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-primary-700 dark:bg-slate-900 border-r border-primary-800 dark:border-slate-800 shadow-lg shrink-0">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex flex-col w-64 max-w-[80vw] bg-primary-700 dark:bg-slate-900 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  )
}
