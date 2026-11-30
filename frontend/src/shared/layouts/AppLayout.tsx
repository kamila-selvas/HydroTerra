import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ClipboardList,
  CloudRain,
  FileBarChart2,
  FlaskConical,
  GitCompare,
  HardDrive,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  Mountain,
  PanelLeftClose,
  PanelLeftOpen,
  Pentagon,
  ShieldAlert,
  Sprout,
  Upload,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/shared/components/BrandLogo';
import { Select } from '@/shared/components/FormControls';
import { ToastViewport } from '@/shared/components/ToastViewport';
import { authService } from '@/features/auth/services/authService';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';
import { ROLE_DEFINITIONS, type UserRole } from '@/shared/types/domain.types';
import { cn } from '@/shared/utils/cn';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const TERRITORY_NAV: NavEntry[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: [
      'admin',
      'agricultural_technician',
      'hydrological_analyst',
      'agricultural_producer',
      'consultation_user',
    ],
  },
  {
    to: '/parcels',
    label: 'Explorador 2D',
    icon: Map,
    roles: [
      'admin',
      'agricultural_technician',
      'hydrological_analyst',
      'agricultural_producer',
      'consultation_user',
    ],
  },
  {
    to: '/parcels/new',
    label: 'Registrar parcela',
    icon: Pentagon,
    roles: ['admin', 'agricultural_technician'],
  },
  {
    to: '/parcels/import',
    label: 'Importar archivos',
    icon: Upload,
    roles: ['admin', 'agricultural_technician'],
  },
  {
    to: '/parcels/agronomy',
    label: 'Suelos y cultivos',
    icon: Sprout,
    roles: [
      'admin',
      'agricultural_technician',
      'hydrological_analyst',
      'agricultural_producer',
      'consultation_user',
    ],
  },
  {
    to: '/parcels/history',
    label: 'Historial de cambios',
    icon: History,
    roles: ['admin', 'agricultural_technician', 'hydrological_analyst', 'agricultural_producer'],
  },
];

const ALL_ROLES: UserRole[] = [
  'admin',
  'agricultural_technician',
  'hydrological_analyst',
  'agricultural_producer',
  'consultation_user',
];

const ANALYSIS_NAV: NavEntry[] = [
  {
    to: '/lluvias/estaciones',
    label: 'Estaciones de lluvia',
    icon: MapPin,
    roles: ALL_ROLES,
  },
  {
    to: '/lluvias/registro',
    label: 'Registro de lluvia',
    icon: CloudRain,
    roles: ['admin', 'agricultural_technician'],
  },
  {
    to: '/lluvias/importar',
    label: 'Importar lluvias',
    icon: Upload,
    roles: ['admin', 'agricultural_technician'],
  },
  {
    to: '/lluvias/historial',
    label: 'Historial de lluvias',
    icon: History,
    roles: ALL_ROLES,
  },
  {
    to: '/terrain-3d',
    label: 'Terreno 3D',
    icon: Mountain,
    roles: ['admin', 'hydrological_analyst', 'agricultural_producer', 'consultation_user'],
  },
  {
    to: '/simulacion',
    label: 'Simulación hidrológica',
    icon: Activity,
    roles: ALL_ROLES,
  },
  {
    to: '/mapas-hidrologicos',
    label: 'Mapas hidrológicos',
    icon: Waves,
    roles: ALL_ROLES,
  },
  {
    to: '/riesgos',
    label: 'Riesgos (inundación y erosión)',
    icon: ShieldAlert,
    roles: ALL_ROLES,
  },
  {
    to: '/comparativas',
    label: 'Comparativas',
    icon: GitCompare,
    roles: ALL_ROLES,
  },
  {
    to: '/reportes',
    label: 'Reportes',
    icon: FileBarChart2,
    roles: ALL_ROLES,
  },
];

const ADMIN_NAV: NavEntry[] = [
  { to: '/admin/users', label: 'Usuarios y roles', icon: Users, roles: ['admin'] },
  { to: '/admin/parcels', label: 'Catastro global', icon: Layers, roles: ['admin'] },
  { to: '/admin/backups', label: 'Respaldos', icon: HardDrive, roles: ['admin'] },
  { to: '/admin/audit-simulations', label: 'Auditoría de simulaciones', icon: ClipboardList, roles: ['admin'] },
];

export function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);

  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const mobileSidebarOpen = useUiStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore((s) => s.setMobileSidebarOpen);
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const resetUiOnLogout = useUiStore((s) => s.resetUiOnLogout);
  const addToast = useUiStore((s) => s.addToast);

  const { data: parcels = [] } = useParcelsQuery();

  useEffect(() => {
    if (parcels.length > 0 && (!activeParcelId || !parcels.some((p) => p.id === activeParcelId))) {
      setActiveParcelId(parcels[0].id);
    }
  }, [parcels, activeParcelId, setActiveParcelId]);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname, setMobileSidebarOpen]);

  async function handleLogout() {
    try {
      await authService.logout();
    } finally {
      clearSession();
      resetUiOnLogout();
      queryClient.clear();
      addToast('Sesión cerrada y caché limpiada correctamente.', 'info');
      navigate('/login', { replace: true });
    }
  }

  const role = user?.role ?? 'consultation_user';
  const roleDef = ROLE_DEFINITIONS[role];

  const territoryItems = TERRITORY_NAV.filter((i) => i.roles.includes(role));
  const analysisItems = ANALYSIS_NAV.filter((i) => i.roles.includes(role));
  const adminItems = ADMIN_NAV.filter((i) => i.roles.includes(role));

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-surface-bg">
      {/* Cabecera operacional definitiva (limpia, sin controles de prototipo) */}
      <header className="z-30 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-surface-card px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border-interactive bg-surface-card text-ink-primary hover:bg-surface-subtle lg:hidden"
            aria-label={mobileSidebarOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={mobileSidebarOpen}
          >
            {mobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex shrink-0 items-center gap-2.5 rounded p-1 text-left hover:bg-surface-subtle"
          >
            <BrandLogo className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <div className="text-[16px] font-extrabold leading-tight tracking-tight text-ink-primary sm:text-[17px]">
                Hydro<span className="text-brand-secondary">Terra</span>
              </div>
              <div className="hidden text-[10.5px] font-semibold uppercase tracking-wider text-ink-secondary sm:block">
                Análisis Hidrológico Agrícola
              </div>
            </div>
          </button>

          <div className="hidden h-6 w-px bg-border-light md:block" aria-hidden="true" />

          {/* Selector de parcela activa con ancho completo legible sin recortes */}
          <div className="hidden min-w-0 items-center gap-2 md:flex">
            <label
              htmlFor="header-active-parcel"
              className="whitespace-nowrap text-[13px] font-semibold text-ink-secondary"
            >
              Parcela activa:
            </label>
            <Select
              id="header-active-parcel"
              value={activeParcelId ?? ''}
              onChange={(e) => setActiveParcelId(e.target.value)}
              className="min-h-[36px] w-[320px] py-1.5 text-[13px] xl:w-[380px]"
              aria-label="Seleccionar parcela activa"
            >
              {parcels.length === 0 ? (
                <option value="">Sin parcelas asignadas</option>
              ) : (
                parcels.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.areaHa} ha)
                  </option>
                ))
              )}
            </Select>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {ENV_CONFIG.useMocks && (
            <span
              className="hidden items-center gap-1.5 whitespace-nowrap rounded border border-[#D97706] bg-status-warning-bg px-2.5 py-1 text-xs font-semibold text-status-warning xl:inline-flex"
              title="Aplicación operando con adaptador de datos simulados"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Modo demostración
            </span>
          )}

          <span className="hidden whitespace-nowrap rounded border border-brand-secondary bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand-forest sm:inline-flex">
            {roleDef.label}
          </span>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 rounded border border-transparent p-1 hover:border-border-subtle hover:bg-surface-subtle"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded bg-brand-forest text-xs font-bold text-white">
              {roleDef.initials}
            </span>
            <LogOut className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Backdrop móvil */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 top-[60px] z-30 bg-slate-900/45 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar contraíble en escritorio y off-canvas en tablet/móvil */}
        <aside
          aria-label="Navegación principal"
          className={cn(
            'z-40 flex flex-col justify-between overflow-y-auto border-r border-border-subtle bg-surface-card transition-transform duration-200 lg:transition-all',
            'fixed bottom-0 left-0 top-[60px] w-[264px] lg:static lg:translate-x-0 lg:visible lg:pointer-events-auto',
            mobileSidebarOpen
              ? 'visible translate-x-0 pointer-events-auto shadow-xl'
              : 'invisible -translate-x-full pointer-events-none',
            sidebarCollapsed && 'lg:w-[68px]',
          )}
        >
          <div className="py-2">
            <div className="hidden items-center justify-between px-4 pb-1 pt-2 lg:flex">
              {!sidebarCollapsed && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                  Navegación
                </span>
              )}
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-ink-secondary hover:border-border-interactive hover:bg-surface-subtle hover:text-ink-primary"
                aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            <SidebarSection
              title="Territorio y parcelas"
              items={territoryItems}
              collapsed={sidebarCollapsed}
            />

            {analysisItems.length > 0 && (
              <SidebarSection
                title="Hidrología y reportes"
                items={analysisItems}
                collapsed={sidebarCollapsed}
              />
            )}

            {adminItems.length > 0 && (
              <SidebarSection
                title="Administración"
                items={adminItems}
                collapsed={sidebarCollapsed}
              />
            )}
          </div>

          {!sidebarCollapsed && (
            <div className="border-t border-border-light bg-surface-bg px-4 py-3 text-xs">
              <div className="flex items-center justify-between font-semibold text-ink-secondary">
                <span>Chiapas, MX</span>
                <span className="font-mono">EPSG:4326</span>
              </div>
              {ENV_CONFIG.useMocks && (
                <div className="mt-1.5 flex items-center gap-1.5 font-semibold text-status-warning">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Modo demostración
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Área principal */}
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface-bg">
          <Outlet />
        </main>
      </div>

      <ToastViewport />
    </div>
  );
}

function SidebarSection({
  title,
  items,
  collapsed,
}: {
  title: string;
  items: NavEntry[];
  collapsed: boolean;
}) {
  return (
    <div className="mt-2">
      {!collapsed && (
        <div className="px-4 pb-1.5 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
          {title}
        </div>
      )}
      <nav aria-label={title} className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/parcels'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[40px] items-center gap-3 border-l-[3px] px-4 py-2 text-sm font-medium transition-colors',
                  collapsed && 'lg:justify-center lg:px-0',
                  isActive
                    ? 'border-brand-forest bg-brand-tint font-bold text-brand-forest'
                    : 'border-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
