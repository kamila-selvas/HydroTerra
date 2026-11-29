import { Link, useNavigate } from 'react-router-dom';
import { Map, Pentagon, Upload, Users } from 'lucide-react';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  KpiCard,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { mockDb } from '@/shared/services/mockDatabase';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';
import { ROLE_DEFINITIONS } from '@/shared/types/domain.types';

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const { data: parcels = [], isLoading, isError, refetch } = useParcelsQuery();

  const role = user?.role ?? 'consultation_user';
  const roleDef = ROLE_DEFINITIONS[role];
  const canEditParcels = role === 'admin' || role === 'agricultural_technician';
  const totalHa = parcels.reduce((acc, p) => acc + p.areaHa, 0).toFixed(2);
  const withSimulation = parcels.filter((p) => p.hasSimulation).length;

  const kpis =
    role === 'admin'
      ? [
          {
            label: 'Usuarios registrados',
            value: mockDb.users.length,
            meta: 'Cinco perfiles de acceso configurados',
          },
          {
            label: 'Parcelas en catastro',
            value: parcels.length,
            meta: `${totalHa} ha aproximadas en Chiapas`,
          },
          {
            label: 'Auditorías registradas',
            value: mockDb.audits.length,
            meta: 'Registro inmutable de simulaciones',
          },
          {
            label: 'Respaldos ilustrativos',
            value: mockDb.backups.length,
            meta: 'Política definitiva pendiente en backend',
          },
        ]
      : role === 'agricultural_technician'
        ? [
            {
              label: 'Parcelas disponibles',
              value: parcels.length,
              meta: `${totalHa} ha aproximadas`,
            },
            {
              label: 'Sin procedencia definida',
              value: parcels.filter((p) => p.provenance === 'unknown').length,
              meta: 'Pendientes de verificación en campo',
            },
            {
              label: 'Fichas de suelo registradas',
              value: `${parcels.filter((p) => p.agronomy.currentCrop).length}/${parcels.length}`,
              meta: 'Características agrícolas activas',
            },
            {
              label: 'Con simulación asociada',
              value: withSimulation,
              meta: 'Referencia para coordinación hidrológica',
            },
          ]
        : [
            {
              label: role === 'agricultural_producer' ? 'Mis parcelas asignadas' : 'Parcelas visibles',
              value: parcels.length,
              meta:
                role === 'agricultural_producer'
                  ? 'Acceso limitado a predios propios'
                  : 'Registros autorizados para tu cuenta',
            },
            {
              label: 'Superficie aproximada',
              value: `${totalHa} ha`,
              meta: 'Cálculo preliminar (definitivo en PostGIS)',
            },
            {
              label: 'Con simulación asociada',
              value: withSimulation,
              meta: `${parcels.length - withSimulation} sin simulación registrada`,
            },
            {
              label: 'Perfil activo',
              value: roleDef.shortLabel,
              meta: 'Navegación adaptada por permisos',
            },
          ];

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
              Panel principal — {roleDef.label}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">{roleDef.description}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {canEditParcels && (
              <>
                <Link to="/parcels/new">
                  <Button variant="primary">
                    <Pentagon className="h-4 w-4" aria-hidden="true" /> Registrar parcela
                  </Button>
                </Link>
                <Link to="/parcels/import">
                  <Button variant="outline">
                    <Upload className="h-4 w-4" aria-hidden="true" /> Importar archivo
                  </Button>
                </Link>
              </>
            )}
            {role === 'admin' && (
              <Link to="/admin/users">
                <Button variant="outline">
                  <Users className="h-4 w-4" aria-hidden="true" /> Gestionar usuarios
                </Button>
              </Link>
            )}
            <Link to="/parcels">
              <Button variant="outline">
                <Map className="h-4 w-4" aria-hidden="true" /> Explorador 2D
              </Button>
            </Link>
          </div>
        </div>

        <DemoModeBanner />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((item) => (
            <KpiCard key={item.label} label={item.label} value={item.value} meta={item.meta} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section className="overflow-hidden rounded-md border border-border-subtle bg-surface-card lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-ink-primary">Parcelas accesibles</h2>
                <p className="text-[13px] text-ink-secondary">
                  Terrenos agrícolas de demostración en zonas rurales de Chiapas, México.
                </p>
              </div>
              <Link to="/parcels">
                <Button variant="outline" size="sm">
                  Ver en mapa 2D
                </Button>
              </Link>
            </div>

            {isLoading ? (
              <div className="p-4">
                <LoadingSkeleton rows={4} />
              </div>
            ) : isError ? (
              <div className="p-4">
                <ErrorState
                  description="Ocurrió un problema al consultar el listado de parcelas."
                  onRetry={() => void refetch()}
                />
              </div>
            ) : parcels.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Sin parcelas asignadas"
                  description="No existen terrenos disponibles para tu cuenta actualmente."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase tracking-wider text-ink-primary">
                      <th className="px-4 py-3 font-bold">Parcela y municipio</th>
                      <th className="px-4 py-3 font-bold">Superficie</th>
                      <th className="px-4 py-3 font-bold">Procedencia</th>
                      <th className="px-4 py-3 font-bold">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-border-light hover:bg-surface-bg/70"
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-ink-primary">{p.name}</div>
                          <div className="text-xs text-ink-secondary">
                            {p.municipality}, Chiapas · {p.agronomy.currentCrop || 'Sin cultivo'}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-ink-primary">
                          {p.areaHa} ha
                        </td>
                        <td className="px-4 py-3">
                          <ProvenanceBadge provenance={p.provenance} />
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setActiveParcelId(p.id);
                              navigate('/parcels');
                            }}
                          >
                            Abrir ficha
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-md border border-border-subtle bg-surface-card p-5">
            <h2 className="text-lg font-bold text-ink-primary">Alcance de tu sesión</h2>
            <p className="mt-1 text-[13px] text-ink-secondary">
              La interfaz se adapta a tus permisos. La validación de seguridad definitiva corresponde
              al servidor.
            </p>

            <ul className="mt-4 space-y-2.5 text-[13.5px]">
              <li className="flex items-center justify-between gap-2 rounded border border-border-light bg-surface-bg px-3 py-2">
                <span>Parcelas y geometría 2D</span>
                <Badge variant={canEditParcels ? 'success' : 'neutral'}>
                  {canEditParcels ? 'Edición' : 'Lectura'}
                </Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded border border-border-light bg-surface-bg px-3 py-2">
                <span>Suelos y cultivos</span>
                <Badge variant={canEditParcels ? 'success' : 'neutral'}>
                  {canEditParcels ? 'Edición' : 'Lectura'}
                </Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded border border-border-light bg-surface-bg px-3 py-2">
                <span>Historial de cambios</span>
                <Badge variant={role === 'consultation_user' ? 'error' : 'neutral'}>
                  {role === 'consultation_user' ? 'Restringido' : 'Solo lectura'}
                </Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded border border-border-light bg-surface-bg px-3 py-2">
                <span>Administración del sistema</span>
                <Badge variant={role === 'admin' ? 'success' : 'error'}>
                  {role === 'admin' ? 'Autorizado' : 'Bloqueado'}
                </Badge>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
