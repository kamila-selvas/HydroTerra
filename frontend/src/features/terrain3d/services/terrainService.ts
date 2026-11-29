import { ENV_CONFIG } from '@/shared/services/apiClient';
import { mockDb } from '@/shared/services/mockDatabase';
import type {
  DemFileValidationResult,
  DemMeshDataset,
  TerrainServiceAdapter,
  TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
import { generateDeterministicTerrainForParcel } from '@/features/terrain3d/mocks/terrainMockGenerator';

const ALLOWED_DEM_EXTENSIONS: Record<string, string> = {
  tif: 'Raster GeoTIFF (.tif)',
  tiff: 'Raster GeoTIFF (.tiff)',
  asc: 'ESRI ASCII Grid (.asc)',
  dem: 'Modelo Digital de Elevación (.dem)',
  hgt: 'SRTM Height (.hgt)',
  geojson: 'GeoJSON geoespacial (.geojson)',
  json: 'JSON / GeoJSON (.json)',
};

const MAX_LOCAL_VALIDATION_BYTES = 150 * 1024 * 1024; // 150 MB

function getParcelOrThrow(parcelId: string) {
  const parcel = mockDb.parcels.find((p) => p.id === parcelId);
  if (!parcel) {
    throw new Error(`No se encontró la parcela "${parcelId}" para cargar el modelo DEM.`);
  }
  return parcel;
}

/**
 * Adaptador desacoplado de servicios topográficos (RF-02 y RF-05).
 * En modo demostración genera superficies determinísticas coherentes con cada parcela.
 * Cuando `ENV_CONFIG.useMocks === false`, delegará al contrato que acuerde el equipo backend.
 */
export const terrainService: TerrainServiceAdapter = {
  async getParcelDem(parcelId: string): Promise<DemMeshDataset> {
    if (!ENV_CONFIG.useMocks) {
      throw new Error(
        'Servicio DEM en backend pendiente de integración. Configura VITE_USE_MOCKS=true para operar en modo demostración.',
      );
    }
    const parcel = getParcelOrThrow(parcelId);
    const { dem } = generateDeterministicTerrainForParcel(parcel);
    return dem;
  },

  async getTopographicAnalysis(parcelId: string): Promise<TopographicAnalysisDataset> {
    if (!ENV_CONFIG.useMocks) {
      throw new Error(
        'Servicio de análisis topográfico (RF-05) en backend pendiente de integración. Configura VITE_USE_MOCKS=true para operar en modo demostración.',
      );
    }
    const parcel = getParcelOrThrow(parcelId);
    const { analysis } = generateDeterministicTerrainForParcel(parcel);
    return analysis;
  },

  async validateDemFileLocally(file: File): Promise<DemFileValidationResult> {
    const ext = file.name.includes('.') ? (file.name.split('.').pop()?.toLowerCase() ?? '') : '';
    const detectedFormatLabel = ALLOWED_DEM_EXTENSIONS[ext] ?? 'Formato no reconocido';
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!ALLOWED_DEM_EXTENSIONS[ext]) {
      errors.push(
        `Extensión ".${ext || '(sin extensión)'}" no admitida. Formatos aceptados para validación previa: .tif, .tiff, .asc, .dem, .hgt, .geojson o .json.`,
      );
    }

    if (file.size === 0) {
      errors.push('El archivo está vacío (0 bytes).');
    } else if (file.size > MAX_LOCAL_VALIDATION_BYTES) {
      errors.push('El archivo supera el límite de 150 MB permitido para validación previa en navegador.');
    }

    if (errors.length === 0) {
      warnings.push(
        'Solo se validó el formato, extensión y tamaño del archivo en el navegador. El archivo NO ha sido procesado ni reproyectado en servidor.',
      );
      warnings.push(
        'La extracción real de CRS, resolución espacial, dimensiones de grilla, valores NoData y generación de malla DEM corresponde al backend geoespacial pendiente de integración.',
      );
    }

    return {
      valid: errors.length === 0,
      fileName: file.name,
      fileSizeBytes: file.size,
      extension: ext ? `.${ext}` : '(ninguna)',
      detectedFormatLabel,
      processedByBackend: false,
      warnings,
      errors,
      validatedAt: new Date().toISOString(),
    };
  },
};
