import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type {
  DemMeshDataset,
  InspectedTerrainPoint,
  TerrainSurfaceMode,
} from '@/features/terrain3d/types/terrain.types';
import {
  getAccumulationColor,
  getAspectColor,
  getElevationColor,
  getSlopeColor,
} from '@/features/terrain3d/utils/colorRamps';
import {
  computeWorldDimensions,
  elevationToWorldY,
  inspectTerrainAtLonLat,
  isNoDataValue,
  worldToLonLat,
} from '@/features/terrain3d/utils/demGeometry';

interface TerrainMesh3DProps {
  dem: DemMeshDataset;
  surfaceMode: TerrainSurfaceMode;
  surfaceOpacity: number;
  verticalExaggeration: number;
  onInspectPoint: (point: InspectedTerrainPoint) => void;
}

/**
 * Malla DEM optimizada:
 * - Crea la topología (BufferGeometry + índices + pedestal) una sola vez por parcela/DEM.
 * - Actualiza alturas Y in-place al cambiar exageración vertical (cero reasignaciones de GPU).
 * - Actualiza colores de vértice in-place al cambiar modo temático (cero reconstrucción de malla).
 * - Libera explícitamente geometrías al desmontar o cambiar de parcela.
 */
export function TerrainMesh3D({
  dem,
  surfaceMode,
  surfaceOpacity,
  verticalExaggeration,
  onInspectPoint,
}: TerrainMesh3DProps) {
  const meshGeoRef = useRef<THREE.BufferGeometry | null>(null);

  // 1. Geometría estructural y pedestal: solo se reconstruye cuando cambia el DEM/parcela
  const { geometry, pedestalGeometry } = useMemo(() => {
    const { rows, cols, bounds, noDataValue } = dem.metadata;
    const dims = computeWorldDimensions(bounds);
    const vertexCount = rows * cols;

    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);

    for (let r = 0; r < rows; r++) {
      const v = rows > 1 ? r / (rows - 1) : 0.5;
      const z = (v - 0.5) * dims.worldDepth;
      for (let c = 0; c < cols; c++) {
        const u = cols > 1 ? c / (cols - 1) : 0.5;
        const x = (u - 0.5) * dims.worldWidth;
        const idx = r * cols + c;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = 0;
        positions[idx * 3 + 2] = z;
      }
    }

    const indices: number[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = r * cols + (c + 1);
        const d = (r + 1) * cols + c;
        const e = (r + 1) * cols + (c + 1);

        const aNo = isNoDataValue(dem.elevationsM[a], noDataValue);
        const bNo = isNoDataValue(dem.elevationsM[b], noDataValue);
        const dNo = isNoDataValue(dem.elevationsM[d], noDataValue);
        const eNo = isNoDataValue(dem.elevationsM[e], noDataValue);

        if (!aNo && !dNo && !bNo) {
          indices.push(a, d, b);
        }
        if (!bNo && !dNo && !eNo) {
          indices.push(b, d, e);
        }
      }
    }

    const meshGeo = new THREE.BufferGeometry();
    meshGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    meshGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    meshGeo.setIndex(indices);

    const boxGeo = new THREE.BoxGeometry(dims.worldWidth, 0.36, dims.worldDepth);
    boxGeo.translate(0, -0.22, 0);

    return { geometry: meshGeo, pedestalGeometry: boxGeo };
  }, [dem]);

  meshGeoRef.current = geometry;

  // 2. Actualización in-place de alturas Y y normales al cambiar exageración vertical
  useEffect(() => {
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!posAttr) return;
    const { rows, cols, noDataValue } = dem.metadata;
    const arr = posAttr.array as Float32Array;
    const total = rows * cols;

    for (let idx = 0; idx < total; idx++) {
      const rawElev = dem.elevationsM[idx];
      const safeElev = isNoDataValue(rawElev, noDataValue) ? dem.stats.minElevationM : rawElev;
      arr[idx * 3 + 1] = elevationToWorldY(safeElev, dem, verticalExaggeration);
    }

    posAttr.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [geometry, dem, verticalExaggeration]);

  // 3. Actualización in-place de colores temáticos (Elevación / Pendiente / Aspecto / Acumulación)
  useEffect(() => {
    const colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (!colorAttr) return;
    const { rows, cols, noDataValue } = dem.metadata;
    const arr = colorAttr.array as Float32Array;
    const elevSpan = Math.max(0.001, dem.stats.maxElevationM - dem.stats.minElevationM);
    const total = rows * cols;

    for (let idx = 0; idx < total; idx++) {
      const rawElev = dem.elevationsM[idx];
      const safeElev = isNoDataValue(rawElev, noDataValue) ? dem.stats.minElevationM : rawElev;

      let rgb = getElevationColor((safeElev - dem.stats.minElevationM) / elevSpan);
      if (surfaceMode === 'slope') {
        rgb = getSlopeColor(dem.slopesPct[idx] ?? 0);
      } else if (surfaceMode === 'aspect') {
        rgb = getAspectColor(dem.aspectsDeg[idx] ?? 0);
      } else if (surfaceMode === 'accumulation') {
        rgb = getAccumulationColor(dem.flowAccumulationNorm[idx] ?? 0);
      }

      const inside = dem.insideParcelMask[idx];
      const tone = inside ? 1.0 : 0.84;
      const desatMix = inside ? 0 : 0.18;
      const gray = rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11;

      arr[idx * 3] = (rgb.r * (1 - desatMix) + gray * desatMix) * tone;
      arr[idx * 3 + 1] = (rgb.g * (1 - desatMix) + gray * desatMix) * tone;
      arr[idx * 3 + 2] = (rgb.b * (1 - desatMix) + gray * desatMix) * tone;
    }

    colorAttr.needsUpdate = true;
  }, [geometry, dem, surfaceMode]);

  // 4. Liberación determinística de memoria GPU al cambiar parcela o desmontar
  useEffect(() => {
    return () => {
      geometry.dispose();
      pedestalGeometry.dispose();
    };
  }, [geometry, pedestalGeometry]);

  function handlePointerClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    const { lon, lat } = worldToLonLat(event.point.x, event.point.z, dem);
    const inspected = inspectTerrainAtLonLat(dem, lon, lat, '3d');
    onInspectPoint(inspected);
  }

  return (
    <group name="terrain-dem-group">
      {/* Pedestal cartográfico inferior */}
      <mesh geometry={pedestalGeometry}>
        <meshStandardMaterial color="#CBD5E1" roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Malla DEM interactiva */}
      <mesh name="terrain-dem-mesh" geometry={geometry} onClick={handlePointerClick}>
        <meshStandardMaterial
          vertexColors
          roughness={0.78}
          metalness={0.04}
          side={THREE.DoubleSide}
          transparent={surfaceOpacity < 0.99}
          opacity={surfaceOpacity}
        />
      </mesh>
    </group>
  );
}
