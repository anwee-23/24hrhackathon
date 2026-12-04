import { useState, useEffect, useCallback } from "react";
import GisMap from "./components/GisMap";
import mockDashboard from "./data/mockDashboard";
import fallbackDashboard from "./data/mockDashboard.json";
import WhoCoverageChart from "./components/WhoCoverageChart";
import AbcAuditLedger from "./components/AbcAuditLedger";
import DispatchSidebar from "./components/DispatchSidebar";
import HeaderKpis from "./components/HeaderKpis";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function App() {
  const [selectedWard, setSelectedWard] = useState(null);
  const [pickedLocation, setPickedLocation] = useState(null);

  // Start with mock data so the dashboard works if the API is offline.
  const [dashboardData, setDashboardData] = useState(fallbackDashboard);
  const [apiStatus, setApiStatus] = useState("loading");

  // Fetch the latest dashboard data from the backend.
  const refreshDashboard = useCallback(async () => {
    try {
      setApiStatus("loading");

      const response = await fetch(`${API_BASE}/api/dashboard`);

      if (!response.ok) {
        throw new Error(`Dashboard API error: ${response.status}`);
      }

      const data = await response.json();

      // Check that the expected dashboard sections exist.
      if (!data.kpis || !data.topDispatch || !data.abcLogs || !data.wards) {
        throw new Error("Dashboard API returned an unexpected response.");
      }

      setDashboardData(data);
      setApiStatus("connected");
    } catch (error) {
      console.error("Failed to fetch dashboard:", error);
      setApiStatus("offline");
      // Keep the existing fallback/last successful data.
    }
  }, []);

  // Fetch once when the app loads.
  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-eyebrow">NEURONEX · TX-HLT-02</p>
          <h1>Animal Health Command Center</h1>
          <p className="dashboard-description">
            Stray Animal Population Management & Zoonotic Risk Surveillance
          </p>
        </div>

        <div className="live-status">
          <span className="status-dot"></span>
          {apiStatus === "connected"
            ? "Live Database"
            : apiStatus === "loading"
              ? "Connecting..."
              : "Demo Preview"}
        </div>
      </header>

      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Population Overview</h2>
          <span>BMC · September 2025 Census</span>
        </div>

        <HeaderKpis data={dashboardData.kpis} onRefresh={refreshDashboard} />

        <div className="gis-section">
          <div className="section-heading">
            <h2>Geospatial Intelligence & Field Surveillance</h2>
            <span>Live GIS Monitoring · Bhubaneswar</span>
          </div>

          <GisMap
            dashboardData={mockDashboard}
            selectedWard={selectedWard}
            onSelectWard={setSelectedWard}
            onMapClick={(lat, lng) => {
              setPickedLocation({ lat, lng });
              console.log("Selected location:", lat, lng);
            }}
            className="dashboard-gis-map"
          />

          {pickedLocation && (
            <p className="gis-location-info">
              Selected location: {pickedLocation.lat}, {pickedLocation.lng}
            </p>
          )}
        </div>

        <div className="dashboard-content">
          <DispatchSidebar
            data={dashboardData.topDispatch}
            onRefresh={refreshDashboard}
          />

         <AbcAuditLedger
  data={dashboardData.abcLogs}
  wards={dashboardData.wards}
  onRefresh={refreshDashboard}
/>

          <WhoCoverageChart
            data={dashboardData.wards}
            onRefresh={refreshDashboard}
          />
        </div>
      </section>
    </main>
  );
}

export default App;