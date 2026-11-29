import { ENV_CONFIG, httpRequest } from '@/shared/services/apiClient';
import { mockDb } from '@/shared/services/mockDatabase';
import type {
  BackupRecord,
  SimulationAuditRecord,
  UserProfile,
  UserRole,
} from '@/shared/types/domain.types';

export interface CreateUserInput {
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
}

export const adminService = {
  async listUsers(): Promise<UserProfile[]> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 80));
      return structuredClone(mockDb.users);
    }
    return httpRequest<UserProfile[]>('/api/v1/admin/users');
  },

  async createUser(input: CreateUserInput): Promise<UserProfile> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 100));
      const newUser: UserProfile = {
        id: `usr-${Date.now().toString(36)}`,
        fullName: input.fullName,
        email: input.email,
        role: input.role,
        department: input.department || 'Alta en modo demostración',
        status: 'active',
        lastLogin: 'Sin accesos aún',
        assignedParcelIds: [],
      };
      mockDb.users.unshift(newUser);
      return structuredClone(newUser);
    }
    return httpRequest<UserProfile>('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateUserRole(userId: string, role: UserRole): Promise<UserProfile> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 90));
      const idx = mockDb.users.findIndex((u) => u.id === userId);
      if (idx === -1) throw new Error('Usuario no encontrado.');
      mockDb.users[idx] = { ...mockDb.users[idx], role };
      return structuredClone(mockDb.users[idx]);
    }
    return httpRequest<UserProfile>(`/api/v1/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  },

  async toggleUserStatus(userId: string): Promise<UserProfile> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 90));
      const idx = mockDb.users.findIndex((u) => u.id === userId);
      if (idx === -1) throw new Error('Usuario no encontrado.');
      const nextStatus = mockDb.users[idx].status === 'active' ? 'inactive' : 'active';
      mockDb.users[idx] = { ...mockDb.users[idx], status: nextStatus };
      return structuredClone(mockDb.users[idx]);
    }
    return httpRequest<UserProfile>(`/api/v1/admin/users/${userId}/status`, {
      method: 'PATCH',
    });
  },

  async listBackups(): Promise<BackupRecord[]> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 80));
      return structuredClone(mockDb.backups);
    }
    return httpRequest<BackupRecord[]>('/api/v1/admin/backups');
  },

  async requestManualBackup(): Promise<BackupRecord> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 120));
      const record: BackupRecord = {
        id: `bkp-demo-${Date.now().toString(36)}`,
        filename: `demo_manual_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.sql.gz`,
        timestamp: new Date().toISOString(),
        sizeMb: 149.1,
        checksum: 'sha256:demo0000...simul',
        triggerType: 'manual_demo',
        statusLabel: 'Ejemplo ilustrativo',
      };
      mockDb.backups.unshift(record);
      return structuredClone(record);
    }
    return httpRequest<BackupRecord>('/api/v1/admin/backups/trigger', { method: 'POST' });
  },

  async listSimulationAudits(): Promise<SimulationAuditRecord[]> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 80));
      return structuredClone(mockDb.audits);
    }
    return httpRequest<SimulationAuditRecord[]>('/api/v1/admin/audit-simulations');
  },
};
