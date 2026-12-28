
import { useEffect, useRef, useState } from 'react';

import {
  Map as MapLibreMap,
  NavigationControl,
  Marker,
  Popup
} from 'maplibre-gl';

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

const projects = [
  {
    id: 'WAT001',
    department: 'Water Supply',
    workType: 'Underground Pipeline Installation',
    status: 'Planned',
    coordinates: [80.2500, 13.0660] as [number, number],
    color: '#2999D6',
    symbol: 'W'
  },
  {
    id: 'ELE001',
    department: 'Electricity',
    workType: 'Underground Cable Maintenance',
    status: 'In Progress',
    coordinates: [80.2610, 13.0610] as [number, number],
    color: '#D69B20',
    symbol: 'E'
  },
  {
    id: 'DRN001',
    department: 'Drainage',
    workType: 'Stormwater Drain Construction',
    status: 'Planned',
    coordinates: [80.2460, 13.0730] as [number, number],
    color: '#26966B',
    symbol: 'D'
  }
];

const departments = [
  'Water Supply',
  'Electricity',
  'Drainage'
];

const statuses = [
  'Planned',
  'In Progress',
  'Completed'
];

function createPopup(
  title: string,
  details: [string, string][]
) {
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

  const projectMarkers = useRef<Map<string, Marker>>(new Map());

  const [selectedDepartments, setSelectedDepartments] =
    useState<string[]>(departments);

  const [selectedStatuses, setSelectedStatuses] =
    useState<string[]>(statuses);

  const toggleDepartment = (department: string) => {
    setSelectedDepartments((previous) =>
      previous.includes(department)
        ? previous.filter((item) => item !== department)
        : [...previous, department]
    );
  };

  const toggleStatus = (status: string) => {
    setSelectedStatuses((previous) =>
      previous.includes(status)
        ? previous.filter((item) => item !== status)
        : [...previous, status]
    );
  };

  const resetFilters = () => {
    setSelectedDepartments(departments);
    setSelectedStatuses(statuses);
  };

  const visibleProjects = projects.filter(
    (project) =>
      selectedDepartments.includes(project.department) &&
      selectedStatuses.includes(project.status)
  );

  // Create the map and its markers only once.
  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new MapLibreMap({
      container: mapContainer.current,
      center: [80.2535, 13.0650],
      zoom: 14,

      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: [
              'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
            ],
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

    map.addControl(
      new NavigationControl(),
      'top-right'
    );

    map.on('load', () => {
      // Add road network.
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

      // Add clickable road markers.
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

      // Add department project markers.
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
                ['Status', project.status]
              ])
            )
          )
          .addTo(map);

        projectMarkers.current.set(project.id, marker);
      });

      console.log('CivicSync GIS map loaded');
      console.log('Roads:', roads.length);
      console.log('Projects:', projects.length);
    });

    return () => {
      projectMarkers.current.clear();
      map.remove();
    };
  }, []);

  // Update marker visibility whenever filters change.
  useEffect(() => {
    projects.forEach((project) => {
      const marker = projectMarkers.current.get(project.id);

      if (!marker) return;

      const shouldShow =
        selectedDepartments.includes(project.department) &&
        selectedStatuses.includes(project.status);

      marker.getElement().style.display =
        shouldShow ? 'flex' : 'none';
    });
  }, [selectedDepartments, selectedStatuses]);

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

            <p style={{
              margin: '5px 0 0',
              color: '#64748b',
              fontSize: '13px'
            }}>
              Filter projects by department and work status.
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

        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '30px'
        }}>
          <div>
            <h4 style={{ margin: '0 0 10px', fontSize: '14px' }}>
              Department
            </h4>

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
    </div>
  );
}

export default CivicMap;
