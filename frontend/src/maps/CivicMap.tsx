import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  NavigationControl,
  Marker,
  Popup
} from 'maplibre-gl';
import { runSpatialAnalysis } from '../services/gisService';
import type {
  AnalyzeResponse,
  Department,
  InfrastructureProject,
  ProjectStatus,
  WorkType
} from '../types/gis';

const roads = [
  {
    id: 'RD001',
    name: 'Sample Road A',
    type: 'Main Road',
    coordinates: [
      [80.2480, 13.0600],
      [80.2550, 13.0640],
      [80.2630, 13.0680]
    ] as [number, number][]
  },
  {
    id: 'RD002',
    name: 'Sample Road B',
    type: 'Secondary Road',
    coordinates: [
      [80.2520, 13.0550],
      [80.2580, 13.0620],
      [80.2650, 13.0700]
    ] as [number, number][]
  },
  {
    id: 'RD003',
    name: 'Sample Road C',
    type: 'Local Road',
    coordinates: [
      [80.2420, 13.0670],
      [80.2530, 13.0710],
      [80.2640, 13.0750]
    ] as [number, number][]
  }
];

const projects: (InfrastructureProject & { color: string; symbol: string })[] = [
  {
    id: 'WAT001',
    name: 'Underground Pipeline Installation',
    department: 'Water Supply',
    workType: 'Pipeline Repair',
    status: 'Planned',
    roadSegmentId: 'RD001',
    coordinates: [80.2500, 13.0660],
    bufferRadiusMeters: 60,
    color: '#2999D6',
    symbol: 'W'
  },
  {
    id: 'ELE001',
    name: 'Underground Cable Maintenance',
    department: 'Electricity',
    workType: 'Cable Laying',
    status: 'In Progress',
    roadSegmentId: 'RD002',
    coordinates: [80.2610, 13.0610],
    bufferRadiusMeters: 50,
    color: '#D69B20',
    symbol: 'E'
  },
  {
    id: 'DRN001',
    name: 'Stormwater Drain Construction',
    department: 'Drainage',
    workType: 'Excavation',
    status: 'Planned',
    roadSegmentId: 'RD003',
    coordinates: [80.2460, 13.0730],
    bufferRadiusMeters: 50,
    color: '#26966B',
    symbol: 'D'
  }
];

const departments: Department[] = ['Water Supply', 'Electricity', 'Drainage'];
const statuses: ProjectStatus[] = ['Planned', 'In Progress', 'Completed'];
const workTypes: WorkType[] = [
  'Excavation',
  'Pipeline Repair',
  'Cable Laying',
  'Inspection'
];

function createPopup(title: string, details: [string, string][]) {
  const container = document.createElement('div');

  const heading = document.createElement('strong');
  heading.textContent = title;
  heading.style.fontSize = '15px';
  container.appendChild(heading);

  details.forEach(([label, value]) => {
    const line = document.createElement('p');
    line.style.margin = '7px 0 0';
    line.style.fontSize = '12px';
    line.textContent = `${label}: ${value}`;
    container.appendChild(line);
  });

  return container;
}

function CivicMap() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const projectMarkers = useRef(new Map<string, Marker>());

  const [selectedDepartments, setSelectedDepartments] =
    useState<Department[]>(departments);
  const [selectedStatuses, setSelectedStatuses] =
    useState<ProjectStatus[]>(statuses);
  const [selectedWorkTypes, setSelectedWorkTypes] =
    useState<WorkType[]>(workTypes);
  const [selectedRoadId, setSelectedRoadId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);

  const toggleDepartment = (department: Department) => {
    setSelectedDepartments((previous) =>
      previous.includes(department)
        ? previous.filter((item) => item !== department)
        : [...previous, department]
    );
  };

  const toggleStatus = (status: ProjectStatus) => {
    setSelectedStatuses((previous) =>
      previous.includes(status)
        ? previous.filter((item) => item !== status)
        : [...previous, status]
    );
  };

  const toggleWorkType = (workType: WorkType) => {
    setSelectedWorkTypes((previous) =>
      previous.includes(workType)
        ? previous.filter((item) => item !== workType)
        : [...previous, workType]
    );
  };

  const resetFilters = () => {
    setSelectedDepartments(departments);
    setSelectedStatuses(statuses);
    setSelectedWorkTypes(workTypes);
    setSelectedRoadId(null);
  };

  const visibleProjects = useMemo(
    () =>
      projects.filter(
        (project) =>
          selectedDepartments.includes(project.department) &&
          selectedStatuses.includes(project.status) &&
          selectedWorkTypes.includes(project.workType)
      ),
    [selectedDepartments, selectedStatuses, selectedWorkTypes]
  );

  const selectedRoadProjects = useMemo(
    () =>
      selectedRoadId
        ? visibleProjects.filter((p) => p.roadSegmentId === selectedRoadId)
        : [],
    [visibleProjects, selectedRoadId]
  );

  // Create the map and its markers only once.
  useEffect(() => {
    if (!mapContainer.current) return;

    const markersMap = projectMarkers.current;

    const map = new MapLibreMap({
      container: mapContainer.current,
      center: [80.2535, 13.0650],
      zoom: 14,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors'
          }
        },
        layers: [
          {
            id: 'osm-layer',
            type: 'raster',
            source: 'osm'
          }
        ]
      }
    });

    mapRef.current = map;
    map.addControl(new NavigationControl(), 'top-right');

    map.on('load', () => {
      const roadGeoJSON = {
        type: 'FeatureCollection' as const,
        features: roads.map((road) => ({
          type: 'Feature' as const,
          properties: {
            roadId: road.id,
            name: road.name,
            roadType: road.type
          },
          geometry: {
            type: 'LineString' as const,
            coordinates: road.coordinates
          }
        }))
      };

      map.addSource('civic-roads', {
        type: 'geojson',
        data: roadGeoJSON
      });

      map.addLayer({
        id: 'civic-road-lines',
        type: 'line',
        source: 'civic-roads',
        paint: {
          'line-color': '#ff5a1f',
          'line-width': 7,
          'line-opacity': 0.95
        }
      });

      map.on('click', 'civic-road-lines', (e) => {
        const id = e.features?.[0]?.properties?.roadId as string | undefined;
        if (id) setSelectedRoadId(id);
      });

      roads.forEach((road, index) => {
        const element = document.createElement('div');
        element.style.cssText = `
          width: 32px;
          height: 32px;
          background: #176b5b;
          color: white;
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          cursor: pointer;
          box-shadow: 0 2px 6px #0004;
        `;
        element.textContent = String(index + 1);
        element.onclick = () => setSelectedRoadId(road.id);

        new Marker({ element })
          .setLngLat(road.coordinates[1])
          .setPopup(
            new Popup({ offset: 20 }).setDOMContent(
              createPopup(road.name, [
                ['Road ID', road.id],
                ['Road Type', road.type]
              ])
            )
          )
          .addTo(map);
      });

      projects.forEach((project) => {
        const element = document.createElement('div');
        element.style.cssText = `
          width: 38px;
          height: 38px;
          background: ${project.color};
          color: white;
          border: 3px solid white;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 17px;
          font-weight: bold;
          cursor: pointer;
          box-shadow: 0 2px 7px #0005;
        `;
        element.textContent = project.symbol;

        const marker = new Marker({ element })
          .setLngLat(project.coordinates)
          .setPopup(
            new Popup({ offset: 24 }).setDOMContent(
              createPopup(project.department, [
                ['Project ID', project.id],
                ['Work Type', project.workType],
                ['Status', project.status],
                ['Road ID', project.roadSegmentId]
              ])
            )
          )
          .addTo(map);

        markersMap.set(project.id, marker);
      });
    });

    return () => {
      markersMap.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Highlight selected road segment.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer('civic-road-lines')) return;

    map.setPaintProperty('civic-road-lines', 'line-color', [
      'case',
      ['==', ['get', 'roadId'], selectedRoadId ?? ''],
      '#dc2626',
      '#ff5a1f'
    ]);
    map.setPaintProperty('civic-road-lines', 'line-width', [
      'case',
      ['==', ['get', 'roadId'], selectedRoadId ?? ''],
      10,
      7
    ]);
  }, [selectedRoadId]);

  // Update marker visibility whenever filters change.
  useEffect(() => {
    projects.forEach((project) => {
      const marker = projectMarkers.current.get(project.id);
      if (!marker) return;

      const shouldShow =
        selectedDepartments.includes(project.department) &&
        selectedStatuses.includes(project.status) &&
        selectedWorkTypes.includes(project.workType);

      marker.getElement().style.display = shouldShow ? 'flex' : 'none';
    });
  }, [selectedDepartments, selectedStatuses, selectedWorkTypes]);

  // Run spatial overlap analysis for visible projects.
  useEffect(() => {
    let active = true;
    runSpatialAnalysis(visibleProjects, 300).then((res) => {
      if (active) setAnalysis(res);
    });
    return () => {
      active = false;
    };
  }, [visibleProjects]);

  return (
    <div style={{ width: '100%' }}>
      {/* Filter panel */}
      <div
        style={{
          background: '#ffffff',
          padding: '18px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          marginBottom: '16px'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '16px'
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '18px' }}>
              Infrastructure Filters
            </h3>
            <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: '13px' }}>
              Filter projects by department, work status, and work type.
            </p>
          </div>

          <button
            onClick={resetFilters}
            style={{
              padding: '8px 14px',
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '7px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Reset Filters
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
          <div>
            <h4 style={{ margin: '0 0 10px', fontSize: '14px' }}>Department</h4>
            {departments.map((department) => (
              <label
                key={department}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '9px',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedDepartments.includes(department)}
                  onChange={() => toggleDepartment(department)}
                />
                {department}
              </label>
            ))}
          </div>

          <div>
            <h4 style={{ margin: '0 0 10px', fontSize: '14px' }}>
              Project Status
            </h4>
            {statuses.map((status) => (
              <label
                key={status}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '9px',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={() => toggleStatus(status)}
                />
                {status}
              </label>
            ))}
          </div>

          <div>
            <h4 style={{ margin: '0 0 10px', fontSize: '14px' }}>Work Type</h4>
            {workTypes.map((workType) => (
              <label
                key={workType}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '9px',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedWorkTypes.includes(workType)}
                  onChange={() => toggleWorkType(workType)}
                />
                {workType}
              </label>
            ))}
          </div>
        </div>

        <div
          style={{
            marginTop: '14px',
            padding: '10px 12px',
            background: '#eff6ff',
            borderRadius: '7px',
            color: '#1e40af',
            fontSize: '14px',
            fontWeight: 600
          }}
        >
          Showing {visibleProjects.length} of {projects.length} projects
        </div>
      </div>

      {/* Map */}
      <div
        ref={mapContainer}
        style={{
          width: '100%',
          height: '600px',
          borderRadius: '12px',
          overflow: 'hidden'
        }}
      />

      {/* Map legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '18px',
          padding: '14px',
          marginTop: '10px',
          background: '#f8fafc',
          borderRadius: '10px',
          fontSize: '13px'
        }}
      >
        <span>🟠 Sample Roads</span>
        <span>🔵 Water Supply</span>
        <span>🟡 Electricity</span>
        <span>🟢 Drainage</span>
      </div>

      {/* Selected road segment panel */}
      {selectedRoadId && (
        <div
          style={{
            marginTop: '14px',
            padding: '14px 16px',
            background: '#fff7ed',
            border: '1px solid #fed7aa',
            borderRadius: '10px',
            fontSize: '14px'
          }}
        >
          <strong>Selected Road Segment: {selectedRoadId}</strong>
          {selectedRoadProjects.length === 0 ? (
            <p style={{ margin: '6px 0 0', color: '#64748b' }}>
              No visible projects linked to this road.
            </p>
          ) : (
            <ul style={{ margin: '8px 0 0', paddingLeft: '18px' }}>
              {selectedRoadProjects.map((p) => (
                <li key={p.id}>
                  <strong>{p.id}</strong> — {p.name} ({p.department}, {p.workType}, {p.status})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Spatial overlap output for Conflict Engine */}
      <div
        style={{
          marginTop: '14px',
          padding: '14px 16px',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          fontSize: '14px'
        }}
      >
        <strong>Spatial Overlap Output (Conflict Engine Handoff)</strong>
        <p style={{ margin: '4px 0 8px', color: '#64748b', fontSize: '12px' }}>
          CRS: {analysis?.crs ?? 'EPSG:4326'} | Threshold:{' '}
          {analysis?.proximityThresholdMeters ?? 300}m | Operational severity is not classified here.
        </p>
        {!analysis || analysis.overlaps.length === 0 ? (
          <p style={{ margin: 0, color: '#475569' }}>
            No spatial overlaps or proximity alerts detected for the visible projects.
          </p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: '18px' }}>
            {analysis.overlaps.map((o) => (
              <li key={o.pairId}>
                <strong>{o.projectIds.join(' ↔ ')}</strong> | Roads:{' '}
                {o.roadSegmentIds.join(', ')} | Distance: {o.distanceMeters}m | Type:{' '}
                <code>{o.overlapType}</code>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default CivicMap;
