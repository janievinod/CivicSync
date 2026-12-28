
import CivicMap from './maps/CivicMap';
import './App.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>CivicSync</h1>
          <p>GIS Intelligence & Infrastructure Mapping</p>
        </div>
      </header>

      <main className="app-content">
        <section className="map-section">
          <div className="section-heading">
            <h2>Infrastructure Map</h2>
            <p>
              Explore road networks and infrastructure projects
              across Chennai.
            </p>
          </div>

          <CivicMap />
        </section>
      </main>
    </div>
  );
}

export default App;
