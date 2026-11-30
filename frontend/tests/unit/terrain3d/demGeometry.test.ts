import { describe, expect, it } from 'vitest';
import { mockDb } from '@/shared/services/mockDatabase';
import { generateDeterministicTerrainForParcel } from '@/features/terrain3d/mocks/terrainMockGenerator';
import {
  computeWorldDimensions,
  inspectTerrainAtLonLat,
  isNoDataValue,
  lonLatToWorld,
  sampleDemElevationAtLonLat,
  worldToLonLat,
} from '@/features/terrain3d/utils/demGeometry';
import { terrainService } from '@/features/terrain3d/services/terrainService';

describe('terrain3d — DEM determinístico y correspondencia espacial 2D ↔ 3D', () => {
  it('genera mallas DEM determinísticas y coherentes con cada parcela real', () => {
    for (const parcel of mockDb.parcels) {
      const first = generateDeterministicTerrainForParcel(parcel);
      const second = generateDeterministicTerrainForParcel(parcel);

      expect(first.dem.metadata.parcelId).toBe(parcel.id);
      expect(first.dem.metadata.isDemoData).toBe(true);
      expect(first.dem.metadata.crs).toBe('EPSG:4326');
      expect(first.dem.metadata.noDataValue).toBe(-9999);
      expect(first.dem.elevationsM.length).toBe(
        first.dem.metadata.rows * first.dem.metadata.cols,
      );
      expect(first.dem.stats.maxElevationM).toBeGreaterThan(first.dem.stats.minElevationM);
      expect(first.dem.stats.noDataCellCount).toBeGreaterThan(0);
      expect(first.dem.elevationsM).toEqual(second.dem.elevationsM);

      // Coherencia RF-05: distribución de pendientes, rutas, vectores y convergencia
      const slopeTotal = first.analysis.slopeDistribution.reduce(
        (acc, c) => acc + c.areaSharePct,
        0,
      );
      expect(slopeTotal).toBeGreaterThan(99);
      expect(slopeTotal).toBeLessThanOrEqual(100.5);
      expect(first.analysis.runoffRoutes.length).toBeGreaterThanOrEqual(2);
      expect(first.analysis.flowVectors.length).toBeGreaterThan(0);
      expect(first.analysis.convergenceZones.length).toBeGreaterThan(0);
      expect(first.analysis.depressions.length).toBeGreaterThan(0);
      expect(first.analysis.contourLines.features.length).toBeGreaterThan(0);
    }
  });

  it('mantiene correspondencia exacta bidireccional entre coordenadas geográficas 2D y mundo 3D', () => {
    const parcel = mockDb.parcels[0];
    const { dem } = generateDeterministicTerrainForParcel(parcel);
    const [lon, lat] = parcel.center;

    const dims = computeWorldDimensions(dem.metadata.bounds);
    expect(dims.worldWidth).toBeGreaterThan(0);
    expect(dims.worldDepth).toBeGreaterThan(0);

    const [wx, wy, wz] = lonLatToWorld(lon, lat, dem, 2.0);
    expect(Number.isFinite(wy)).toBe(true);

    const back = worldToLonLat(wx, wz, dem);
    expect(back.lon).toBeCloseTo(lon, 5);
    expect(back.lat).toBeCloseTo(lat, 5);

    const elev = sampleDemElevationAtLonLat(dem, lon, lat);
    expect(elev).toBeGreaterThanOrEqual(dem.stats.minElevationM);
    expect(elev).toBeLessThanOrEqual(dem.stats.maxElevationM);

    const inspected = inspectTerrainAtLonLat(dem, lon, lat, '3d');
    expect(inspected.insideParcel).toBe(true);
    expect(inspected.slopePct).toBeGreaterThanOrEqual(0);
  });

  it('identifica correctamente valores sentinela NoData', () => {
    expect(isNoDataValue(-9999, -9999)).toBe(true);
    expect(isNoDataValue(562.4, -9999)).toBe(false);
    expect(isNoDataValue(Number.NaN, -9999)).toBe(true);
  });

  it('valida archivos DEM localmente sin simular procesamiento backend ni inventar metadatos', async () => {
    const validFile = new File(['demo-content'], 'parcela_villaflores.tif', {
      type: 'image/tiff',
    });
    const ok = await terrainService.validateDemFileLocally(validFile);
    expect(ok.valid).toBe(true);
    expect(ok.processedByBackend).toBe(false);
    expect(ok.fileName).toBe('parcela_villaflores.tif');
    expect(ok.fileSizeBytes).toBe(validFile.size);
    expect(ok.warnings.some((w) => w.includes('NO ha sido procesado'))).toBe(true);

    const invalidFile = new File(['bad'], 'documento.pdf', { type: 'application/pdf' });
    const bad = await terrainService.validateDemFileLocally(invalidFile);
    expect(bad.valid).toBe(false);
    expect(bad.processedByBackend).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);
  });
});
