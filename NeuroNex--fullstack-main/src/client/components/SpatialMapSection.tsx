import React, { useMemo, useRef, useState } from "react";
import { CityType, ReportItem } from "../types";
import GisMap, { GisMapHandle, LayerKey, riskOf } from "./GisMap";
import {
  buildGisDashboardData,
  DbscanClusterData,
  WardPolygonData,
} from "../utils/gisData";

interface SpatialMapSectionProps {
  reports: ReportItem[];
  selectedReport: ReportItem | null;
  onSelectReport: (report: ReportItem) => void;
  onOpenReportAtCoords: (city: CityType, lat: string, lng: string) => void;
}

type GisFocusMode =
  | "dashboard"
  | "mapView"
  | "wards"
  | "abc"
  | "cattle"
  | "alerts";

export const SpatialMapSection: React.FC<SpatialMapSectionProps> = ({
  reports,
  onOpenReportAtCoords,
}) => {
  const mapRef = useRef<GisMapHandle | null>(null);
  const [selectedWard, setSelectedWard] = useState<WardPolygonData | null>(
    null
  );
  const [focusMode, setFocusMode] = useState<GisFocusMode>("dashboard");
  const [surgeClusters, setSurgeClusters] = useState<DbscanClusterData[]>([]);
  const [wardSearch, setWardSearch] = useState("");

  const dashboardData = useMemo(
    () => buildGisDashboardData(reports, surgeClusters),
    [reports, surgeClusters]
  );

  const layerOverride: Partial<Record<LayerKey, boolean>> | null =
    useMemo(() => {
      switch (focusMode) {
        case "wards":
          return {
            wards: true,
            dbscan: false,
            citizen: true,
            abc: false,
            cattle: false,
          };
        case "abc":
          return {
            wards: true,
            dbscan: false,
            citizen: false,
            abc: true,
            cattle: false,
          };
        case "cattle":
          return {
            wards: false,
            dbscan: false,
            citizen: false,
            abc: false,
            cattle: true,
          };
        case "alerts":
          return {
            wards: true,
            dbscan: true,
            citizen: false,
            abc: true,
            cattle: false,
          };
        default:
          return {
            wards: true,
            dbscan: true,
            citizen: true,
            abc: true,
            cattle: true,
          };
      }
    }, [focusMode]);

  const priorityWards = useMemo(() => {
    const q = wardSearch.trim().toLowerCase();
    return [...dashboardData.wards]
      .filter((w) => {
        if (!q) return true;
        return (
          w.name.toLowerCase().includes(q) ||
          w.locality.toLowerCase().includes(q) ||
          w.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.coverage - b.coverage);
  }, [dashboardData.wards, wardSearch]);

  const stats = useMemo(() => {
    const totalDogs = dashboardData.wards.reduce((sum, w) => sum + w.dogs, 0);
    const weightedVacc =
      dashboardData.wards.reduce(
        (sum, w) => sum + w.dogs * (w.coverage / 100),
        0
      ) / Math.max(1, totalDogs);
    const highRiskCount = dashboardData.wards.filter(
      (w) => riskOf(w) === "red"
    ).length;
    const medRiskCount = dashboardData.wards.filter(
      (w) => riskOf(w) === "amber"
    ).length;
    const lowRiskCount = dashboardData.wards.filter(
      (w) => riskOf(w) === "green"
    ).length;
    const abcViolations = dashboardData.abcReports.filter(
      (a) => a.violation
    ).length;
    const abcCompliancePct = Math.round(
      ((dashboardData.abcReports.length - abcViolations) /
        Math.max(1, dashboardData.abcReports.length)) *
        100
    );

    return {
      totalDogs,
      coveragePct: (weightedVacc * 100).toFixed(1),
      highRiskCount,
      medRiskCount,
      lowRiskCount,
      abcViolations,
      abcCompliancePct,
    };
  }, [dashboardData]);

  const handleSimulateSurge = () => {
    const surgePresets: DbscanClusterData[] = [
      {
        id: `surge-${Date.now()}`,
        label: "Surge Cluster",
        lat: 20.2735 + (Math.random() - 0.5) * 0.015,
        lng: 85.8285 + (Math.random() - 0.5) * 0.015,
        radiusM: 520,
        points: 7,
      },
    ];
    const next = surgePresets[0];
    setSurgeClusters((prev) => [...prev, next]);
    mapRef.current?.flyTo(next.lat, next.lng, 14);
  };

  const handleMapClickCoords = (lat: number, lng: number) => {
    const city: CityType = lat >= 20.41 ? "CUTTACK" : "BHUBANESWAR";
    onOpenReportAtCoords(city, String(lat), String(lng));
  };

  const isFullMapView = focusMode === "mapView";

  return (
    <section
      id="map"
      className="py-12 scroll-mt-20 border-b border-[#E4E2DD] bg-[#0B1219] text-[#F1F5F9]"
      aria-label="Twin-City Spatial GeoJSON Map"
    >
      <div className="max-w-[1360px] mx-auto px-6">
        {/* Top GIS Command Header Bar matching FieldPulse screenshots */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              02. Twin-City Urban Animal Monitor · Esri GIS &amp; WHO 70% Ward
              Zones
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-white mt-1">
              Bhubaneswar – Cuttack GIS Telemetry &amp; ABC Audit
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Wards Input */}
            <div className="relative">
              <label htmlFor="gis-ward-search" className="sr-only">
                Search wards or locations
              </label>
              <input
                id="gis-ward-search"
                type="search"
                value={wardSearch}
                onChange={(e) => setWardSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && priorityWards[0]) {
                    setSelectedWard(priorityWards[0]);
                    mapRef.current?.flyToWard(priorityWards[0]);
                  }
                }}
                placeholder="Search wards (e.g. Ward 23, Old Town, CMC)..."
                className="w-64 md:w-72 px-3.5 py-2 text-xs rounded-xl bg-[#131F2B] border border-slate-700/80 text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-emerald-500"
              />
            </div>

            {/* Simulate Surge Button matching top-right of screenshot */}
            <button
              type="button"
              onClick={handleSimulateSurge}
              className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              ⚡ Simulate Surge
            </button>

            {surgeClusters.length > 0 && (
              <button
                type="button"
                onClick={() => setSurgeClusters([])}
                title="Reset simulated surge rings"
                className="px-3 py-2 text-xs font-semibold text-slate-300 bg-[#131F2B] border border-slate-700 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset Surge ({surgeClusters.length})
              </button>
            )}
          </div>
        </div>

        {/* Mode & Layer Navigation Bar (matching left navigation modes in screenshots) */}
        <div className="py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="GIS Workspace View Mode"
          >
            {(
              [
                { id: "dashboard", label: "Dashboard Split" },
                { id: "mapView", label: "Full Map View" },
                { id: "wards", label: "Ward Management" },
                { id: "abc", label: "ABC Compliance (>200m)" },
                { id: "cattle", label: "Cattle Monitoring" },
                {
                  id: "alerts",
                  label: `Outbreak Alerts (${dashboardData.clusters.length})`,
                },
              ] as Array<{ id: GisFocusMode; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFocusMode(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  focusMode === tab.id
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/50"
                    : "text-slate-300 bg-[#131F2B] border border-slate-800 hover:bg-slate-800/80"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => mapRef.current?.startPicking()}
            className="px-3.5 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-700/60 rounded-xl hover:bg-emerald-900/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            ⌖ Pin GPS Report on Map
          </button>
        </div>

        {/* 4 GIS Metric Cards Row matching top of screenshots 1 & 2 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="p-4 rounded-2xl bg-[#111C26] border border-emerald-900/50 flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold font-mono-tabular text-white">
                {stats.totalDogs.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Total Ward Dogs</p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-emerald-400">
              8 Wards Indexed
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#111C26] border border-sky-900/50 flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold font-mono-tabular text-white">
                {stats.coveragePct}%
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Vaccination Coverage
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-sky-400">
              WHO 70% Target
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#1A131A] border border-red-900/50 flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold font-mono-tabular text-white">
                {stats.highRiskCount}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">High-Risk Wards</p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-red-400">
              {dashboardData.clusters.length} Outbreak Rings
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#151426] border border-indigo-900/50 flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold font-mono-tabular text-white">
                {stats.abcCompliancePct}%
              </p>
              <p className="text-xs text-slate-400 mt-0.5">ABC Compliance</p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-amber-400">
              {stats.abcViolations} Flagged (&gt;200m)
            </span>
          </div>
        </div>

        {/* Main GIS Map + Priority Wards / Recent Reports Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-stretch">
          <div
            className={
              isFullMapView
                ? "lg:col-span-12 h-[640px]"
                : "lg:col-span-8 h-[560px]"
            }
          >
            <GisMap
              ref={mapRef}
              dashboardData={dashboardData}
              selectedWard={selectedWard}
              onSelectWard={(w) => setSelectedWard(w)}
              onMapClick={handleMapClickCoords}
              layerOverride={layerOverride}
              className="h-full w-full"
            />
          </div>

          {!isFullMapView && (
            <div className="lg:col-span-4 flex flex-col justify-between gap-4">
              {/* Priority Wards Card (matches right sidebar top card in screenshots 1 & 2) */}
              <div className="rounded-2xl bg-[#111C26] border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-bold text-white">
                    Priority Wards (WHO &lt;70% Target)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFocusMode("wards")}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Focus Layer →
                  </button>
                </div>

                <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                  {priorityWards.slice(0, 5).map((ward) => {
                    const risk = riskOf(ward);
                    const isSelected = selectedWard?.id === ward.id;
                    return (
                      <button
                        key={ward.id}
                        type="button"
                        onClick={() => {
                          setSelectedWard(ward);
                          mapRef.current?.flyToWard(ward);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? "bg-slate-800/90 border-emerald-500/60"
                            : "bg-[#16222F] border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-white">
                            {ward.name}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5 font-mono-tabular">
                            Coverage:{" "}
                            <span
                              className={
                                risk === "red"
                                  ? "text-red-400 font-semibold"
                                  : risk === "amber"
                                  ? "text-amber-400 font-semibold"
                                  : "text-emerald-400 font-semibold"
                              }
                            >
                              {ward.coverage}%
                            </span>{" "}
                            · {ward.doses} doses needed
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-mono-tabular font-bold uppercase px-2 py-0.5 rounded ${
                            risk === "red"
                              ? "text-red-300 bg-red-950/80 border border-red-800/60"
                              : risk === "amber"
                              ? "text-amber-300 bg-amber-950/80 border border-amber-800/60"
                              : "text-emerald-300 bg-emerald-950/80 border border-emerald-800/60"
                          }`}
                        >
                          {risk === "red"
                            ? "High Risk"
                            : risk === "amber"
                            ? "Medium"
                            : "Target Met"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent GIS Reports & ABC Audit Violations Card */}
              <div className="rounded-2xl bg-[#111C26] border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-bold text-white">
                    Recent Telemetry &amp; ABC Audits
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFocusMode("abc")}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Audit Trajectories →
                  </button>
                </div>

                <div className="space-y-2">
                  {dashboardData.citizenReports.slice(0, 1).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => mapRef.current?.flyTo(c.lat, c.lng, 15)}
                      className="w-full text-left p-2.5 rounded-xl bg-[#16222F] border border-slate-800 hover:border-slate-700 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">
                          Citizen Report
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono-tabular">
                          {c.count} dogs · {c.lat.toFixed(4)},{" "}
                          {c.lng.toFixed(4)}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-emerald-400">
                        Live Pin
                      </span>
                    </button>
                  ))}

                  {dashboardData.abcReports
                    .filter((a) => a.violation)
                    .slice(0, 2)
                    .map((audit) => (
                      <button
                        key={audit.id}
                        type="button"
                        onClick={() =>
                          mapRef.current?.flyTo(
                            audit.releaseLat,
                            audit.releaseLng,
                            15
                          )
                        }
                        className="w-full text-left p-2.5 rounded-xl bg-[#16222F] border border-slate-800 hover:border-red-800/60 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-bold text-white">
                            ABC Audit · {audit.code}
                          </p>
                          <p className="text-[11px] text-red-300 font-mono-tabular">
                            {audit.distanceM} m · Violation (&gt;200m)
                          </p>
                        </div>
                        <span className="text-[11px] font-mono-tabular text-slate-400">
                          {audit.timestamp}
                        </span>
                      </button>
                    ))}
                </div>
              </div>

              {/* Log a Report Emerald CTA Card matching bottom-right of screenshots 1 & 2 */}
              <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-900 border border-emerald-500/40 p-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Log a Geotagged Report
                  </h3>
                  <p className="text-xs text-emerald-100/90 mt-0.5">
                    Report dog packs, ABC compliance, or cattle hazards directly
                    on the map.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenReportAtCoords("BHUBANESWAR", "20.2961", "85.8245")
                  }
                  className="px-3.5 py-2 text-xs font-bold text-emerald-950 bg-white rounded-xl hover:bg-emerald-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Log Report
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Analytics Row matching screenshots 1 & 2: Population Trend + Ward Risk Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-7 rounded-2xl bg-[#111C26] border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  Twin-City Canine Population &amp; Vaccination Trend
                </h3>
                <p className="text-xs text-slate-400">
                  Monthly progression across BMC (Bhubaneswar) &amp; CMC
                  (Cuttack) wards
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-emerald-400 font-semibold">
                  ● Total Dogs
                </span>
                <span className="text-sky-400 font-semibold">
                  ● Vaccinated
                </span>
              </div>
            </div>

            <svg
              viewBox="0 0 520 120"
              className="w-full h-28 overflow-visible"
              role="img"
              aria-label="Line chart of dog population and vaccination growth"
            >
              <line
                x1="30"
                y1="20"
                x2="500"
                y2="20"
                stroke="#1E293B"
                strokeWidth="1"
              />
              <line
                x1="30"
                y1="60"
                x2="500"
                y2="60"
                stroke="#1E293B"
                strokeWidth="1"
              />
              <line
                x1="30"
                y1="100"
                x2="500"
                y2="100"
                stroke="#1E293B"
                strokeWidth="1"
              />
              <text x="0" y="24" fill="#64748B" fontSize="10">
                8k
              </text>
              <text x="0" y="64" fill="#64748B" fontSize="10">
                4k
              </text>
              <text x="0" y="104" fill="#64748B" fontSize="10">
                2k
              </text>

              {/* Total Dogs Line */}
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                points="40,54 115,48 190,43 265,38 340,33 415,28 490,23"
              />
              {/* Vaccinated Line */}
              <polyline
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.5"
                points="40,94 115,88 190,81 265,75 340,68 415,61 490,54"
              />
              {[
                [40, 54],
                [115, 48],
                [190, 43],
                [265, 38],
                [340, 33],
                [415, 28],
                [490, 23],
              ].map(([cx, cy], i) => (
                <circle
                  key={`d-${i}`}
                  cx={cx}
                  cy={cy}
                  r="3.5"
                  fill="#10B981"
                />
              ))}
              {[
                [40, 94],
                [115, 88],
                [190, 81],
                [265, 75],
                [340, 68],
                [415, 61],
                [490, 54],
              ].map(([cx, cy], i) => (
                <circle
                  key={`v-${i}`}
                  cx={cx}
                  cy={cy}
                  r="3.5"
                  fill="#38BDF8"
                />
              ))}
            </svg>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#111C26] border border-slate-800 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white">
                Ward Risk Distribution
              </h3>
              <span className="text-xs text-slate-400">WHO 70% Target</span>
            </div>

            <div className="my-4 flex items-center gap-6">
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="3.8"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="3.8"
                    strokeDasharray="38 62"
                    strokeDashoffset="0"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="3.8"
                    strokeDasharray="38 62"
                    strokeDashoffset="-38"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="3.8"
                    strokeDasharray="24 76"
                    strokeDashoffset="-76"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold font-mono-tabular text-white leading-none">
                    {dashboardData.wards.length}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">
                    Wards
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-red-400 font-semibold">
                    ● High Risk (&lt;45%)
                  </span>
                  <span className="font-mono-tabular font-bold text-white">
                    {stats.highRiskCount} Wards (38%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-amber-400 font-semibold">
                    ● Medium Risk (45–69%)
                  </span>
                  <span className="font-mono-tabular font-bold text-white">
                    {stats.medRiskCount} Wards (38%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-400 font-semibold">
                    ● Target Met (≥70%)
                  </span>
                  <span className="font-mono-tabular font-bold text-white">
                    {stats.lowRiskCount} Wards (24%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
