import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select } from '@/shared/components/FormControls';
import { ConfirmDialog, Modal } from '@/shared/components/Modal';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { adminService } from '@/features/admin/services/adminService';
import { useUiStore } from '@/shared/stores/useUiStore';
import { ROLE_DEFINITIONS, type UserProfile, type UserRole } from '@/shared/types/domain.types';

const USERS_PER_PAGE = 5;

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);

  const { data: users = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminService.listUsers(),
  });

  const createMutation = useMutation({
    mutationFn: adminService.createUser,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      adminService.updateUserRole(userId, role),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const toggleMutation = useMutation({
    mutationFn: (userId: string) => adminService.toggleUserStatus(userId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('agricultural_technician');

  const [roleTarget, setRoleTarget] = useState<UserProfile | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>('agricultural_technician');

  const [toggleTarget, setToggleTarget] = useState<UserProfile | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchText =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q);
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      return matchText && matchRole;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / USERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * USERS_PER_PAGE, safePage * USERS_PER_PAGE);

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.includes('@')) return;
    await createMutation.mutateAsync({
      fullName: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      department: newDept.trim(),
    });
    setCreateOpen(false);
    setNewName('');
    setNewEmail('');
    setNewDept('');
    addToast('Usuario registrado en el adaptador local.', 'success');
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">
              Administración de usuarios y roles
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Gestión de cuentas, asignación de perfiles de acceso y control de estado.
            </p>
          </div>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <UserPlus className="h-4 w-4" aria-hidden="true" /> Nuevo usuario
          </Button>
        </div>

        <DemoModeBanner message="Operaciones de gestión de contraseñas y usuarios conectadas al adaptador local hasta integrar FastAPI." />

        <div className="overflow-hidden rounded-md border border-border-subtle bg-surface-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light p-4">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por nombre o correo..."
                aria-label="Buscar usuarios"
                className="min-h-[36px] pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="admin-role-filter" className="text-sm font-semibold text-ink-secondary">
                Rol:
              </label>
              <Select
                id="admin-role-filter"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as 'all' | UserRole);
                  setPage(1);
                }}
                className="min-h-[36px] w-auto py-1"
              >
                <option value="all">Todos los roles</option>
                {Object.values(ROLE_DEFINITIONS).map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {isLoading ? (
            <div className="p-4">
              <LoadingSkeleton rows={4} />
            </div>
          ) : isError ? (
            <div className="p-4">
              <ErrorState
                description="No se pudo obtener la lista de usuarios."
                onRetry={() => void refetch()}
              />
            </div>
          ) : pageRows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Sin coincidencias"
                description="Ajusta la búsqueda o el filtro de rol para ver resultados."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase tracking-wider">
                      <th className="px-4 py-3 font-bold">Usuario</th>
                      <th className="px-4 py-3 font-bold">Rol asignado</th>
                      <th className="px-4 py-3 font-bold">Adscripción</th>
                      <th className="px-4 py-3 font-bold">Estado</th>
                      <th className="px-4 py-3 font-bold">Último acceso</th>
                      <th className="px-4 py-3 font-bold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((u) => (
                      <tr key={u.id} className="border-b border-border-light hover:bg-surface-bg/70">
                        <td className="px-4 py-3">
                          <div className="font-bold text-ink-primary">{u.fullName}</div>
                          <div className="text-xs text-ink-secondary">{u.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="neutral">{ROLE_DEFINITIONS[u.role].label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">{u.department}</td>
                        <td className="px-4 py-3">
                          <Badge variant={u.status === 'active' ? 'success' : 'error'}>
                            {u.status === 'active' ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                          {u.lastLogin}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setRoleTarget(u);
                                setSelectedRole(u.role);
                              }}
                            >
                              Roles
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                addToast(
                                  `Restablecimiento de contraseña pendiente de servicio backend para ${u.email}.`,
                                  'info',
                                )
                              }
                            >
                              Clave
                            </Button>
                            <Button
                              variant="danger-outline"
                              size="sm"
                              onClick={() => setToggleTarget(u)}
                            >
                              {u.status === 'active' ? 'Desactivar' : 'Activar'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-light bg-surface-bg px-4 py-3 text-[13px] text-ink-secondary">
                <span>
                  Mostrando {pageRows.length} de {filtered.length} usuarios
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Anterior
                  </Button>
                  <span>
                    Página {safePage} de {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal: Nuevo usuario */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Registrar nuevo usuario"
        description="El alta definitiva y envío de contraseña inicial corresponderán a FastAPI."
      >
        <form onSubmit={(e) => void handleCreateUser(e)} className="space-y-4">
          <FormField label="Nombre completo" htmlFor="new-user-name" required>
            <Input
              id="new-user-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej. Ing. Roberto Velasco"
              required
            />
          </FormField>
          <FormField label="Correo electrónico" htmlFor="new-user-email" required>
            <Input
              id="new-user-email"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="nombre@example.com"
              required
            />
          </FormField>
          <FormField label="Adscripción o predio" htmlFor="new-user-dept">
            <Input
              id="new-user-dept"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="Ej. Supervisión Agronómica"
            />
          </FormField>
          <FormField label="Rol asignado" htmlFor="new-user-role" required>
            <Select
              id="new-user-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
            >
              {Object.values(ROLE_DEFINITIONS).map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              Crear usuario
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Asignación de roles y permisos */}
      <Modal
        open={Boolean(roleTarget)}
        onOpenChange={(open) => {
          if (!open) setRoleTarget(null);
        }}
        title="Asignación de roles y permisos"
        description={roleTarget ? `${roleTarget.fullName} (${roleTarget.email})` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setRoleTarget(null)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={roleMutation.isPending}
              onClick={async () => {
                if (!roleTarget) return;
                await roleMutation.mutateAsync({ userId: roleTarget.id, role: selectedRole });
                setRoleTarget(null);
                addToast('Rol actualizado en el adaptador local.', 'success');
              }}
            >
              Guardar rol
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Perfil de acceso" htmlFor="assign-role-select">
            <Select
              id="assign-role-select"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
            >
              {Object.values(ROLE_DEFINITIONS).map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="rounded-md border border-border-subtle bg-surface-bg p-3.5 text-sm">
            <div className="font-bold text-ink-primary">
              Alcance esperado: {ROLE_DEFINITIONS[selectedRole].label}
            </div>
            <p className="mt-1 text-ink-secondary">{ROLE_DEFINITIONS[selectedRole].description}</p>
          </div>
        </div>
      </Modal>

      {/* Confirmación destructiva de activación/desactivación */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => {
          if (!open) setToggleTarget(null);
        }}
        title="Cambiar estado de usuario"
        message={
          toggleTarget
            ? `¿Confirmas ${toggleTarget.status === 'active' ? 'desactivar' : 'reactivar'} la cuenta de ${toggleTarget.fullName}?`
            : ''
        }
        confirmLabel={toggleTarget?.status === 'active' ? 'Desactivar cuenta' : 'Activar cuenta'}
        onConfirm={() => {
          if (!toggleTarget) return;
          void toggleMutation.mutateAsync(toggleTarget.id).then(() => {
            addToast('Estado de cuenta actualizado.', 'success');
          });
        }}
      />
    </div>
  );
}
