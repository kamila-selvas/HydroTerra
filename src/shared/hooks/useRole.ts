import { create } from 'zustand'

export type Role = 'admin' | 'tecnico' | 'analista' | 'productor' | 'consulta'

interface RoleState {
  role: Role
  setRole: (role: Role) => void
  canWrite: () => boolean
}

export const useRoleStore = create<RoleState>((set, get) => ({
  role: 'tecnico', // Mock: cambiar para probar RBAC
  setRole: (role) => set({ role }),
  canWrite: () => {
    const { role } = get()
    return role === 'admin' || role === 'tecnico'
  },
}))

/** Hook conveniente que expone el rol y permisos */
export function useRole() {
  const { role, canWrite } = useRoleStore()
  return {
    role,
    canWrite: canWrite(),
    isAdmin: role === 'admin',
    isTecnico: role === 'tecnico',
    isAnalista: role === 'analista',
    isProductor: role === 'productor',
    isConsulta: role === 'consulta',
  }
}
