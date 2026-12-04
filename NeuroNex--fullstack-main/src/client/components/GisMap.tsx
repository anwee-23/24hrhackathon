import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./gisMap.css";
import { GisDashboardData, WardPolygonData } from "../utils/gisData";

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
const TILES = {
  lightBase: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
  lightRef: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
  streets: `${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`,
};
const ATTRIBUTION = "Tiles &copy; Esri";

const JUMPS: Record<
  "BMC" | "TwinCity" | "CMC",
  { label: string; center: [number, number]; zoom: number }
> = {
  BMC: { label: "BMC (BBSR)", center: [20.268, 85.825], zoom: 13 },
  TwinCity: { label: "Twin-City", center: [20.365, 85.84], zoom: 11 },
  CMC: { label: "CMC (Cuttack)", center: [20.468, 85.865], zoom: 13 },
};

const RISK_COLOR: Record<string, string> = {
  red: "#ef4444",
  amber: "#f59e0b",
  green: "#10b981",
};

const RISK_TEXT: Record<string, string> = {
  red: "#dc2626",
  amber: "#b45309",
  green: "#059669",
};

export type LayerKey = "wards" | "dbscan" | "citizen" | "abc" | "cattle";

const LAYER_META: Array<{ key: LayerKey; label: string; dot: string }> = [
  { key: "wards", label: "WHO 70% Ward Zones", dot: "#10b981" },
  { key: "dbscan", label: "DBSCAN Outbreak Clusters", dot: "#ef4444" },
  { key: "citizen", label: "Citizen Dog Reports", dot: "#0f172a" },
  { key: "abc", label: "ABC Audit Trajectories (>200m)", dot: "#3b82f6" },
  { key: "cattle", label: "Cattle Highway Hazards", dot: "#f59e0b" },
];

const PAW_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="6.5" cy="9" r="2.2"/><circle cx="10.5" cy="6" r="2.2"/><circle cx="15" cy="6.5" r="2.2"/><circle cx="18.2" cy="10" r="2.1"/><path d="M12 11.2c-3.1 0-5.4 2.4-5.4 5 0 1.8 1.4 3 3.2 3 1 0 1.6-.4 2.2-.4s1.2.4 2.2.4c1.8 0 3.2-1.2 3.2-3 0-2.6-2.3-5-5.4-5z"/></svg>`;

const num = (v: unknown) => Number(v);
const validPoint = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng);

export function riskOf(w: any): "red" | "amber" | "green" {
  if (w?.risk) {
    const r = String(w.risk).toLowerCase();
    if (r === "red" || r === "amber" || r === "green") return r;
  }
  const cov = num(w?.coverage ?? w?.coveragePct);
  if (cov < 45) return "red";
  if (cov < 70) return "amber";
  return "green";
}

export function normalizeDashboard(raw: Partial<GisDashboardData> | any) {
  const d = raw ?? {};
  return {
    wards: (d.wards ?? []).map((w: any) => ({
      ...w,
      id: String(w.id ?? w.name),
      name: w.name ?? w.id,
      shortName: w.shortName ?? w.name ?? w.id,
      locality: w.locality ?? "",
      city: w.city ?? "BMC",
      coverage: num(w.coverage ?? w.coveragePct),
      dogs: num(w.dogs ?? w.population),
      doses: num(w.dosesNeeded ?? w.doses ?? 0),
      riskScore: num(w.riskScore ?? 0),
      latlngs: (w.polygon ?? []).map(([a, b]: [number, number]) => [
        num(a),
        num(b),
      ]) as Array<[number, number]>,
    })),
    citizen: (d.citizenReports ?? []).map((r: any) => ({
      ...r,
      lat: num(r.lat),
      lng: num(r.lng),
      count: num(r.count ?? 1),
      when: r.createdAt ?? r.timestamp,
    })),
    abc: (d.abcReports ?? []).map((r: any, idx: number) => {
      const distanceM = num(r.distanceM ?? r.distance);
      return {
        ...r,
        code: r.code ?? r.id ?? `ABC-${901 + idx}`,
        ward: r.ward ?? "Twin-City Zone",
        capLat: num(r.captureLat),
        capLng: num(r.captureLng),
        relLat: num(r.releaseLat),
        relLng: num(r.releaseLng),
        distanceM,
        violation: r.violation ?? distanceM > 200,
      };
    }),
    cattle: (d.cattle ?? d.cattlePins ?? []).map((c: any) => ({
      ...c,
      lat: num(c.lat),
      lng: num(c.lng),
    })),
    clusters: (d.clusters ?? d.dbscanClusters ?? []).map((c: any) => ({
      ...c,
      lat: num(c.lat ?? c.centerLat),
      lng: num(c.lng ?? c.centerLng),
      radiusM: num(c.radiusM ?? c.radius ?? 480),
      points: num(c.points ?? c.size ?? 4),
    })),
  };
}

const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      (
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }) as Record<string, string>
      )[c] || c
  );

const fmt = (n: number, digits = 0) =>
  Number.isFinite(n)
    ? n.toLocaleString("en-IN", { maximumFractionDigits: digits })
    : "-";

function wardPopupHtml(w: any) {
  const risk = riskOf(w);
  const color = RISK_COLOR[risk] ?? RISK_COLOR.amber;
  const pct = Math.max(
    0,
    Math.min(100, Number.isFinite(w.coverage) ? w.coverage : 0)
  );
  const badgeCls =
    risk === "red"
      ? "fp-badge-red"
      : risk === "amber"
      ? "fp-badge-amber"
      : "fp-badge-green";

  return `
    <div class="fp-popup">
      <div class="fp-popup-head">
        <div>
          <div class="fp-popup-title">${esc(w.name)}${
            w.locality ? ` · ${esc(w.locality)}` : ""
          }</div>
          <div style="font-size:10px;color:#94a3b8;">${esc(
            w.city
          )} Municipal Ward</div>
        </div>
        <span class="fp-badge ${badgeCls}">${esc(risk)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:600;">
        <span style="color:#cbd5e1;">WHO Vaccination Target</span>
        <span style="color:${color};font-variant-numeric:tabular-nums;">${fmt(
          w.coverage,
          1
        )}% / 70%</span>
      </div>
      <div class="fp-bar-track">
        <div class="fp-bar-fill" style="width:${pct}%;background:${color};"></div>
        <div class="fp-bar-target" title="70% WHO Target"></div>
      </div>
      <div class="fp-kv">
        <div><span class="fp-kv-k">Est. Dogs</span><span class="fp-kv-v">${fmt(
          w.dogs
        )}</span></div>
        <div><span class="fp-kv-k">Doses Needed</span><span class="fp-kv-v" style="color:${
          w.doses > 0 ? "#fca5a5" : "#6ee7b7"
        };">${fmt(w.doses)}</span></div>
        <div><span class="fp-kv-k">Risk Index</span><span class="fp-kv-v">${
          w.riskScore ? fmt(w.riskScore, 1) : "-"
        }</span></div>
      </div>
    </div>`;
}

function wardLabelHtml(w: any) {
  const risk = riskOf(w);
  const txt = RISK_TEXT[risk] ?? RISK_TEXT.amber;
  return `${esc(w.shortName)} <span style="opacity:0.45;">•</span> <span style="color:${txt};font-variant-numeric:tabular-nums;">${fmt(
    w.coverage,
    1
  )}% ${risk.toUpperCase()}</span>`;
}

function applySelectionStyles(
  polys: Map<string, { poly: L.Polygon; ward: any }>,
  selectedId: string | null
) {
  const sel = selectedId == null ? null : String(selectedId);
  polys.forEach(({ poly }, id) => {
    const on = id === sel;
    poly.setStyle({ weight: on ? 3.5 : 2, fillOpacity: on ? 0.45 : 0.28 });
    const el = poly.getTooltip()?.getElement();
    if (el) el.classList.toggle("fp-ward-selected", on);
    if (on) poly.bringToFront();
  });
}

export interface GisMapHandle {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  flyToWard: (ward: WardPolygonData | string) => void;
  startPicking: () => void;
}

export interface GisMapProps {
  dashboardData: GisDashboardData;
  selectedWard?: WardPolygonData | string | null;
  onSelectWard?: (ward: WardPolygonData) => void;
  onMapClick?: (lat: number, lng: number) => void;
  layerOverride?: Partial<Record<LayerKey, boolean>> | null;
  className?: string;
}

const GisMap = forwardRef<GisMapHandle, GisMapProps>(function GisMap(
  {
    dashboardData,
    selectedWard,
    onSelectWard,
    onMapClick,
    layerOverride,
    className = "h-full w-full",
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseRef = useRef<Record<"light" | "streets", L.LayerGroup> | null>(
    null
  );
  const groupsRef = useRef<Record<LayerKey, L.LayerGroup> | null>(null);
  const polysRef = useRef<Map<string, { poly: L.Polygon; ward: any }>>(
    new Map()
  );

  const cbRef = useRef<{
    onSelectWard?: (ward: WardPolygonData) => void;
    onMapClick?: (lat: number, lng: number) => void;
  }>({});
  const pickRef = useRef(false);
  const selectedRef = useRef<string | null>(null);

  const [basemap, setBasemap] = useState<"light" | "streets">("streets");
  const [activeJump, setActiveJump] = useState<string>("BMC");
  const [layersOpen, setLayersOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [visible, setVisible] = useState<Record<LayerKey, boolean>>({
    wards: true,
    dbscan: true,
    citizen: true,
    abc: true,
    cattle: true,
  });

  cbRef.current = { onSelectWard, onMapClick };
  pickRef.current = picking;
  selectedRef.current =
    selectedWard && typeof selectedWard === "object"
      ? selectedWard.id ?? selectedWard.name
      : selectedWard ?? null;

  useEffect(() => {
    if (!layerOverride) return;
    setVisible((prev) => ({ ...prev, ...layerOverride }));
  }, [layerOverride]);

  const normalized = useMemo(
    () => normalizeDashboard(dashboardData),
    [dashboardData]
  );

  const layerCounts: Record<LayerKey, number> = useMemo(
    () => ({
      wards: normalized.wards.length,
      dbscan: normalized.clusters.length,
      citizen: normalized.citizen.length,
      abc: normalized.abc.length,
      cattle: normalized.cattle.length,
    }),
    [normalized]
  );

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: JUMPS.BMC.center,
      zoom: JUMPS.BMC.zoom,
      zoomControl: false,
      maxZoom: 18,
      minZoom: 10,
    });

    const labelsPane = map.createPane("labels");
    labelsPane.style.zIndex = "450";
    labelsPane.style.pointerEvents = "none";

    baseRef.current = {
      light: L.layerGroup([
        L.tileLayer(TILES.lightBase, {
          attribution: ATTRIBUTION,
          maxNativeZoom: 16,
          maxZoom: 18,
        }),
        L.tileLayer(TILES.lightRef, {
          pane: "labels",
          maxNativeZoom: 16,
          maxZoom: 18,
        }),
      ]),
      streets: L.layerGroup([
        L.tileLayer(TILES.streets, { attribution: ATTRIBUTION, maxZoom: 18 }),
      ]),
    };
    baseRef.current.streets.addTo(map);

    groupsRef.current = Object.fromEntries(
      LAYER_META.map(({ key }) => [key, L.layerGroup().addTo(map)])
    ) as Record<LayerKey, L.LayerGroup>;

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (!pickRef.current) return;
      setPicking(false);
      cbRef.current.onMapClick?.(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    });

    const syncLabelVis = () => {
      const show = map.getZoom() >= 11;
      polysRef.current.forEach(({ poly }) => {
        const el = poly.getTooltip()?.getElement();
        if (el) el.style.display = show ? "" : "none";
      });
    };
    map.on("zoomend", syncLabelVis);

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    mapRef.current = map;
    return () => {
      ro.disconnect();
      map.off("zoomend", syncLabelVis);
      map.remove();
      mapRef.current = null;
      baseRef.current = null;
      groupsRef.current = null;
      polysRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const bases = baseRef.current;
    if (!map || !bases) return;
    (Object.entries(bases) as Array<["light" | "streets", L.LayerGroup]>).forEach(
      ([key, group]) =>
        key === basemap ? map.addLayer(group) : map.removeLayer(group)
    );
  }, [basemap]);

  useEffect(() => {
    const map = mapRef.current;
    const groups = groupsRef.current;
    if (!map || !groups) return;
    (Object.entries(visible) as Array<[LayerKey, boolean]>).forEach(
      ([key, on]) =>
        on ? map.addLayer(groups[key]) : map.removeLayer(groups[key])
    );
  }, [visible]);

  useEffect(() => {
    const groups = groupsRef.current;
    const map = mapRef.current;
    if (!groups || !map) return;

    Object.values(groups).forEach((g) => g.clearLayers());
    polysRef.current.clear();

    // 1. Ward Polygons
    normalized.wards.forEach((w: any) => {
      if (w.latlngs.length < 3) return;
      const color = RISK_COLOR[riskOf(w)] ?? RISK_COLOR.amber;
      const poly = L.polygon(w.latlngs, {
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.28,
      });

      poly.bindTooltip(wardLabelHtml(w), {
        permanent: true,
        direction: "center",
        className: "fp-ward-pill",
      });

      poly.on("mouseover", () => {
        if (String(w.id) !== String(selectedRef.current)) {
          poly.setStyle({ weight: 3, fillOpacity: 0.4 });
        }
        poly.bringToFront();
      });

      poly.on("mouseout", () => {
        if (String(w.id) !== String(selectedRef.current)) {
          poly.setStyle({ weight: 2, fillOpacity: 0.28 });
        }
      });

      poly.on("click", (e: L.LeafletMouseEvent) => {
        if (pickRef.current) return;
        cbRef.current.onSelectWard?.(w);
        L.popup({ maxWidth: 265 })
          .setLatLng(e.latlng)
          .setContent(wardPopupHtml(w))
          .openOn(map);
      });

      poly.addTo(groups.wards);
      polysRef.current.set(String(w.id), { poly, ward: w });
    });
    applySelectionStyles(polysRef.current, selectedRef.current);

    // 2. Citizen Dog Reports (White Circular Paw Badges matching FieldPulse reference)
    normalized.citizen.forEach((r: any) => {
      if (!validPoint(r.lat, r.lng)) return;
      L.marker([r.lat, r.lng], {
        icon: L.divIcon({
          className: "fp-pin-wrap",
          html: `<div class="fp-paw-badge" title="${fmt(r.count)} dogs">${PAW_SVG}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      })
        .bindPopup(
          `<div class="fp-popup">
            <div class="fp-popup-head">
              <span class="fp-popup-title">${fmt(r.count)} Stray Dogs</span>
              <span class="fp-badge fp-badge-green">Citizen</span>
            </div>
            ${
              r.notes
                ? `<div style="color:#cbd5e1;margin-bottom:4px;">${esc(
                    r.notes
                  )}</div>`
                : ""
            }
            <div style="font-size:11px;color:#94a3b8;">${r.lat.toFixed(
              4
            )}, ${r.lng.toFixed(4)}</div>
          </div>`
        )
        .addTo(groups.citizen);
    });

    // 3. ABC Capture -> Release Audit Trajectories
    normalized.abc.forEach((r: any) => {
      if (!validPoint(r.capLat, r.capLng) || !validPoint(r.relLat, r.relLng))
        return;
      const bad = r.violation;
      const color = bad ? "#ef4444" : "#10b981";

      L.polyline(
        [
          [r.capLat, r.capLng],
          [r.relLat, r.relLng],
        ],
        { color, weight: bad ? 2.5 : 2, dashArray: "5 5", opacity: 0.9 }
      ).addTo(groups.abc);

      L.circleMarker([r.capLat, r.capLng], {
        radius: 5,
        color: "#1d4ed8",
        weight: 2,
        fillColor: "#60a5fa",
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<div class="fp-popup"><div class="fp-popup-title">${esc(
            r.code
          )} · Capture Site</div><div style="color:#94a3b8;font-size:11px;">${esc(
            r.ward
          )}</div></div>`
        )
        .addTo(groups.abc);

      L.circleMarker([r.relLat, r.relLng], {
        radius: bad ? 8 : 6,
        color,
        weight: bad ? 3 : 2,
        fillColor: color,
        fillOpacity: 0.9,
      })
        .bindPopup(
          bad
            ? `<div class="fp-popup">
                <div class="fp-popup-head">
                  <span class="fp-popup-title" style="color:#fca5a5;">${esc(
                    r.code
                  )} VIOLATION</span>
                  <span class="fp-badge fp-badge-red">&gt;200m</span>
                </div>
                <div style="color:#fca5a5;font-weight:700;">Released ${fmt(
                  r.distanceM
                )}m from capture</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:3px;">Exceeds ABC Rules 2023 Rule 11(19) 200m limit.</div>
              </div>`
            : `<div class="fp-popup">
                <div class="fp-popup-head">
                  <span class="fp-popup-title">${esc(r.code)} Compliant</span>
                  <span class="fp-badge fp-badge-green">OK</span>
                </div>
                <div style="color:#cbd5e1;">Released <strong>${fmt(
                  r.distanceM
                )}m</strong> from capture (within 200m).</div>
              </div>`
        )
        .addTo(groups.abc);
    });

    // 4. Cattle Highway Hazards
    normalized.cattle.forEach((c: any) => {
      if (!validPoint(c.lat, c.lng)) return;
      L.marker([c.lat, c.lng], {
        icon: L.divIcon({
          className: "fp-pin-wrap",
          html: '<div class="fp-cattle-badge" title="Cattle Hazard">🐄</div>',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      })
        .bindPopup(
          `<div class="fp-popup">
            <div class="fp-popup-head">
              <span class="fp-popup-title">Cattle Highway Hazard</span>
              <span class="fp-badge fp-badge-amber">Alert</span>
            </div>
            <div style="color:#cbd5e1;">${esc(
              c.road ?? "Highway Corridor"
            )}</div>
          </div>`
        )
        .addTo(groups.cattle);
    });

    // 5. Concentric Pulsing DBSCAN Outbreak Clusters
    normalized.clusters.forEach((c: any) => {
      if (!validPoint(c.lat, c.lng)) return;
      L.circle([c.lat, c.lng], {
        radius: c.radiusM * 1.45,
        color: "#ef4444",
        weight: 1,
        opacity: 0.35,
        fillColor: "#ef4444",
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(groups.dbscan);

      L.circle([c.lat, c.lng], {
        radius: c.radiusM,
        className: "dbscan-pulse",
        color: "#dc2626",
        weight: 2.5,
        fillColor: "#ef4444",
        fillOpacity: 0.24,
      })
        .bindTooltip(
          `${esc(c.label ?? "Outbreak Cluster")}${
            c.points ? ` · ${fmt(c.points)} pts` : ""
          }`,
          {
            permanent: true,
            direction: "right",
            offset: [12, 0],
            className: "fp-outbreak-pill",
          }
        )
        .addTo(groups.dbscan);

      L.circleMarker([c.lat, c.lng], {
        radius: 6,
        color: "#ffffff",
        weight: 2,
        fillColor: "#dc2626",
        fillOpacity: 1,
      }).addTo(groups.dbscan);
    });
  }, [normalized]);

  useEffect(() => {
    applySelectionStyles(polysRef.current, selectedRef.current);
  }, [selectedWard]);

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (lat: number, lng: number, zoom = 14) => {
        if (!validPoint(Number(lat), Number(lng))) return;
        mapRef.current?.flyTo([Number(lat), Number(lng)], Number(zoom), {
          duration: 1.1,
        });
      },
      flyToWard: (ward: WardPolygonData | string) => {
        const key = String(
          typeof ward === "object" ? ward?.id ?? ward?.name : ward
        );
        let entry = polysRef.current.get(key);
        if (!entry) {
          for (const candidate of polysRef.current.values()) {
            if (
              candidate.ward.name.toLowerCase() === key.toLowerCase() ||
              candidate.ward.shortName.toLowerCase() === key.toLowerCase()
            ) {
              entry = candidate;
              break;
            }
          }
        }
        if (entry && mapRef.current) {
          mapRef.current.flyToBounds(entry.poly.getBounds(), {
            duration: 1.1,
            padding: [65, 65],
            maxZoom: 14,
          });
          L.popup({ maxWidth: 265 })
            .setLatLng(entry.poly.getBounds().getCenter())
            .setContent(wardPopupHtml(entry.ward))
            .openOn(mapRef.current);
        }
      },
      startPicking: () => {
        setPicking(true);
      },
    }),
    []
  );

  const jumpTo = (key: "BMC" | "TwinCity" | "CMC") => {
    const j = JUMPS[key];
    setActiveJump(key);
    mapRef.current?.flyTo(j.center, j.zoom, { duration: 1.1 });
  };

  const jumpWard23 = () => {
    setActiveJump("Ward23");
    for (const { poly, ward } of polysRef.current.values()) {
      if (
        /ward\s*23/i.test(String(ward.name ?? ward.id)) &&
        mapRef.current
      ) {
        mapRef.current.flyToBounds(poly.getBounds(), {
          duration: 1.1,
          padding: [75, 75],
          maxZoom: 14,
        });
        cbRef.current.onSelectWard?.(ward);
        L.popup({ maxWidth: 265 })
          .setLatLng(poly.getBounds().getCenter())
          .setContent(wardPopupHtml(ward))
          .openOn(mapRef.current);
        return;
      }
    }
  };

  return (
    <div
      data-testid="gis-leaflet-map"
      className={`relative overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-200 select-none ${className}`}
    >
      <div
        ref={containerRef}
        className={`absolute inset-0 ${picking ? "fp-picking" : ""}`}
      />

      {/* TOP-LEFT DARK FLOATING FOCUS PILL BAR (matches screenshot) */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[1000] flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/80 bg-[#1a2634]/95 p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => jumpTo("BMC")}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeJump === "BMC"
              ? "border border-emerald-400/70 bg-emerald-500/20 text-emerald-200 shadow-xs"
              : "text-slate-200 hover:bg-white/10"
          }`}
        >
          BMC (BBSR)
        </button>
        <button
          type="button"
          onClick={() => jumpTo("TwinCity")}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeJump === "TwinCity"
              ? "border border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
              : "text-slate-200 hover:bg-white/10"
          }`}
        >
          Twin-City
        </button>
        <button
          type="button"
          onClick={jumpWard23}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeJump === "Ward23"
              ? "border border-red-400/80 bg-red-500/25 text-red-100"
              : "text-slate-200 hover:bg-white/10"
          }`}
        >
          Ward 23 (#1)
        </button>
        <button
          type="button"
          onClick={() => jumpTo("CMC")}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeJump === "CMC"
              ? "border border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
              : "text-slate-200 hover:bg-white/10"
          }`}
        >
          CMC (Cuttack)
        </button>
        <button
          type="button"
          title="Switch Light Gray / Streets Basemap"
          onClick={() =>
            setBasemap((b) => (b === "light" ? "streets" : "light"))
          }
          className="ml-0.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-100 transition hover:bg-white/20 cursor-pointer whitespace-nowrap shrink-0"
        >
          {basemap === "streets" ? "Streets" : "Light"}
        </button>
      </div>

      {/* LEFT VERTICAL WHITE ZOOM + PICK-LOCATION STACK (matches screenshot) */}
      <div className="pointer-events-auto absolute left-3 top-16 z-[1000] flex flex-col overflow-hidden rounded-xl border border-slate-300/90 bg-white/95 shadow-md backdrop-blur-sm">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomIn()}
          className="flex h-8 w-8 items-center justify-center border-b border-slate-200 text-base font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomOut()}
          className="flex h-8 w-8 items-center justify-center border-b border-slate-200 text-base font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          −
        </button>
        <button
          type="button"
          title="Pick GPS coordinates on map"
          aria-label="Pick GPS coordinates on map"
          onClick={() => setPicking((p) => !p)}
          className={`flex h-8 w-8 items-center justify-center text-sm transition cursor-pointer ${
            picking
              ? "bg-emerald-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          ⌖
        </button>
      </div>

      {/* ACTIVE GPS PICK BANNER */}
      {picking && (
        <div className="absolute left-1/2 top-16 z-[1050] flex -translate-x-1/2 items-center gap-3 rounded-xl border border-emerald-400/50 bg-[#0f172a]/95 px-4 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
          <span>Click anywhere on the map to pin GPS coordinates</span>
          <button
            type="button"
            onClick={() => setPicking(false)}
            className="rounded-md bg-white/15 px-2.5 py-0.5 text-[11px] hover:bg-white/25 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* TOP-RIGHT COMPACT "Layers v" DROPDOWN */}
      <div className="pointer-events-auto absolute right-3 top-3 z-[1000]">
        <button
          type="button"
          onClick={() => setLayersOpen((o) => !o)}
          className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#1a2634]/95 px-3.5 py-1.5 text-xs font-semibold text-slate-100 shadow-lg backdrop-blur-md transition hover:bg-[#223142] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Layers</span>
          <span className="text-[10px] text-slate-300">
            {layersOpen ? "▴" : "▾"}
          </span>
        </button>

        {layersOpen && (
          <div className="mt-2 w-64 rounded-xl border border-slate-700/80 bg-[#131f2b]/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between border-b border-slate-700/60 pb-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-400">
                GIS Layers (5)
              </span>
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                ₹0 License
              </span>
            </div>

            <div className="space-y-1.5">
              {LAYER_META.map(({ key, label, dot }) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-white/5"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={visible[key]}
                      onChange={() =>
                        setVisible((v) => ({ ...v, [key]: !v[key] }))
                      }
                      className="h-3.5 w-3.5 rounded accent-emerald-500"
                    />
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: dot }}
                    />
                    <span className="font-medium text-slate-200">{label}</span>
                  </span>
                  <span className="font-mono-tabular rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                    {layerCounts[key]}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM-LEFT WHITE LEGEND BAR (matches screenshot) */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-[1000] flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md backdrop-blur-sm">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> RED
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> AMBER
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> GREEN
        </span>
        <span className="h-3 w-px bg-slate-300" />
        <span className="flex items-center gap-1">🐾 Citizen Reports</span>
        <span className="flex items-center gap-1">🐄 Cattle</span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-red-500 bg-red-400/30" />
          DBSCAN Clusters
        </span>
      </div>
    </div>
  );
});

export default GisMap;
