import type { InfrastructureProject, RoadSegment } from '../types/gis';

export const SAMPLE_ROADS: RoadSegment[] = [
  {
    id: 'RD001',
    name: 'Spur Tank Road Corridor',
    coordinates: [
      [80.2402, 13.0715],
      [80.2458, 13.0734],
      [80.2512, 13.0721],
    ],
  },
  {
    id: 'RD002',
    name: 'Casa Major Road',
    coordinates: [
      [80.2478, 13.0752],
      [80.2495, 13.0706],
      [80.2535, 13.0678],
    ],
  },
  {
    id: 'RD003',
    name: 'Pantheon Road Link',
    coordinates: [
      [80.2542, 13.0712],
      [80.2588, 13.0738],
      [80.2624, 13.0704],
    ],
  },
];

export const SAMPLE_PROJECTS: InfrastructureProject[] = [
  {
    id: 'WAT001',
    name: 'Main Water Pipe Upgrade',
    department: 'Water Supply',
    status: 'In Progress',
    workType: 'Pipeline Repair',
    roadSegmentId: 'RD001',
    coordinates: [80.2458, 13.0734],
    bufferRadiusMeters: 60,
  },
  {
    id: 'ELE001',
    name: 'Underground Feeder Laying',
    department: 'Electricity',
    status: 'Planned',
    workType: 'Cable Laying',
    roadSegmentId: 'RD002',
    coordinates: [80.2484, 13.0726],
    bufferRadiusMeters: 50,
  },
  {
    id: 'DRN001',
    name: 'Stormwater Drain Expansion',
    department: 'Drainage',
    status: 'Completed',
    workType: 'Excavation',
    roadSegmentId: 'RD003',
    coordinates: [80.2588, 13.0738],
    bufferRadiusMeters: 50,
  },
];