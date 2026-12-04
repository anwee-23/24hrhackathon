// src/components/GisMap.jsx
// Needs: `import 'leaflet/dist/leaflet.css'` once in src/main.jsx, and gisMap.css next to this file.
import 'leaflet/dist/leaflet.css';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import L from 'leaflet';
import './gisMap.css';

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const TILES = {
  lightBase: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
  lightRef: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
  streets: `${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`,
};
const ATTRIBUTION = 'Tiles &copy; Esri';

// Approximate centres: adjust after you see them on screen.
const JUMPS = {
  BMC: { center: [20.2961, 85.8245], zoom: 12 },
  TwinCity: { center: [20.38, 85.85], zoom: 11 },
  CMC: { center: [20.4625, 85.883], zoom: 12 },
};

const RISK_COLOR = { red: '#dc2626', amber: '#f59e0b', green: '#16a34a' };
const LAYERS = [
  ['wards', 'Ward polygons'],
  ['citizen', 'Citizen dog packs'],
  ['abc', 'ABC capture / release'],
  ['cattle', 'Cattle hazards'],
  ['dbscan', 'DBSCAN outbreak rings'],
];

/* ------------------------------------------------------------------ */
/* Data adapter: the ONE place to edit if field names differ from      */
/* shared/mockDashboard.json. Everything is coerced with Number(...)   */
/* so string values never break Leaflet.                               */
/* ------------------------------------------------------------------ */

const num = (v) => Number(v);
const validPoint = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng);

function normalize(raw) {
  const d = raw ?? {};
  return {
    wards: (d.wards ?? []).map((w) => ({
      ...w,
      id: w.id ?? w.name,
      coverage: num(w.coverage ?? w.coveragePct),
      dogs: num(w.dogs ?? w.population),
      doses: num(w.dosesNeeded ?? w.doses),
      // Leaflet order: [lat, lng]. GeoJSON is [lng, lat]. If wards land in the
      // ocean, swap the two values below.
      latlngs: (w.polygon ?? []).map(([a, b]) => [num(a), num(b)]),
    })),
    citizen: (d.citizenReports ?? []).map((r) => ({
      ...r,
      lat: num(r.lat),
      lng: num(r.lng),
      count: num(r.count ?? 1),
      when: r.createdAt ?? r.timestamp,
    })),
    abc: (d.abcReports ?? []).map((r) => {
      const distanceM = num(r.distanceM ?? r.distance);
      return {
        ...r,
        capLat: num(r.captureLat),
        capLng: num(r.captureLng),
        relLat: num(r.releaseLat),
        relLng: num(r.releaseLng),
        distanceM,
        violation: r.violation ?? distanceM > 200,
      };
    }),
    cattle: (d.cattle ?? d.cattlePins ?? []).map((c) => ({
      ...c,
      lat: num(c.lat),
      lng: num(c.lng),
    })),
    clusters: (d.clusters ?? d.dbscanClusters ?? []).map((c) => ({
      ...c,
      lat: num(c.lat ?? c.centerLat),
      lng: num(c.lng ?? c.centerLng),
      radiusM: num(c.radiusM ?? c.radius ?? 450),
      points: num(c.points ?? c.size),
    })),
  };
}

// Prefer the backend's risk value. The thresholds are a fallback only.
function riskOf(w) {
  if (w.risk) return String(w.risk).toLowerCase();
  if (w.coverage < 40) return 'red';
  if (w.coverage < 70) return 'amber';
  return 'green';
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmt = (n, digits = 0) =>
  Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: digits }) : '-';

const when = (t) => {
  const d = t ? new Date(t) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString('en-IN') : '';
};

const wardPopup = (w) => `
  <div class="gis-popup">
    <strong>${esc(w.name)}</strong>
    <div>Coverage: ${fmt(w.coverage, 1)}%</div>
    <div>Dogs: ${fmt(w.dogs)}</div>
    <div>Doses needed: ${fmt(w.doses)}</div>
  </div>`;

function applyHighlight(polys, selectedId) {
  const sel = selectedId == null ? null : String(selectedId);
  polys.forEach(({ poly }, id) => {
    const on = id === sel;
    poly.setStyle({ weight: on ? 4 : 2, fillOpacity: on ? 0.5 : 0.28 });
    if (on) poly.bringToFront();
  });
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

/**
 * Props
 *  dashboardData  response of GET /api/dashboard (or mockDashboard.json)
 *  selectedWard   ward object or id/name (highlights its polygon)
 *  onSelectWard   (ward) => void       called when a polygon is clicked
 *  onMapClick     (lat, lng) => void   called after "Pick location" + map click
 *  className      wrapper size, must give the map a real height
 *
 * Ref handle (use it for onFlyToWard)
 *  flyTo(lat, lng, zoom)   flyToWard(wardOrId)
 */
const GisMap = forwardRef(function GisMap(
  { dashboardData, selectedWard, onSelectWard, onMapClick, className = '' },
  ref,
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const baseRef = useRef(null);
  const groupsRef = useRef(null);
  const polysRef = useRef(new Map()); // wardId -> { poly, ward }

  // Latest values for use inside Leaflet handlers without re-binding them.
  const cbRef = useRef({});
  const pickRef = useRef(false);
  const selectedRef = useRef(null);

  const [basemap, setBasemap] = useState('light');
  const [visible, setVisible] = useState({
    wards: true, citizen: true, abc: true, cattle: true, dbscan: true,
  });
  const [picking, setPicking] = useState(false);

  cbRef.current = { onSelectWard, onMapClick };
  pickRef.current = picking;
  selectedRef.current =
    selectedWard && typeof selectedWard === 'object'
      ? selectedWard.id ?? selectedWard.name
      : selectedWard;

  /* 1. Create the map once; destroy it on cleanup (StrictMode-safe). */
  useEffect(() => {
    const map = L.map(containerRef.current, {
      center: JUMPS.BMC.center,
      zoom: JUMPS.BMC.zoom,
      zoomControl: false,
      maxZoom: 18,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Labels sit above the ward fills but never block clicks.
    const labels = map.createPane('labels');
    labels.style.zIndex = 450;
    labels.style.pointerEvents = 'none';

    baseRef.current = {
      light: L.layerGroup([
        L.tileLayer(TILES.lightBase, { attribution: ATTRIBUTION, maxNativeZoom: 16, maxZoom: 18 }),
        L.tileLayer(TILES.lightRef, { pane: 'labels', maxNativeZoom: 16, maxZoom: 18 }),
      ]),
      streets: L.layerGroup([
        L.tileLayer(TILES.streets, { attribution: ATTRIBUTION, maxZoom: 18 }),
      ]),
    };
    baseRef.current.light.addTo(map);

    groupsRef.current = Object.fromEntries(LAYERS.map(([key]) => [key, L.layerGroup().addTo(map)]));

    map.on('click', (e) => {
      if (!pickRef.current) return;
      setPicking(false);
      cbRef.current.onMapClick?.(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      );
    });

    // Keeps tiles correct when the sidebar or modal changes the container size.
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    mapRef.current = map;
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      baseRef.current = null;
      groupsRef.current = null;
      polysRef.current.clear();
    };
  }, []);

  /* 2. Basemap switcher. */
  useEffect(() => {
    const map = mapRef.current;
    const bases = baseRef.current;
    if (!map || !bases) return;
    Object.entries(bases).forEach(([key, group]) =>
      key === basemap ? map.addLayer(group) : map.removeLayer(group),
    );
  }, [basemap]);

  /* 3. Layer toggles: add/remove each layerGroup. */
  useEffect(() => {
    const map = mapRef.current;
    const groups = groupsRef.current;
    if (!map || !groups) return;
    Object.entries(visible).forEach(([key, on]) =>
      on ? map.addLayer(groups[key]) : map.removeLayer(groups[key]),
    );
  }, [visible]);

  /* 4. Clear + redraw everything whenever dashboardData changes. */
  useEffect(() => {
    const groups = groupsRef.current;
    if (!groups) return;
    Object.values(groups).forEach((g) => g.clearLayers());
    polysRef.current.clear();

    const d = normalize(dashboardData);

    // Ward polygons, colour-coded by risk.
    d.wards.forEach((w) => {
      if (w.latlngs.length < 3) return;
      const color = RISK_COLOR[riskOf(w)] ?? RISK_COLOR.amber;
      const poly = L.polygon(w.latlngs, { color, weight: 2, fillColor: color, fillOpacity: 0.28 });
      poly.on('click', (e) => {
        if (pickRef.current) return; // let the click reach the map's pick handler
        cbRef.current.onSelectWard?.(w);
        L.popup({ maxWidth: 240 }).setLatLng(e.latlng).setContent(wardPopup(w)).openOn(mapRef.current);
      });
      poly.addTo(groups.wards);
      polysRef.current.set(String(w.id), { poly, ward: w });
    });
    applyHighlight(polysRef.current, selectedRef.current);

    // Citizen sightings (circleMarker avoids Leaflet's broken default icon under Vite).
    d.citizen.forEach((r) => {
      if (!validPoint(r.lat, r.lng)) return;
      L.circleMarker([r.lat, r.lng], {
        radius: 6 + Math.min(r.count, 10),
        color: '#0f766e', weight: 2, fillColor: '#14b8a6', fillOpacity: 0.75,
      })
        .bindPopup(`<div class="gis-popup"><strong>${fmt(r.count)} dogs</strong><div>${esc(when(r.when))}</div></div>`)
        .addTo(groups.citizen);
    });

    // ABC capture -> release, flagging >200 m (Rule 11(19)).
    d.abc.forEach((r) => {
      if (!validPoint(r.capLat, r.capLng) || !validPoint(r.relLat, r.relLng)) return;
      const bad = r.violation;
      const color = bad ? '#dc2626' : '#2563eb';
      L.polyline([[r.capLat, r.capLng], [r.relLat, r.relLng]], {
        color, weight: 2, dashArray: '4 6',
      }).addTo(groups.abc);
      L.circleMarker([r.capLat, r.capLng], {
        radius: 6, color: '#1e40af', weight: 2, fillColor: '#60a5fa', fillOpacity: 0.9,
      }).bindPopup('<div class="gis-popup"><strong>Capture point</strong></div>').addTo(groups.abc);
      L.circleMarker([r.relLat, r.relLng], {
        radius: bad ? 9 : 6, color, weight: bad ? 3 : 2, fillColor: color, fillOpacity: 0.85,
      })
        .bindPopup(
          bad
            ? `<div class="gis-popup gis-popup-bad"><strong>VIOLATION ${fmt(r.distanceM)}m (&gt;200m Legal Limit)</strong></div>`
            : `<div class="gis-popup"><strong>Released ${fmt(r.distanceM)}m from capture</strong><div>Within 200m limit</div></div>`,
        )
        .addTo(groups.abc);
    });

    // Cattle hazards along NH-16 / Rasulgarh / Link Rd.
    d.cattle.forEach((c) => {
      if (!validPoint(c.lat, c.lng)) return;
      L.marker([c.lat, c.lng], {
        icon: L.divIcon({ className: 'cattle-pin', html: '🐄', iconSize: [28, 28], iconAnchor: [14, 14] }),
      })
        .bindPopup(`<div class="gis-popup"><strong>Cattle hazard</strong><div>${esc(c.road ?? c.name ?? '')}</div></div>`)
        .addTo(groups.cattle);
    });

    // DBSCAN outbreak rings (the pulse is pure CSS on .dbscan-pulse).
    d.clusters.forEach((c) => {
      if (!validPoint(c.lat, c.lng)) return;
      L.circle([c.lat, c.lng], {
        radius: c.radiusM,
        className: 'dbscan-pulse',
        color: '#dc2626', weight: 2, fillColor: '#ef4444', fillOpacity: 0.2,
      })
        .bindTooltip(`${esc(c.label ?? 'Outbreak')} · ${fmt(c.points)} pts · ${fmt(c.radiusM)}m`, {
          permanent: true, direction: 'center', className: 'dbscan-label',
        })
        .addTo(groups.dbscan);
    });
  }, [dashboardData]);

  /* 5. Highlight the selected ward without redrawing. */
  useEffect(() => {
    applyHighlight(polysRef.current, selectedRef.current);
  }, [selectedWard]);

  /* Handlers exposed to App.jsx (wire these to onFlyToWard). */
  useImperativeHandle(
    ref,
    () => ({
      flyTo: (lat, lng, zoom = 15) =>
        mapRef.current?.flyTo([Number(lat), Number(lng)], Number(zoom), { duration: 1.2 }),
      flyToWard: (ward) => {
        const entry = polysRef.current.get(String(ward?.id ?? ward?.name ?? ward));
        if (entry) {
          mapRef.current?.flyToBounds(entry.poly.getBounds(), { duration: 1.2, padding: [40, 40] });
        }
      },
    }),
    [],
  );

  const jump = (key) => {
    const j = JUMPS[key];
    mapRef.current?.flyTo(j.center, j.zoom, { duration: 1.2 });
  };
  const jumpWard23 = () => {
    for (const { poly, ward } of polysRef.current.values()) {
      if (/ward\s*23/i.test(String(ward.name ?? ward.id))) {
        mapRef.current?.flyToBounds(poly.getBounds(), { duration: 1.2, padding: [40, 40] });
        cbRef.current.onSelectWard?.(ward);
        return;
      }
    }
  };

 const btn = 'gis-btn';
const btnOn = 'gis-btn-active';

  return (
    <div className={`gis-map-wrapper ${className}`}>
      {/* Explicit absolute fill gives Leaflet a real height. */}
      <div ref={containerRef} className={`gis-map-container ${picking ? 'gis-picking' : ''}`} />

      <div className="gis-controls">
        <fieldset>
          <legend className="mb-1 gis-legend">Layers</legend>
          {LAYERS.map(([key, label]) => (
            <label key={key} className="gis-layer-option">
              <input
                type="checkbox"
                checked={visible[key]}
                onChange={() => setVisible((v) => ({ ...v, [key]: !v[key] }))}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <div>
          <div className="gis-legend">Basemap</div>
          <div className="gis-button-row">
            <button type="button" className={`${btn} ${basemap === 'light' ? btnOn : ''}`} onClick={() => setBasemap('light')}>
              Light Gray
            </button>
            <button type="button" className={`${btn} ${basemap === 'streets' ? btnOn : ''}`} onClick={() => setBasemap('streets')}>
              Streets
            </button>
          </div>
        </div>

        <button
          type="button"
          className={`${btn} w-full ${picking ? btnOn : ''}`}
          onClick={() => setPicking((p) => !p)}
        >
          {picking ? 'Click the map to set location…' : 'Pick location on map'}
        </button>
      </div>

      <div className="gis-navigation">
        <button type="button" className={btn} onClick={() => jump('BMC')}>BMC</button>
        <button type="button" className={btn} onClick={() => jump('TwinCity')}>Twin-City</button>
        <button type="button" className={btn} onClick={jumpWard23}>Ward 23</button>
        <button type="button" className={btn} onClick={() => jump('CMC')}>CMC</button>
      </div>
    </div>
  );
});

export default GisMap;
