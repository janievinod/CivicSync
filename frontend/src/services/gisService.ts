import { SAMPLE_PROJECTS, SAMPLE_ROADS } from '../maps/sampleData';
import { analyzeSpatialOverlaps } from '../maps/spatialAnalysis';
import type {
  AnalyzeResponse,
  InfrastructureProject,
  RoadSegment,
} from '../types/gis';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export async function fetchGisData(): Promise<{
  projects: InfrastructureProject[];
  roads: RoadSegment[];
  source: 'api' | 'sample';
}> {
  if (!API_BASE) {
    return { projects: SAMPLE_PROJECTS, roads: SAMPLE_ROADS, source: 'sample' };
  }

  try {
    const res = await fetch(`${API_BASE}/gis/projects`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return {
      projects: data.projects ?? SAMPLE_PROJECTS,
      roads: data.roads ?? SAMPLE_ROADS,
      source: 'api',
    };
  } catch {
    return { projects: SAMPLE_PROJECTS, roads: SAMPLE_ROADS, source: 'sample' };
  }
}

export async function runSpatialAnalysis(
  projects: InfrastructureProject[],
  proximityThresholdMeters = 300
): Promise<AnalyzeResponse> {
  if (!API_BASE) {
    return analyzeSpatialOverlaps(projects, proximityThresholdMeters);
  }

  try {
    const res = await fetch(`${API_BASE}/gis/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projects, proximityThresholdMeters }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as AnalyzeResponse;
  } catch {
    return analyzeSpatialOverlaps(projects, proximityThresholdMeters);
  }
}