export type UserRole =
  | 'admin'
  | 'agricultural_technician'
  | 'hydrological_analyst'
  | 'agricultural_producer'
  | 'consultation_user';

export type DataProvenance = 'measured' | 'estimated' | 'unknown';

export type SoilTexture = 'arenoso' | 'arcilloso' | 'limoso' | 'franco';

export type MapBaseLayerKey = 'satellite' | 'osm' | 'topo';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  status: 'active' | 'inactive';
  lastLogin: string;
  assignedParcelIds: string[];
}

export interface GeoPolygon {
  type: 'Polygon';
  /** Anillo externo en orden GeoJSON RFC 7946: [longitud, latitud] */
  coordinates: [number, number][][];
}

export interface ParcelAgronomy {
  soilType: string;
  soilTypeProvenance: DataProvenance;
  texture: SoilTexture;
  infiltrationRateMmHr: number;
  infiltrationProvenance: DataProvenance;
  permeability: string;
  currentCrop: string;
  vegetativeCoverPercent: number;
  surfaceConditions: ('suelo_desnudo' | 'vegetacion' | 'caminos' | 'otras')[];
  otherSurfaceCondition?: string;
  agriculturalPractices: string;
  notes?: string;
}

export interface Parcel {
  id: string;
  name: string;
  referenceCode: string;
  municipality: string;
  region: string;
  producerId: string;
  producerName: string;
  /** Superficie aproximada en hectáreas */
  areaHa: number;
  areaM2: number;
  elevationMsl: number;
  provenance: DataProvenance;
  provenanceNote: string;
  description: string;
  /** Centro aproximado [longitud, latitud] */
  center: [number, number];
  geometry: GeoPolygon;
  agronomy: ParcelAgronomy;
  hasSimulation: boolean;
  lastSimulationId?: string | null;
  updatedAt: string;
}

export interface ParcelHistoryChange {
  field: string;
  previousValue: string;
  newValue: string;
}

export interface ParcelHistoryEntry {
  id: string;
  parcelId: string;
  timestamp: string;
  authorName: string;
  authorRoleLabel: string;
  action: string;
  summary: string;
  changes: ParcelHistoryChange[];
}

export interface BackupRecord {
  id: string;
  filename: string;
  timestamp: string;
  sizeMb: number;
  checksum: string;
  triggerType: 'programado_demo' | 'manual_demo';
  statusLabel: string;
}

export interface SimulationAuditRecord {
  id: string;
  parcelId: string;
  parcelName: string;
  analystName: string;
  executedAt: string;
  method: 'SCS-CN' | 'Método Racional' | 'SCS-CN + Dirección de Flujo';
  rainfallMm: number;
  durationHours: number;
  /** Separado estrictamente de caudal pico */
  runoffVolumeM3: number | null;
  /** Separado estrictamente de volumen escurrido */
  peakDischargeM3s: number | null;
  computeDurationSec: number;
  provenance: DataProvenance;
}

export interface RoleDefinition {
  key: UserRole;
  label: string;
  shortLabel: string;
  initials: string;
  description: string;
  demoEmail: string;
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  admin: {
    key: 'admin',
    label: 'Administrador',
    shortLabel: 'Admin',
    initials: 'CM',
    description:
      'Gestión de usuarios, roles y permisos, supervisión global de parcelas, respaldos y auditoría de simulaciones.',
    demoEmail: 'carlos.mendoza@example.com',
  },
  agricultural_technician: {
    key: 'agricultural_technician',
    label: 'Técnico agrícola',
    shortLabel: 'Técnico',
    initials: 'LR',
    description:
      'Registro, delimitación e importación de parcelas 2D, características del suelo, cultivos y prácticas agrícolas.',
    demoEmail: 'laura.ramos@example.com',
  },
  hydrological_analyst: {
    key: 'hydrological_analyst',
    label: 'Analista hidrológico',
    shortLabel: 'Analista',
    initials: 'SA',
    description:
      'Consulta de terrenos y suelos, procesamiento topográfico 3D y ejecución de simulaciones hidrológicas.',
    demoEmail: 'sofia.alaminos@example.com',
  },
  agricultural_producer: {
    key: 'agricultural_producer',
    label: 'Productor agrícola',
    shortLabel: 'Productor',
    initials: 'MG',
    description:
      'Consulta territorial y de características exclusivamente sobre sus parcelas asignadas.',
    demoEmail: 'manuel.gomez@example.com',
  },
  consultation_user: {
    key: 'consultation_user',
    label: 'Usuario de consulta',
    shortLabel: 'Consulta',
    initials: 'AP',
    description: 'Visualización en modo lectura de la información previamente autorizada.',
    demoEmail: 'andrea.paz@example.com',
  },
};
