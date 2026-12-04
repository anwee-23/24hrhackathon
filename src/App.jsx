// src/App.jsx — FieldPulse Prototype 2 (Dark GIS Command Center)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SidebarNav from './components/SidebarNav';
import KpiCards from './components/KpiCards';
import GisMap, { normalizeDashboard, riskOf } from './components/GisMap';
import AnalyticsRow from './components/AnalyticsRow';
import RightRail from './components/RightRail';
import GeoLoggerModal from './components/GeoLoggerModal';
import { getDashboard, resetDemo, simulateSurge } from './api/client';

export default function App() {
  const mapRef = useRef(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedWard, setSelectedWard] = useState(null);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [layerOverride, setLayerOverride] = useState(null);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [pickedCoords, setPickedCoords] = useState(null);
  const [surging, setSurging] = useState(false);

  const onRefresh = useCallback(async () => {
    const data = await getDashboard();
    setDashboardData(data);
  }, []);

  useEffect(() => {
    onRefresh();
  }, [onRefresh]);

  const normalized = useMemo(() => normalizeDashboard(dashboardData), [dashboardData]);

  const stats = useMemo(() => {
    const trackedDogs = normalized.wards.reduce((sum, w) => sum + w.dogs, 0) || 8420;
    const avgCoverage =
      normalized.wards.length > 0
        ? normalized.wards.reduce((sum, w) => sum + w.coverage, 0) / normalized.wards.length
        : 0;
    const highRiskWards = normalized.wards.filter((w) => riskOf(w) === 'red').length;
    const abcTotal = normalized.abc.length || 1;
    const abcViolations = normalized.abc.filter((r) => r.violation).length;
    const abcCompliancePct = Math.round(((abcTotal - abcViolations) / abcTotal) * 100);

    return {
      trackedDogs,
      avgCoverage,
      highRiskWards,
      clusters: normalized.clusters.length,
      abcViolations,
      abcCompliancePct,
    };
  }, [normalized]);

  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return normalized.wards
      .filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.locality.toLowerCase().includes(q) ||
          w.city.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [search, normalized.wards]);

  const onFlyToWard = useCallback((ward) => {
    setSelectedWard(ward);
    mapRef.current?.flyToWard(ward);
  }, []);

  const onFlyToPoint = useCallback((lat, lng, zoom = 15) => {
    mapRef.current?.flyTo(lat, lng, zoom);
  }, []);

  const handleNavSelect = (navId) => {
    setActiveNav(navId);
    if (navId === 'reports') {
      setPickedCoords(null);
      setModalOpen(true);
      return;
    }
    if (navId === 'abc') {
      setLayerOverride({ wards: true, abc: true, dbscan: false, citizen: false, cattle: false });
      const firstViolation = normalized.abc.find((r) => r.violation);
      if (firstViolation) mapRef.current?.flyTo(firstViolation.relLat, firstViolation.relLng, 15);
    } else if (navId === 'cattle') {
      setLayerOverride({ wards: true, cattle: true, dbscan: false, citizen: false, abc: false });
      const firstCattle = normalized.cattle[0];
      if (firstCattle) mapRef.current?.flyTo(firstCattle.lat, firstCattle.lng, 13);
    } else if (navId === 'alerts') {
      setLayerOverride({ wards: true, dbscan: true, abc: true, citizen: true, cattle: true });
      const firstCluster = normalized.clusters[0];
      if (firstCluster) mapRef.current?.flyTo(firstCluster.lat, firstCluster.lng, 14);
    } else {
      setLayerOverride({ wards: true, dbscan: true, citizen: true, abc: true, cattle: true });
    }
  };

  async function handleSurge() {
    setSurging(true);
    try {
      await simulateSurge();
      await onRefresh();
      mapRef.current?.flyTo(20.2512, 85.8025, 14);
    } finally {
      setSurging(false);
    }
  }

  async function handleReset() {
    await resetDemo();
    setSelectedWard(null);
    setActiveNav('dashboard');
    setLayerOverride({ wards: true, dbscan: true, citizen: true, abc: true, cattle: true });
    await onRefresh();
    mapRef.current?.flyTo(20.295, 85.818, 12);
  }

  const isMapFullscreen = activeNav === 'map';

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b131c] text-slate-100">
      <SidebarNav
        activeNav={activeNav}
        onSelectNav={handleNavSelect}
        alertCount={stats.highRiskWards + stats.clusters}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Utility & Search Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0d1620] px-4">
          <div className="relative w-full max-w-sm">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchMatches[0]) {
                  onFlyToWard(searchMatches[0]);
                  setSearch('');
                }
              }}
              placeholder="Search wards, locations (e.g. Ward 23, Patia, CMC)..."
              className="w-full rounded-xl border border-slate-700/70 bg-[#152230] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
            />
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-10 z-[1200] overflow-hidden rounded-xl border border-slate-700 bg-[#131f2b] shadow-2xl">
                {searchMatches.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      onFlyToWard(w);
                      setSearch('');
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-800"
                  >
                    <span className="font-semibold text-white">
                      {w.name} {w.locality ? `· ${w.locality}` : ''}
                    </span>
                    <span className="tabular-nums text-[11px] text-slate-400">
                      {w.city} · {w.coverage.toFixed(1)}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleSurge}
              disabled={surging}
              className="flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-red-500 disabled:opacity-60"
            >
              <span>⚡</span>
              <span>{surging ? 'Simulating…' : 'Simulate Surge'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset Demo"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-[#152230] text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              ↺
            </button>
            <button
              type="button"
              onClick={() => handleNavSelect('alerts')}
              title="Active Outbreak & Risk Alerts"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-[#152230] text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              🔔
              {stats.clusters > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
              )}
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-xs font-extrabold text-slate-950">
              A
            </div>
          </div>
        </header>

        {/* Main Scrollable Dashboard Canvas */}
        <main className="fp-scroll flex-1 overflow-y-auto p-3.5">
          {!isMapFullscreen && (
            <div className="mb-3.5">
              <KpiCards stats={stats} />
            </div>
          )}

          <div className="flex flex-col gap-3.5 xl:flex-row">
            {/* Center Column: Interactive Map + Bottom Analytics */}
            <div className="flex min-w-0 flex-1 flex-col gap-3.5">
              <GisMap
                ref={mapRef}
                dashboardData={dashboardData}
                selectedWard={selectedWard}
                onSelectWard={setSelectedWard}
                layerOverride={layerOverride}
                onMapClick={(lat, lng) => {
                  setPickedCoords({ lat, lng });
                  setModalOpen(true);
                }}
                className={isMapFullscreen ? 'h-[calc(100vh-5.5rem)] w-full' : 'h-[430px] w-full lg:h-[470px]'}
              />

              {!isMapFullscreen && (
                <AnalyticsRow
                  wards={normalized.wards}
                  trendData={dashboardData?.populationTrend}
                />
              )}
            </div>

            {/* Right Rail: Priority Wards + Recent Reports + Log a Report CTA */}
            {!isMapFullscreen && (
              <RightRail
                wards={normalized.wards}
                citizenReports={normalized.citizen}
                abcReports={normalized.abc}
                selectedWard={selectedWard}
                onFlyToWard={onFlyToWard}
                onFlyToPoint={onFlyToPoint}
                onOpenLogger={() => {
                  setPickedCoords(null);
                  setModalOpen(true);
                }}
              />
            )}
          </div>
        </main>
      </div>

      <GeoLoggerModal
        open={modalOpen}
        initialCoords={pickedCoords}
        onClose={() => setModalOpen(false)}
        onRefresh={onRefresh}
      />
    </div>
  );
}
