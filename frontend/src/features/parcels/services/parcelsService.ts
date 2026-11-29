import { ENV_CONFIG, httpRequest } from '@/shared/services/apiClient';
import { getRoleLabel, mockDb } from '@/shared/services/mockDatabase';
import type {
  GeoPolygon,
  Parcel,
  ParcelAgronomy,
  ParcelHistoryEntry,
  UserProfile,
} from '@/shared/types/domain.types';

export interface CreateParcelInput {
  name: string;
  municipality: string;
  region: string;
  elevationMsl: number;
  areaHa: number;
  areaM2: number;
  description: string;
  center: [number, number];
  geometry: GeoPolygon;
  provenance: Parcel['provenance'];
}

export interface UpdateParcelInput {
  name: string;
  elevationMsl: number;
  areaHa: number;
  areaM2: number;
  description: string;
  center: [number, number];
  geometry: GeoPolygon;
  reason?: string;
}

export const parcelsService = {
  async listParcels(user: UserProfile | null): Promise<Parcel[]> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 80));
      if (!user) return [];
      if (
        user.role === 'admin' ||
        user.role === 'agricultural_technician' ||
        user.role === 'hydrological_analyst'
      ) {
        return structuredClone(mockDb.parcels);
      }
      // Principio de mínimo privilegio: productores y consulta solo ven parcelas asignadas
      return structuredClone(
        mockDb.parcels.filter((p) => user.assignedParcelIds.includes(p.id)),
      );
    }
    return httpRequest<Parcel[]>('/api/v1/parcels');
  },

  async getParcelHistory(parcelId: string): Promise<ParcelHistoryEntry[]> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 60));
      return structuredClone(mockDb.history.filter((h) => h.parcelId === parcelId));
    }
    return httpRequest<ParcelHistoryEntry[]>(`/api/v1/parcels/${parcelId}/history`);
  },

  async createParcel(input: CreateParcelInput, author: UserProfile): Promise<Parcel> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 120));
      const newParcel: Parcel = {
        id: `parc-${Date.now().toString(36)}`,
        name: input.name,
        referenceCode: `DEMO-CHIS-${String(mockDb.parcels.length + 1).padStart(3, '0')}`,
        municipality: input.municipality || 'Zona agrícola Chiapas',
        region: input.region || 'Chiapas, México',
        producerId: author.id,
        producerName: author.fullName,
        areaHa: input.areaHa,
        areaM2: input.areaM2,
        elevationMsl: input.elevationMsl,
        provenance: input.provenance,
        provenanceNote: 'Registro local en adaptador mock (pendiente de persistencia en PostGIS).',
        description: input.description,
        center: input.center,
        geometry: input.geometry,
        agronomy: {
          soilType: '',
          soilTypeProvenance: 'unknown',
          texture: 'franco',
          infiltrationRateMmHr: 0,
          infiltrationProvenance: 'unknown',
          permeability: '',
          currentCrop: '',
          vegetativeCoverPercent: 0,
          surfaceConditions: [],
          agriculturalPractices: '',
        },
        hasSimulation: false,
        lastSimulationId: null,
        updatedAt: new Date().toISOString(),
      };
      mockDb.parcels.unshift(newParcel);
      mockDb.history.unshift({
        id: `hist-${Date.now()}`,
        parcelId: newParcel.id,
        timestamp: new Date().toISOString(),
        authorName: author.fullName,
        authorRoleLabel: getRoleLabel(author.role),
        action: 'Registro inicial de parcela',
        summary: 'Alta territorial en modo demostración local.',
        changes: [
          { field: 'Nombre', previousValue: '—', newValue: newParcel.name },
          {
            field: 'Superficie aproximada',
            previousValue: '—',
            newValue: `${newParcel.areaHa} ha`,
          },
        ],
      });
      return structuredClone(newParcel);
    }

    return httpRequest<Parcel>('/api/v1/parcels', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateParcel(
    parcelId: string,
    input: UpdateParcelInput,
    author: UserProfile,
  ): Promise<Parcel> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 120));
      const idx = mockDb.parcels.findIndex((p) => p.id === parcelId);
      if (idx === -1) throw new Error('Parcela no encontrada.');
      const prev = mockDb.parcels[idx];
      const changes = [];
      if (prev.name !== input.name) {
        changes.push({ field: 'Nombre', previousValue: prev.name, newValue: input.name });
      }
      if (prev.areaHa !== input.areaHa) {
        changes.push({
          field: 'Superficie aproximada',
          previousValue: `${prev.areaHa} ha`,
          newValue: `${input.areaHa} ha`,
        });
      }
      if (prev.elevationMsl !== input.elevationMsl) {
        changes.push({
          field: 'Elevación (m.s.n.m.)',
          previousValue: `${prev.elevationMsl} m`,
          newValue: `${input.elevationMsl} m`,
        });
      }

      const updated: Parcel = {
        ...prev,
        name: input.name,
        elevationMsl: input.elevationMsl,
        areaHa: input.areaHa,
        areaM2: input.areaM2,
        description: input.description,
        center: input.center,
        geometry: input.geometry,
        updatedAt: new Date().toISOString(),
      };
      mockDb.parcels[idx] = updated;
      mockDb.history.unshift({
        id: `hist-${Date.now()}`,
        parcelId,
        timestamp: new Date().toISOString(),
        authorName: author.fullName,
        authorRoleLabel: getRoleLabel(author.role),
        action: 'Edición de parcela y geometría',
        summary: input.reason?.trim() || 'Actualización de linderos o datos generales.',
        changes:
          changes.length > 0
            ? changes
            : [{ field: 'Geometría 2D', previousValue: 'Polígono previo', newValue: 'Polígono actualizado' }],
      });
      return structuredClone(updated);
    }

    return httpRequest<Parcel>(`/api/v1/parcels/${parcelId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async updateAgronomy(
    parcelId: string,
    agronomy: ParcelAgronomy,
    author: UserProfile,
  ): Promise<Parcel> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 120));
      const idx = mockDb.parcels.findIndex((p) => p.id === parcelId);
      if (idx === -1) throw new Error('Parcela no encontrada.');
      const prev = mockDb.parcels[idx];
      const changes = [];
      if (prev.agronomy.texture !== agronomy.texture) {
        changes.push({
          field: 'Textura del suelo',
          previousValue: prev.agronomy.texture,
          newValue: agronomy.texture,
        });
      }
      if (prev.agronomy.infiltrationRateMmHr !== agronomy.infiltrationRateMmHr) {
        changes.push({
          field: 'Infiltración (mm/h)',
          previousValue: `${prev.agronomy.infiltrationRateMmHr} mm/h`,
          newValue: `${agronomy.infiltrationRateMmHr} mm/h`,
        });
      }
      if (prev.agronomy.currentCrop !== agronomy.currentCrop) {
        changes.push({
          field: 'Cultivo',
          previousValue: prev.agronomy.currentCrop || 'Sin registro',
          newValue: agronomy.currentCrop,
        });
      }
      if (prev.agronomy.vegetativeCoverPercent !== agronomy.vegetativeCoverPercent) {
        changes.push({
          field: 'Cobertura vegetal (%)',
          previousValue: `${prev.agronomy.vegetativeCoverPercent}%`,
          newValue: `${agronomy.vegetativeCoverPercent}%`,
        });
      }

      const updated: Parcel = {
        ...prev,
        agronomy: structuredClone(agronomy),
        updatedAt: new Date().toISOString(),
      };
      mockDb.parcels[idx] = updated;
      mockDb.history.unshift({
        id: `hist-${Date.now()}`,
        parcelId,
        timestamp: new Date().toISOString(),
        authorName: author.fullName,
        authorRoleLabel: getRoleLabel(author.role),
        action: 'Actualización de suelos y cultivos',
        summary: 'Modificación de características agrícolas en adaptador local.',
        changes:
          changes.length > 0
            ? changes
            : [{ field: 'Ficha agronómica', previousValue: 'Versión previa', newValue: 'Actualizada' }],
      });
      return structuredClone(updated);
    }

    return httpRequest<Parcel>(`/api/v1/parcels/${parcelId}/agronomy`, {
      method: 'PUT',
      body: JSON.stringify(agronomy),
    });
  },

  async deleteParcel(parcelId: string): Promise<void> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 100));
      mockDb.parcels = mockDb.parcels.filter((p) => p.id !== parcelId);
      return;
    }
    await httpRequest<void>(`/api/v1/parcels/${parcelId}`, { method: 'DELETE' });
  },

  async reassignProducer(
    parcelId: string,
    producerId: string,
    author: UserProfile,
  ): Promise<Parcel> {
    if (ENV_CONFIG.useMocks) {
      await new Promise((r) => setTimeout(r, 100));
      const idx = mockDb.parcels.findIndex((p) => p.id === parcelId);
      if (idx === -1) throw new Error('Parcela no encontrada.');
      const producer = mockDb.users.find((u) => u.id === producerId);
      if (!producer) throw new Error('Productor seleccionado no encontrado.');

      const prevProducerName = mockDb.parcels[idx].producerName;
      mockDb.parcels[idx] = {
        ...mockDb.parcels[idx],
        producerId: producer.id,
        producerName: producer.fullName,
        updatedAt: new Date().toISOString(),
      };

      // Actualizar asignaciones en el usuario destino
      if (!producer.assignedParcelIds.includes(parcelId)) {
        producer.assignedParcelIds = [...producer.assignedParcelIds, parcelId];
      }

      mockDb.history.unshift({
        id: `hist-${Date.now()}`,
        parcelId,
        timestamp: new Date().toISOString(),
        authorName: author.fullName,
        authorRoleLabel: getRoleLabel(author.role),
        action: 'Reasignación administrativa de productor',
        summary: 'Actualización de titularidad en el adaptador local.',
        changes: [
          {
            field: 'Productor asignado',
            previousValue: prevProducerName,
            newValue: producer.fullName,
          },
        ],
      });
      return structuredClone(mockDb.parcels[idx]);
    }

    return httpRequest<Parcel>(`/api/v1/admin/parcels/${parcelId}/producer`, {
      method: 'PATCH',
      body: JSON.stringify({ producerId }),
    });
  },
};
