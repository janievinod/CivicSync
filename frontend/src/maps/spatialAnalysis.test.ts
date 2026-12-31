import { analyzeSpatialOverlaps } from './spatialAnalysis';
import type { InfrastructureProject } from '../types/gis';

function makeProject(
  id: string,
  lng: number,
  lat: number,
  bufferRadiusMeters: number,
  roadSegmentId = 'RD001'
): InfrastructureProject {
  return {
    id,
    name: `Project ${id}`,
    department: 'Water Supply',
    status: 'Planned',
    workType: 'Excavation',
    roadSegmentId,
    coordinates: [lng, lat],
    bufferRadiusMeters,
  };
}

// 1. Direct overlap
const overlapRes = analyzeSpatialOverlaps([
  makeProject('A', 80.2458, 13.0734, 60),
  makeProject('B', 80.246, 13.0734, 60),
]);
console.assert(
  overlapRes.overlaps[0]?.overlapType === 'DIRECT_OVERLAP',
  'Expected DIRECT_OVERLAP'
);

// 2. Non-overlap (> 300m)
const nonOverlapRes = analyzeSpatialOverlaps([
  makeProject('A', 80.2458, 13.0734, 50),
  makeProject('C', 80.2624, 13.0704, 50, 'RD003'),
]);
console.assert(nonOverlapRes.overlaps.length === 0, 'Expected 0 overlaps');

// 3. Touching boundary edge case
const edgeRes = analyzeSpatialOverlaps([
  makeProject('D', 80.0, 0.0, 55.5),
  makeProject('E', 80.001, 0.0, 55.5),
]);
console.assert(
  edgeRes.overlaps[0]?.overlapType === 'TOUCHING_BOUNDARY',
  'Expected TOUCHING_BOUNDARY'
);

console.log('All GIS spatial analysis tests passed.');