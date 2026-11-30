import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type { Parcel } from '@/shared/types/domain.types';
import type {
  DemMeshDataset,
  HydrologyOverlayLayer,
  InspectedTerrainPoint,
  TerrainLayerVisibilityState,
  TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
import { lonLatToWorld } from '@/features/terrain3d/utils/demGeometry';

interface TerrainFlowOverlays3DProps {
  parcel: Parcel;
  dem: DemMeshDataset;
  analysis: TopographicAnalysisDataset;
  layers: TerrainLayerVisibilityState;
  verticalExaggeration: number;
  selectedRouteId: string | null;
  inspectedPoint: InspectedTerrainPoint | null;
  externalOverlays?: HydrologyOverlayLayer[];
  onSelectRoute: (routeId: string) => void;
}

function buildLineSegmentsGeometry(pairs: Array<[number, number, number]>): THREE.BufferGeometry {
  const arr = new Float32Array(pairs.length * 3);
  for (let i = 0; i < pairs.length; i++) {
    arr[i * 3] = pairs[i][0];
    arr[i * 3 + 1] = pairs[i][1];
    arr[i * 3 + 2] = pairs[i][2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function TerrainFlowOverlays3D({
  parcel,
  dem,
  analysis,
  layers,
  verticalExaggeration,
  selectedRouteId,
  inspectedPoint,
  externalOverlays = [],
  onSelectRoute,
}: TerrainFlowOverlays3DProps) {
  // Geometrías compartidas de marcadores para minimizar buffers GPU y garantizar liberación
  const sharedMarkerGeos = useMemo(() => {
    return {
      octa: new THREE.OctahedronGeometry(0.16, 0),
      ring: new THREE.RingGeometry(0.12, 0.26, 20),
      convSphere: new THREE.SphereGeometry(0.15, 14, 14),
      extSphere: new THREE.SphereGeometry(0.14, 12, 12),
      pinStem: new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10),
      pinHead: new THREE.SphereGeometry(0.14, 14, 14),
    };
  }, []);

  useEffect(() => {
    return () => {
      sharedMarkerGeos.octa.dispose();
      sharedMarkerGeos.ring.dispose();
      sharedMarkerGeos.convSphere.dispose();
      sharedMarkerGeos.extSphere.dispose();
      sharedMarkerGeos.pinStem.dispose();
      sharedMarkerGeos.pinHead.dispose();
    };
  }, [sharedMarkerGeos]);
  // Contorno del polígono de la parcela proyectado sobre el relieve 3D
  const parcelBoundaryPoints = useMemo(() => {
    const ring = parcel.geometry.coordinates[0] ?? [];
    return ring.map(([lon, lat]) =>
      lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.055),
    );
  }, [parcel, dem, verticalExaggeration]);

  // Curvas de nivel en un único BufferGeometry (1 draw call para alto rendimiento)
  const { majorContourGeo, minorContourGeo } = useMemo(() => {
    const majorPairs: Array<[number, number, number]> = [];
    const minorPairs: Array<[number, number, number]> = [];

    for (const feature of analysis.contourLines.features) {
      const coords = feature.geometry.coordinates;
      const target = feature.properties.isMajor ? majorPairs : minorPairs;
      for (let i = 0; i < coords.length - 1; i++) {
        const [lon1, lat1] = coords[i];
        const [lon2, lat2] = coords[i + 1];
        target.push(lonLatToWorld(lon1, lat1, dem, verticalExaggeration, 0.032));
        target.push(lonLatToWorld(lon2, lat2, dem, verticalExaggeration, 0.032));
      }
    }

    return {
      majorContourGeo: buildLineSegmentsGeometry(majorPairs),
      minorContourGeo: buildLineSegmentsGeometry(minorPairs),
    };
  }, [analysis.contourLines, dem, verticalExaggeration]);

  // Vectores de dirección de flujo (D8) en un solo BufferGeometry (tallo + punta de flecha)
  const flowVectorsGeo = useMemo(() => {
    const pairs: Array<[number, number, number]> = [];
    for (const vec of analysis.flowVectors) {
      const [lon, lat] = vec.position;
      const start = lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.085);
      const rad = (vec.directionDeg * Math.PI) / 180;
      const len = 0.28 + vec.magnitude * 0.24;
      // En mundo 3D: +X es Este (sin azimut), -Z es Norte (-cos azimut)
      const dx = Math.sin(rad) * len;
      const dz = -Math.cos(rad) * len;

      const tipX = start[0] + dx;
      const tipZ = start[2] + dz;
      const end: [number, number, number] = [tipX, start[1], tipZ];

      pairs.push(start, end);

      // Punta de flecha (dos aletas)
      const wingLen = len * 0.36;
      const leftAngle = rad + Math.PI * 0.78;
      const rightAngle = rad - Math.PI * 0.78;
      pairs.push(end, [tipX + Math.sin(leftAngle) * wingLen, start[1], tipZ - Math.cos(leftAngle) * wingLen]);
      pairs.push(end, [
        tipX + Math.sin(rightAngle) * wingLen,
        start[1],
        tipZ - Math.cos(rightAngle) * wingLen,
      ]);
    }
    return buildLineSegmentsGeometry(pairs);
  }, [analysis.flowVectors, dem, verticalExaggeration]);

  useEffect(() => {
    return () => {
      majorContourGeo.dispose();
      minorContourGeo.dispose();
      flowVectorsGeo.dispose();
    };
  }, [majorContourGeo, minorContourGeo, flowVectorsGeo]);

  // Rutas principales y secundarias de escurrimiento
  const projectedRoutes = useMemo(() => {
    return analysis.runoffRoutes.map((route) => ({
      route,
      points: route.geometry.coordinates.map(([lon, lat]) =>
        lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.075),
      ),
    }));
  }, [analysis.runoffRoutes, dem, verticalExaggeration]);

  // Zonas altas y bajas
  const projectedReliefZones = useMemo(() => {
    const combined = [...analysis.highZones, ...analysis.lowZones];
    return combined.map((zone) => {
      const ring = zone.polygon.coordinates[0] ?? [];
      return {
        zone,
        center: lonLatToWorld(zone.center[0], zone.center[1], dem, verticalExaggeration, 0.09),
        ringPoints: ring.map(([lon, lat]) =>
          lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.06),
        ),
      };
    });
  }, [analysis.highZones, analysis.lowZones, dem, verticalExaggeration]);

  // Depresiones locales
  const projectedDepressions = useMemo(() => {
    return analysis.depressions.map((dep) => {
      const ring = dep.polygon.coordinates[0] ?? [];
      return {
        dep,
        center: lonLatToWorld(dep.center[0], dep.center[1], dem, verticalExaggeration, 0.08),
        ringPoints: ring.map(([lon, lat]) =>
          lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.065),
        ),
      };
    });
  }, [analysis.depressions, dem, verticalExaggeration]);

  // Zonas de convergencia hídrica
  const projectedConvergence = useMemo(() => {
    return analysis.convergenceZones.map((zone) => {
      const ring = zone.polygon.coordinates[0] ?? [];
      return {
        zone,
        center: lonLatToWorld(zone.center[0], zone.center[1], dem, verticalExaggeration, 0.1),
        ringPoints: ring.map(([lon, lat]) =>
          lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.07),
        ),
      };
    });
  }, [analysis.convergenceZones, dem, verticalExaggeration]);

  // Punto inspeccionado
  const inspectedWorld = useMemo(() => {
    if (!inspectedPoint) return null;
    return lonLatToWorld(inspectedPoint.lon, inspectedPoint.lat, dem, verticalExaggeration, 0.04);
  }, [inspectedPoint, dem, verticalExaggeration]);

  // Capas externas inyectadas desde features/hydrology/ (RF-02.10)
  const projectedExternalLayers = useMemo(() => {
    return externalOverlays
      .filter((layer) => layer.visible && layer.parcelId === parcel.id)
      .map((layer) => {
        const yOff = 0.09 + (layer.zOffsetMeters ?? 0) * 0.02;
        const lines: Array<Array<[number, number, number]>> = [];
        const points: Array<[number, number, number]> = [];

        for (const feature of layer.geojson.features) {
          if (feature.geometry.type === 'LineString') {
            lines.push(
              feature.geometry.coordinates.map(([lon, lat]) =>
                lonLatToWorld(lon, lat, dem, verticalExaggeration, yOff),
              ),
            );
          } else if (feature.geometry.type === 'Polygon') {
            const ring = feature.geometry.coordinates[0] ?? [];
            if (ring.length >= 2) {
              lines.push(
                ring.map(([lon, lat]) => lonLatToWorld(lon, lat, dem, verticalExaggeration, yOff)),
              );
            }
          } else if (feature.geometry.type === 'Point') {
            const [lon, lat] = feature.geometry.coordinates;
            points.push(lonLatToWorld(lon, lat, dem, verticalExaggeration, yOff + 0.06));
          }
        }
        return { layer, lines, points };
      });
  }, [externalOverlays, parcel.id, dem, verticalExaggeration]);

  return (
    <group name="terrain-overlays-group">
      {/* Límite de parcela agrícola */}
      {parcelBoundaryPoints.length >= 2 && (
        <Line points={parcelBoundaryPoints} color="#14532D" lineWidth={2.4} />
      )}

      {/* Curvas de nivel */}
      {layers.contours.visible && (
        <group name="contours-layer">
          <lineSegments geometry={minorContourGeo}>
            <lineBasicMaterial
              color="#334155"
              transparent
              opacity={layers.contours.opacity * 0.42}
            />
          </lineSegments>
          <lineSegments geometry={majorContourGeo}>
            <lineBasicMaterial
              color="#1E293B"
              transparent
              opacity={layers.contours.opacity * 0.78}
            />
          </lineSegments>
        </group>
      )}

      {/* Vectores de dirección de flujo (D8) */}
      {layers.flowVectors.visible && (
        <lineSegments name="flow-vectors-layer" geometry={flowVectorsGeo}>
          <lineBasicMaterial
            color="#0369A1"
            transparent
            opacity={layers.flowVectors.opacity}
          />
        </lineSegments>
      )}

      {/* Rutas principales y secundarias de escurrimiento */}
      {layers.runoffRoutes.visible &&
        projectedRoutes.map(({ route, points }) => {
          const isSelected = route.id === selectedRouteId;
          const isPrimary = route.order === 'primary';
          const color = isSelected ? '#0EA5E9' : isPrimary ? '#0369A1' : '#38BDF8';
          return (
            <Line
              key={route.id}
              points={points}
              color={color}
              lineWidth={isSelected ? 4.2 : isPrimary ? 3.2 : 2.1}
              transparent
              opacity={layers.runoffRoutes.opacity}
              onClick={(e) => {
                e.stopPropagation();
                onSelectRoute(route.id);
              }}
            />
          );
        })}

      {/* Zonas altas y bajas */}
      {layers.reliefZones.visible &&
        projectedReliefZones.map(({ zone, center, ringPoints }) => {
          const color = zone.kind === 'high' ? '#92400E' : '#0F766E';
          return (
            <group key={zone.id}>
              {ringPoints.length >= 2 && (
                <Line
                  points={ringPoints}
                  color={color}
                  lineWidth={2.2}
                  transparent
                  opacity={layers.reliefZones.opacity}
                />
              )}
              <mesh
                geometry={sharedMarkerGeos.octa}
                position={[center[0], center[1] + 0.16, center[2]]}
              >
                <meshStandardMaterial
                  color={color}
                  transparent
                  opacity={layers.reliefZones.opacity}
                />
              </mesh>
            </group>
          );
        })}

      {/* Depresiones locales */}
      {layers.depressions.visible &&
        projectedDepressions.map(({ dep, center, ringPoints }) => (
          <group key={dep.id}>
            {ringPoints.length >= 2 && (
              <Line
                points={ringPoints}
                color="#6D28D9"
                lineWidth={2.4}
                transparent
                opacity={layers.depressions.opacity}
              />
            )}
            <mesh
              geometry={sharedMarkerGeos.ring}
              position={[center[0], center[1] + 0.05, center[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <meshBasicMaterial
                color="#7C3AED"
                side={THREE.DoubleSide}
                transparent
                opacity={layers.depressions.opacity * 0.72}
              />
            </mesh>
          </group>
        ))}

      {/* Zonas de convergencia hídrica */}
      {layers.convergenceZones.visible &&
        projectedConvergence.map(({ zone, center, ringPoints }) => (
          <group key={zone.id}>
            {ringPoints.length >= 2 && (
              <Line
                points={ringPoints}
                color="#0C4A6E"
                lineWidth={2.6}
                transparent
                opacity={layers.convergenceZones.opacity}
              />
            )}
            <mesh
              geometry={sharedMarkerGeos.convSphere}
              position={[center[0], center[1] + 0.18, center[2]]}
            >
              <meshStandardMaterial
                color="#0369A1"
                emissive="#0284C7"
                emissiveIntensity={0.25}
                transparent
                opacity={layers.convergenceZones.opacity}
              />
            </mesh>
          </group>
        ))}

      {/* Marcador de punto inspeccionado */}
      {inspectedWorld && (
        <group position={inspectedWorld} name="inspected-point-marker">
          <mesh geometry={sharedMarkerGeos.pinStem} position={[0, 0.25, 0]}>
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh geometry={sharedMarkerGeos.pinHead} position={[0, 0.52, 0]}>
            <meshStandardMaterial color="#0369A1" emissive="#0369A1" emissiveIntensity={0.3} />
          </mesh>
        </group>
      )}

      {/* Puerto extensible RF-02.10 para capas externas de features/hydrology/ */}
      {projectedExternalLayers.map(({ layer, lines, points }) => (
        <group key={layer.id} name={`external-hydrology-layer-${layer.id}`}>
          {lines.map((pts, idx) => (
            <Line
              key={`${layer.id}-line-${idx}`}
              points={pts}
              color={layer.color}
              lineWidth={2.8}
              transparent
              opacity={layer.opacity}
            />
          ))}
          {points.map((pos, idx) => (
            <mesh
              key={`${layer.id}-pt-${idx}`}
              geometry={sharedMarkerGeos.extSphere}
              position={pos}
            >
              <meshStandardMaterial
                color={layer.color}
                transparent
                opacity={layer.opacity}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
