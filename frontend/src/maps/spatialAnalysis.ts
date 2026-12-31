import type {
  AnalyzeResponse,
  InfrastructureProject,
  SpatialOverlapResult,
} from '../types/gis';

export const SPATIAL_ASSUMPTIONS = {
  crs: 'EPSG:4326' as const,
  distanceUnit: 'meters',
  defaultProximityThresholdMeters: 300,
  boundaryToleranceMeters: 1,
};

const EARTH_RADIUS_METERS = 6371000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceMeters(
  a: [number, number],
  b: [number, number]
): number {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * sinLng * sinLng;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

export function analyzeSpatialOverlaps(
  projects: InfrastructureProject[],
  proximityThresholdMeters: number = SPATIAL_ASSUMPTIONS.defaultProximityThresholdMeters
): AnalyzeResponse {
  const overlaps: SpatialOverlapResult[] = [];

  for (let i = 0; i < projects.length; i++) {
    for (let j = i + 1; j < projects.length; j++) {
      const p1 = projects[i];
      const p2 = projects[j];

      const distanceMeters =
        Math.round(haversineDistanceMeters(p1.coordinates, p2.coordinates) * 100) /
        100;
      const combinedBuffer = p1.bufferRadiusMeters + p2.bufferRadiusMeters;
      const sharedRoadSegment = p1.roadSegmentId === p2.roadSegmentId;

      let overlapType: SpatialOverlapResult['overlapType'] | null = null;

      if (distanceMeters < combinedBuffer - SPATIAL_ASSUMPTIONS.boundaryToleranceMeters) {
        overlapType = 'DIRECT_OVERLAP';
      } else if (
        Math.abs(distanceMeters - combinedBuffer) <=
        SPATIAL_ASSUMPTIONS.boundaryToleranceMeters
      ) {
        overlapType = 'TOUCHING_BOUNDARY';
      } else if (distanceMeters <= proximityThresholdMeters) {
        overlapType = 'PROXIMITY_BUFFER';
      }

      if (overlapType) {
        overlaps.push({
          pairId: `${p1.id}__${p2.id}`,
          projectIds: [p1.id, p2.id],
          roadSegmentIds: Array.from(new Set([p1.roadSegmentId, p2.roadSegmentId])),
          distanceMeters,
          overlapType,
          sharedRoadSegment,
          geometryReference: {
            crs: 'EPSG:4326',
            midpoint: [
              (p1.coordinates[0] + p2.coordinates[0]) / 2,
              (p1.coordinates[1] + p2.coordinates[1]) / 2,
            ],
          },
        });
      }
    }
  }

  return {
    crs: SPATIAL_ASSUMPTIONS.crs,
    proximityThresholdMeters,
    analyzedAt: new Date().toISOString(),
    overlaps,
  };
}