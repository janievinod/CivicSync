export type Department = 'Water Supply' | 'Electricity' | 'Drainage';
export type ProjectStatus = 'Planned' | 'In Progress' | 'Completed';
export type WorkType = 'Excavation' | 'Pipeline Repair' | 'Cable Laying' | 'Inspection';

export interface RoadSegment {
  id: string; // RD001, RD002, RD003
  name: string;
  coordinates: [number, number][]; // [lng, lat] in EPSG:4326
}

export interface InfrastructureProject {
  id: string; // WAT001, ELE001, DRN001
  name: string;
  department: Department;
  status: ProjectStatus;
  workType: WorkType;
  roadSegmentId: string;
  coordinates: [number, number]; // [lng, lat] in EPSG:4326
  bufferRadiusMeters: number;
}

export interface SpatialOverlapResult {
  pairId: string;
  projectIds: [string, string];
  roadSegmentIds: string[];
  distanceMeters: number;
  overlapType: 'DIRECT_OVERLAP' | 'PROXIMITY_BUFFER' | 'TOUCHING_BOUNDARY';
  sharedRoadSegment: boolean;
  geometryReference: {
    crs: 'EPSG:4326';
    midpoint: [number, number];
  };
}

export interface AnalyzeResponse {
  crs: 'EPSG:4326';
  proximityThresholdMeters: number;
  analyzedAt: string;
  overlaps: SpatialOverlapResult[];
}